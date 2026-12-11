import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the host and coerces numeric strings from a form', () => {
  const config = normalizeConfig({ host: ' 192.168.1.50 ', port: '1502', unit_id: '2' });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 1502);
  assert.equal(config.unit_id, 2);
});

test('normalizeConfig falls back to the default for a missing or invalid number', () => {
  assert.equal(normalizeConfig({}).poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(normalizeConfig({ port: 'abc' }).port, DEFAULT_CONFIG.port);
});
