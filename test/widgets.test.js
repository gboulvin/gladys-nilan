import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { NILAN_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { startFakeNilan } from './fakeNilan.js';

const gladys = createFakeGladys();
const widget = WIDGETS[NILAN_STATUS_WIDGET];
const getContent = (config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the content is valid, connected when the unit answers', async () => {
  const fake = await startFakeNilan();
  try {
    const content = await getContent(fake.config);
    assert.deepEqual(validateWidgetContent(content), []);
    const status = content.components.find((c) => c.type === 'status');
    assert.equal(status.items[0].color, 'success');
  } finally {
    await fake.close();
  }
});

test('the content is valid and flags an unreachable unit', async () => {
  const content = await getContent(normalizeConfig());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components.find((c) => c.type === 'status').items[0].color, 'danger');
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, normalizeConfig()).flatMap((d) =>
      d.features.map((f) => f.external_id),
    ),
  );
  const tiles = (await getContent(normalizeConfig())).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('every speed button is handled and answers a short toast', async () => {
  const fake = await startFakeNilan();
  try {
    const buttons = (await getContent(fake.config)).components.filter((c) => c.type === 'button');
    assert.equal(buttons.length, 4);
    for (const { action } of buttons) {
      const message = await widget.action(gladys, {
        actionKey: action.key,
        params: {},
        settings: {},
        config: fake.config,
      });
      assert.ok(message.en && message.en.length <= 200);
    }
    assert.deepEqual(
      fake.writes.map((w) => w.value),
      [1, 2, 3, 4],
    );
  } finally {
    await fake.close();
  }
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, {
      actionKey: 'nope',
      params: {},
      settings: {},
      config: normalizeConfig(),
    }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
