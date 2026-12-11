// -----------------------------------------------------------------------------
// Device type: NILAN ventilation / heat pump unit, read and driven over
// Modbus TCP on the local network (see src/modbus.js).
//
// The register map below is the one of the Nilan CTS602 controller (Modbus
// documentation of the "Gateway" / CTS602 series). Temperatures are in
// 1/100 °C. A different controller generation may use other addresses: they
// are all gathered in REGISTERS so a fix is a one-line change.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { FUNCTION, readRegisters, toSigned, writeRegister } from '../modbus.js';

const DEVICE_TYPE = 'nilan';
const logger = createLogger({ name: DEVICE_TYPE });

// One Nilan unit per integration: the controller exposes no serial number over
// Modbus, so the id is fixed. NEVER change it (see CLAUDE.md, external ids).
const PLATFORM_DEVICE_ID = 'ventilation';

export const REGISTERS = {
  // Input registers (function 4), 1/100 °C.
  OUTDOOR_TEMP: 401, // T1, fresh air intake
  SUPPLY_TEMP: 402, // T2, air blown into the house
  EXTRACT_TEMP: 403, // T3, air extracted from the rooms
  ROOM_TEMP: 415, // T15, room sensor
  // Holding registers (function 3 / 6).
  RUN_SET: 1001, // 0 = stopped, 1 = running
  MODE_SET: 1002,
  VENT_SET: 1003, // ventilation speed 1..4
  TEMP_SET: 1004, // target temperature, 1/100 °C
};

export const MIN_SPEED = 1;
export const MAX_SPEED = 4;
export const MIN_SETPOINT = 5;
export const MAX_SETPOINT = 30;

export const FEATURE = {
  ON_OFF: 'on-off',
  SPEED: 'ventilation-speed',
  SETPOINT: 'target-temperature',
  OUTDOOR: 'outdoor-temperature',
  SUPPLY: 'supply-temperature',
  EXTRACT: 'extract-temperature',
  ROOM: 'room-temperature',
};

// Scene trigger keys fired by onPoll (declared in the manifest).
export const SPEED_CHANGED_TRIGGER = 'speed_changed';
export const UNIT_UNREACHABLE_TRIGGER = 'unit_unreachable';

// Last known state, to fire the triggers on a CHANGE only, not on every poll.
let lastSpeed;
let reachable;

export function resetState() {
  lastSpeed = undefined;
  reachable = undefined;
}

/** external_id of one feature of the unit (see FEATURE). */
export const featureExternalId = (gladys, key) =>
  gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(key);

const targetOf = (config) => {
  // An empty host would make node connect to localhost.
  if (!config.host) {
    throw new Error('The address of the Nilan unit is not configured');
  }
  return { host: config.host, port: config.port, unitId: config.unit_id };
};

const hundredths = (raw) => Math.round(toSigned(raw)) / 100;

function temperatureFeature(ids, key, name) {
  return {
    name,
    external_id: ids.feature(key),
    category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.CELSIUS,
    min: -50,
    max: 80,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  };
}

/**
 * Read the whole unit state.
 * @returns {Promise<{on: boolean, speed: number, setpoint: number,
 *   outdoor: number, supply: number, extract: number, room: number}>}
 */
export async function readUnit(config) {
  const target = targetOf(config);
  const [run, , speed, setpoint] = await readRegisters(
    target,
    FUNCTION.READ_HOLDING,
    REGISTERS.RUN_SET,
    4,
  );
  const [outdoor, supply, extract] = await readRegisters(
    target,
    FUNCTION.READ_INPUT,
    REGISTERS.OUTDOOR_TEMP,
    3,
  );
  const [room] = await readRegisters(target, FUNCTION.READ_INPUT, REGISTERS.ROOM_TEMP, 1);
  return {
    on: run === 1,
    speed,
    setpoint: hundredths(setpoint),
    outdoor: hundredths(outdoor),
    supply: hundredths(supply),
    extract: hundredths(extract),
    room: hundredths(room),
  };
}

/** Switch the unit on or off. */
export async function setPower(config, on) {
  await writeRegister(targetOf(config), REGISTERS.RUN_SET, on ? 1 : 0);
}

/** Set the ventilation speed (1..4). */
export async function setSpeed(config, speed) {
  const value = Number(speed);
  if (!Number.isInteger(value) || value < MIN_SPEED || value > MAX_SPEED) {
    throw new Error(`Ventilation speed must be between ${MIN_SPEED} and ${MAX_SPEED}`);
  }
  await writeRegister(targetOf(config), REGISTERS.VENT_SET, value);
  return value;
}

/** Set the target temperature, in °C. */
export async function setSetpoint(config, celsius) {
  const value = Number(celsius);
  if (!Number.isFinite(value) || value < MIN_SETPOINT || value > MAX_SETPOINT) {
    throw new Error(`Target temperature must be between ${MIN_SETPOINT} and ${MAX_SETPOINT} °C`);
  }
  await writeRegister(targetOf(config), REGISTERS.TEMP_SET, Math.round(value * 100));
  return value;
}

/** Handler of the `test_connection` manifest action: a message for the user. */
export async function testConnection(config) {
  if (!config.host) {
    return {
      en: 'Enter the IP address of the Nilan unit first.',
      fr: "Saisissez d'abord l'adresse IP de l'unité Nilan.",
      de: 'Geben Sie zuerst die IP-Adresse des Nilan-Geräts ein.',
      es: 'Introduzca primero la dirección IP de la unidad Nilan.',
    };
  }
  try {
    const unit = await readUnit(config);
    return {
      en: `Connected: outdoor ${unit.outdoor} °C, ventilation speed ${unit.speed}.`,
      fr: `Connecté : extérieur ${unit.outdoor} °C, vitesse de ventilation ${unit.speed}.`,
      de: `Verbunden: außen ${unit.outdoor} °C, Lüftungsstufe ${unit.speed}.`,
      es: `Conectado: exterior ${unit.outdoor} °C, velocidad de ventilación ${unit.speed}.`,
    };
  } catch (err) {
    return {
      en: `Connection failed: ${err.message}`,
      fr: `Échec de la connexion : ${err.message}`,
      de: `Verbindung fehlgeschlagen: ${err.message}`,
      es: `Fallo de conexión: ${err.message}`,
    };
  }
}

export const nilan = {
  key: DEVICE_TYPE,
  sceneTriggers: [SPEED_CHANGED_TRIGGER, UNIT_UNREACHABLE_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Nilan',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'On/Off',
          external_id: ids.feature(FEATURE.ON_OFF),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Ventilation speed',
          external_id: ids.feature(FEATURE.SPEED),
          category: DEVICE_FEATURE_CATEGORIES.FAN,
          type: DEVICE_FEATURE_TYPES.FAN.SPEED,
          min: MIN_SPEED,
          max: MAX_SPEED,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        {
          name: 'Target temperature',
          external_id: ids.feature(FEATURE.SETPOINT),
          category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
          type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          min: MIN_SETPOINT,
          max: MAX_SETPOINT,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        temperatureFeature(ids, FEATURE.OUTDOOR, 'Outdoor temperature'),
        temperatureFeature(ids, FEATURE.SUPPLY, 'Supply air temperature'),
        temperatureFeature(ids, FEATURE.EXTRACT, 'Extract air temperature'),
        temperatureFeature(ids, FEATURE.ROOM, 'Room temperature'),
      ],
    };
  },

  async onSetValue(gladys, { feature, value, config }) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    let published = value;
    if (feature.external_id === ids.feature(FEATURE.ON_OFF)) {
      await setPower(config, value === 1);
    } else if (feature.external_id === ids.feature(FEATURE.SPEED)) {
      published = await setSpeed(config, value);
    } else if (feature.external_id === ids.feature(FEATURE.SETPOINT)) {
      published = await setSetpoint(config, value);
    } else {
      throw new Error(`Feature ${feature.external_id} is read-only`);
    }
    await gladys.publishState(feature.external_id, published);
  },

  async onPoll(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    let unit;
    try {
      unit = await readUnit(config);
    } catch (err) {
      logger.warn(`Nilan unreachable: ${err.message}`);
      // Fire once per outage, not at every poll.
      if (reachable !== false) {
        reachable = false;
        await gladys.publishSceneEvent(UNIT_UNREACHABLE_TRIGGER, { device: ids.device });
      }
      await gladys.setConnectionStatus(false, {
        en: 'The Nilan unit does not answer, check the address and the network.',
        fr: "L'unité Nilan ne répond pas, vérifiez l'adresse et le réseau.",
        de: 'Das Nilan-Gerät antwortet nicht, prüfen Sie Adresse und Netzwerk.',
        es: 'La unidad Nilan no responde, compruebe la dirección y la red.',
      });
      throw err;
    }
    if (reachable === false) {
      await gladys.setConnectionStatus(true);
    }
    reachable = true;
    await gladys.publishChangedStates(
      [
        [FEATURE.ON_OFF, unit.on ? 1 : 0],
        [FEATURE.SPEED, unit.speed],
        [FEATURE.SETPOINT, unit.setpoint],
        [FEATURE.OUTDOOR, unit.outdoor],
        [FEATURE.SUPPLY, unit.supply],
        [FEATURE.EXTRACT, unit.extract],
        [FEATURE.ROOM, unit.room],
      ].map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state })),
      { heartbeat: 30 * 60 * 1000 },
    );
    if (lastSpeed !== undefined && lastSpeed !== unit.speed) {
      await gladys.publishSceneEvent(SPEED_CHANGED_TRIGGER, {
        device: ids.device,
        speed: unit.speed,
        previous_speed: lastSpeed,
      });
    }
    lastSpeed = unit.speed;
  },
};
