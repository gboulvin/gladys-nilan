import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  FEATURE,
  SPEED_CHANGED_TRIGGER,
  UNIT_UNREACHABLE_TRIGGER,
  featureExternalId,
  nilan,
  readUnit,
  resetState,
  testConnection,
} from '../src/devices/nilan.js';
import { normalizeConfig } from '../src/config.js';
import { startFakeNilan } from './fakeNilan.js';

beforeEach(resetState);

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, normalizeConfig()));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, normalizeConfig())) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(feature.name, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the device is polled once a minute and routed by external_id', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, normalizeConfig());
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(findBlueprintByDevice(gladys, device), nilan);
});

test('readUnit decodes the registers', async () => {
  const fake = await startFakeNilan({ input: { 401: 0xfff6 } }); // -0.10 °C
  try {
    const unit = await readUnit(fake.config);
    assert.deepEqual(unit, {
      on: true,
      speed: 2,
      setpoint: 21,
      outdoor: -0.1,
      supply: 19.5,
      extract: 21,
      room: 21.5,
    });
  } finally {
    await fake.close();
  }
});

test('onPoll publishes every feature, and only fires speed_changed on a change', async () => {
  const fake = await startFakeNilan();
  const gladys = createFakeGladys();
  try {
    await nilan.onPoll(gladys, fake.config);
    assert.equal(gladys.fake.states.length, 7);
    assert.equal(gladys.fake.sceneEvents.length, 0, 'first poll: no previous speed');
    await nilan.onPoll(gladys, fake.config);
    assert.equal(gladys.fake.sceneEvents.length, 0, 'same speed: no event');
    fake.regs.holding[1003] = 4;
    await nilan.onPoll(gladys, fake.config);
    assert.equal(gladys.fake.sceneEvents.length, 1);
    assert.equal(gladys.fake.sceneEvents[0].key, SPEED_CHANGED_TRIGGER);
    assert.deepEqual(gladys.fake.sceneEvents[0].data, {
      device: nilan.deviceExternalId(gladys),
      speed: 4,
      previous_speed: 2,
    });
  } finally {
    await fake.close();
  }
});

test('onPoll fires unit_unreachable once per outage and rethrows', async () => {
  const fake = await startFakeNilan();
  const config = { ...fake.config };
  await fake.close(); // nobody listens any more
  const gladys = createFakeGladys();
  await assert.rejects(nilan.onPoll(gladys, config));
  await assert.rejects(nilan.onPoll(gladys, config));
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, UNIT_UNREACHABLE_TRIGGER);
});

test('onSetValue writes the registers and publishes the new state', async () => {
  const fake = await startFakeNilan();
  const gladys = createFakeGladys();
  const feature = (key) => ({ external_id: featureExternalId(gladys, key) });
  try {
    await nilan.onSetValue(gladys, {
      feature: feature(FEATURE.ON_OFF),
      value: 0,
      config: fake.config,
    });
    await nilan.onSetValue(gladys, {
      feature: feature(FEATURE.SPEED),
      value: 3,
      config: fake.config,
    });
    await nilan.onSetValue(gladys, {
      feature: feature(FEATURE.SETPOINT),
      value: 22.5,
      config: fake.config,
    });
    assert.deepEqual(fake.writes, [
      { address: 1001, value: 0 },
      { address: 1003, value: 3 },
      { address: 1004, value: 2250 },
    ]);
    assert.equal(gladys.fake.states.length, 3);
    await assert.rejects(
      nilan.onSetValue(gladys, { feature: feature(FEATURE.SPEED), value: 9, config: fake.config }),
      /between 1 and 4/,
    );
    await assert.rejects(
      nilan.onSetValue(gladys, {
        feature: feature(FEATURE.OUTDOOR),
        value: 1,
        config: fake.config,
      }),
      /read-only/,
    );
  } finally {
    await fake.close();
  }
});

test('the poller applies the user interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, normalizeConfig());
  let reads = 0;
  const original = nilan.onPoll;
  nilan.onPoll = async () => {
    reads += 1;
  };
  try {
    const poll = createPoller();
    const config = normalizeConfig({ poll_frequency: 300 });
    assert.equal(await poll(gladys, device, config), true);
    t.mock.timers.tick(60_000);
    assert.equal(await poll(gladys, device, config), false);
    t.mock.timers.tick(250_000);
    assert.equal(await poll(gladys, device, config), true);
    poll.reset();
    assert.equal(await poll(gladys, device, config), true);
    assert.equal(reads, 3);
  } finally {
    nilan.onPoll = original;
  }
});

test('testConnection answers in four languages, with or without a reachable unit', async () => {
  const fake = await startFakeNilan();
  try {
    const ok = await testConnection(fake.config);
    assert.match(ok.en, /^Connected/);
    assert.ok(ok.fr && ok.de && ok.es);
  } finally {
    await fake.close();
  }
  const ko = await testConnection(fake.config);
  assert.match(ko.en, /^Connection failed/);
  const empty = await testConnection(normalizeConfig());
  assert.match(empty.en, /IP address/);
});
