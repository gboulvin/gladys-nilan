// -----------------------------------------------------------------------------
// Dashboard widget: live temperatures of the unit, its connection state and
// shortcuts for the ventilation speed. The content is declarative (rendered by
// Gladys), see the SDK README.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import {
  FEATURE,
  MAX_SPEED,
  MIN_SPEED,
  featureExternalId,
  readUnit,
  setSpeed,
} from './devices/nilan.js';

const logger = createLogger({ name: 'widgets' });

export const NILAN_STATUS_WIDGET = 'nilan_status';
const ACTION_PREFIX = 'speed_';

async function connectionStatus(config) {
  try {
    await readUnit(config);
    return {
      value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
      color: WIDGET_COLORS.SUCCESS,
    };
  } catch {
    return {
      value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
      color: WIDGET_COLORS.DANGER,
    };
  }
}

export const WIDGETS = {
  [NILAN_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${NILAN_STATUS_WIDGET}`);
      const speeds = [];
      for (let speed = MIN_SPEED; speed <= MAX_SPEED; speed += 1) {
        speeds.push({
          type: 'button',
          label: {
            en: `Speed ${speed}`,
            fr: `Vitesse ${speed}`,
            de: `Stufe ${speed}`,
            es: `Velocidad ${speed}`,
          },
          icon: 'wind',
          style: 'secondary',
          action: { key: `${ACTION_PREFIX}${speed}` },
        });
      }
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: { en: 'Outdoor', fr: 'Extérieur', de: 'Außen', es: 'Exterior' },
            icon: 'thermometer',
            device_feature: featureExternalId(gladys, FEATURE.OUTDOOR),
          },
          {
            type: 'value',
            label: { en: 'Supply air', fr: 'Air soufflé', de: 'Zuluft', es: 'Aire de impulsión' },
            icon: 'thermometer',
            device_feature: featureExternalId(gladys, FEATURE.SUPPLY),
          },
          {
            type: 'value',
            label: {
              en: 'Ventilation speed',
              fr: 'Vitesse de ventilation',
              de: 'Lüftungsstufe',
              es: 'Velocidad de ventilación',
            },
            icon: 'wind',
            device_feature: featureExternalId(gladys, FEATURE.SPEED),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Unit', fr: 'Unité', de: 'Gerät', es: 'Unidad' },
                icon: 'wifi',
                ...(await connectionStatus(config)),
              },
            ],
          },
          ...speeds,
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${NILAN_STATUS_WIDGET}.${actionKey}`);
      if (actionKey.startsWith(ACTION_PREFIX)) {
        const speed = await setSpeed(config, actionKey.slice(ACTION_PREFIX.length));
        await gladys.publishState(featureExternalId(gladys, FEATURE.SPEED), speed);
        return {
          en: `Ventilation speed ${speed}.`,
          fr: `Vitesse de ventilation ${speed}.`,
          de: `Lüftungsstufe ${speed}.`,
          es: `Velocidad de ventilación ${speed}.`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (config change, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
