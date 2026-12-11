// -----------------------------------------------------------------------------
// Minimal Modbus TCP client (functions 3, 4 and 6), on node:net only: the SDK
// is the integration's only runtime dependency.
//
// One short connection per request: a Nilan controller serves a single gateway
// slowly, and a poll every few minutes does not justify keeping a socket open
// (which a router reboot would silently break).
// -----------------------------------------------------------------------------

import net from 'node:net';

export const FUNCTION = { READ_HOLDING: 3, READ_INPUT: 4, WRITE_SINGLE: 6 };

const TIMEOUT_MS = 5000;

/**
 * Send one Modbus TCP request and resolve the PDU of the response.
 * @param {{ host: string, port: number, unitId: number }} target
 * @param {Buffer} pdu request PDU (function code + data)
 */
function request({ host, port, unitId }, pdu) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    let received = Buffer.alloc(0);
    let settled = false;
    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (err) reject(err);
      else resolve(value);
    };
    socket.setTimeout(TIMEOUT_MS, () => finish(new Error(`Modbus timeout (${host}:${port})`)));
    socket.on('error', (err) => finish(err));
    socket.on('close', () => finish(new Error('Modbus connection closed before the response')));
    socket.on('connect', () => {
      // MBAP header: transaction id, protocol id (0), length, unit id.
      const header = Buffer.alloc(7);
      header.writeUInt16BE(1, 0);
      header.writeUInt16BE(0, 2);
      header.writeUInt16BE(pdu.length + 1, 4);
      header.writeUInt8(unitId, 6);
      socket.write(Buffer.concat([header, pdu]));
    });
    socket.on('data', (chunk) => {
      received = Buffer.concat([received, chunk]);
      if (received.length < 7) return;
      const length = received.readUInt16BE(4);
      if (received.length < 6 + length) return;
      const response = received.subarray(7, 6 + length);
      if (response[0] & 0x80) {
        finish(new Error(`Modbus exception ${response[1]} on function ${response[0] & 0x7f}`));
      } else {
        finish(null, response);
      }
    });
  });
}

/**
 * Read `count` 16-bit registers (function 3 = holding, 4 = input).
 * Resolves the raw unsigned values.
 */
export async function readRegisters(target, fn, address, count) {
  const pdu = Buffer.alloc(5);
  pdu.writeUInt8(fn, 0);
  pdu.writeUInt16BE(address, 1);
  pdu.writeUInt16BE(count, 3);
  const response = await request(target, pdu);
  const byteCount = response[1];
  if (response[0] !== fn || byteCount !== count * 2) {
    throw new Error('Unexpected Modbus response');
  }
  return Array.from({ length: count }, (_, i) => response.readUInt16BE(2 + i * 2));
}

/** Write one holding register (function 6). */
export async function writeRegister(target, address, value) {
  const pdu = Buffer.alloc(5);
  pdu.writeUInt8(FUNCTION.WRITE_SINGLE, 0);
  pdu.writeUInt16BE(address, 1);
  pdu.writeUInt16BE(value & 0xffff, 3);
  await request(target, pdu);
}

/** Interpret a raw register as a signed 16-bit integer. */
export function toSigned(raw) {
  return raw > 0x7fff ? raw - 0x10000 : raw;
}
