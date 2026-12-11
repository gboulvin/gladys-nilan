import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { SPEED_CHANGED_TRIGGER, UNIT_UNREACHABLE_TRIGGER } from '../src/devices/nilan.js';
import { startFakeNilan } from './fakeNilan.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('set_ventilation_speed writes the speed and returns the declared outputs', async () => {
  const fake = await startFakeNilan();
  const gladys = createFakeGladys();
  try {
    // Scene fields arrive as the strings of the declared select options.
    const outputs = await SCENE_ACTIONS.set_ventilation_speed(gladys, {
      fields: { speed: '4' },
      config: fake.config,
    });
    assert.deepEqual(outputs, { speed: 4 });
    assert.deepEqual(fake.writes, [{ address: 1003, value: 4 }]);
    for (const key of Object.keys(outputs)) {
      assert.ok(
        keysOf(declaration('scene_actions', 'set_ventilation_speed').outputs).includes(key),
      );
    }
    await assert.rejects(
      SCENE_ACTIONS.set_ventilation_speed(gladys, { fields: { speed: '7' }, config: fake.config }),
    );
  } finally {
    await fake.close();
  }
});

test('set_power starts and stops the unit', async () => {
  const fake = await startFakeNilan();
  const gladys = createFakeGladys();
  try {
    assert.deepEqual(
      await SCENE_ACTIONS.set_power(gladys, { fields: { power: 'off' }, config: fake.config }),
      { on: false },
    );
    assert.deepEqual(
      await SCENE_ACTIONS.set_power(gladys, { fields: { power: 'on' }, config: fake.config }),
      { on: true },
    );
    assert.deepEqual(fake.writes, [
      { address: 1001, value: 0 },
      { address: 1001, value: 1 },
    ]);
  } finally {
    await fake.close();
  }
});

test('the trigger data keys are declared in the manifest', () => {
  const speed = declaration('scene_triggers', SPEED_CHANGED_TRIGGER);
  const declared = [...keysOf(speed.fields), ...keysOf(speed.variables)];
  for (const key of ['device', 'speed', 'previous_speed']) {
    // `device` is the implicit id of the emitting device, filtered by Gladys.
    if (key !== 'device') assert.ok(declared.includes(key), `${key} must be declared`);
  }
  assert.ok(declaration('scene_triggers', UNIT_UNREACHABLE_TRIGGER));
});
