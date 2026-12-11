// A fake Nilan Modbus TCP server on the loopback interface (no real network).
import net from 'node:net';

export const FAKE_REGISTERS = {
  input: { 401: 450, 402: 1950, 403: 2100, 415: 2150 }, // 1/100 °C (outdoor 4.5 °C)
  holding: { 1001: 1, 1002: 3, 1003: 2, 1004: 2100 },
};

export async function startFakeNilan({ input = {}, holding = {} } = {}) {
  const regs = {
    input: { ...FAKE_REGISTERS.input, ...input },
    holding: { ...FAKE_REGISTERS.holding, ...holding },
  };
  const writes = [];
  const server = net.createServer((socket) => {
    socket.on('data', (buf) => {
      const fn = buf[7];
      const address = buf.readUInt16BE(8);
      let pdu;
      if (fn === 3 || fn === 4) {
        const count = buf.readUInt16BE(10);
        const table = fn === 3 ? regs.holding : regs.input;
        pdu = Buffer.alloc(2 + count * 2);
        pdu[0] = fn;
        pdu[1] = count * 2;
        for (let i = 0; i < count; i += 1) pdu.writeUInt16BE(table[address + i] ?? 0, 2 + i * 2);
      } else if (fn === 6) {
        const value = buf.readUInt16BE(10);
        regs.holding[address] = value;
        writes.push({ address, value });
        pdu = buf.subarray(7, 12);
      } else {
        pdu = Buffer.from([fn | 0x80, 1]);
      }
      const header = Buffer.alloc(7);
      buf.copy(header, 0, 0, 4);
      header.writeUInt16BE(pdu.length + 1, 4);
      header[6] = buf[6];
      socket.end(Buffer.concat([header, pdu]));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    config: { host: '127.0.0.1', port: server.address().port, unit_id: 1, poll_frequency: 60 },
    regs,
    writes,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
