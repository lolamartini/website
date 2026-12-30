// Minimal ZIP writer (stored entries) so a fabrication package is one file, with no dependencies.
const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
export const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function zip(files, when = new Date()) {
  const E = new TextEncoder(), parts = [], dir = []; let off = 0; const tm = when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1, dt = (when.getFullYear() - 1980) << 9 | (when.getMonth() + 1) << 5 | when.getDate();
  for (const [name, data] of Object.entries(files)) {
    const n = E.encode(name), d = typeof data === 'string' ? E.encode(data) : new Uint8Array(data.buffer || data, data.byteOffset || 0, data.byteLength), crc = crc32(d), h = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x800, 2], [8, 0, 2], [10, tm, 2], [12, dt, 2], [14, crc, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length, 2], [28, 0, 2]].forEach(([o, v, s]) => s === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    const c = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [10, 0, 2], [12, tm, 2], [14, dt, 2], [16, crc, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length, 2], [42, off, 4]].forEach(([o, v, s]) => s === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
    parts.push(new Uint8Array(h.buffer), n, d); dir.push(new Uint8Array(c.buffer), n); off += 30 + n.length + d.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)), N = Object.keys(files).length; e.setUint32(0, 0x06054b50, true); e.setUint16(8, N, true); e.setUint16(10, N, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  const all = [...parts, ...dir, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0; for (const a of all) { out.set(a, p); p += a.length; } return out;
}
