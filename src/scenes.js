// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, registered by index.js with `onSceneAction`. Fields
// arrive resolved; the resolved object holds the declared scalar `outputs`.
// Throwing fails this action only.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FEATURE, featureExternalId, setPower, setSpeed } from './devices/nilan.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_ventilation_speed(gladys, { fields, config }) {
    logger.info(`Scene action set_ventilation_speed <- ${fields.speed}`);
    const speed = await setSpeed(config, fields.speed);
    await gladys.publishState(featureExternalId(gladys, FEATURE.SPEED), speed);
    return { speed };
  },

  async set_power(gladys, { fields, config }) {
    logger.info(`Scene action set_power <- ${fields.power}`);
    const on = fields.power === 'on';
    await setPower(config, on);
    await gladys.publishState(featureExternalId(gladys, FEATURE.ON_OFF), on ? 1 : 0);
    return { on };
  },
};
