// A software passkey for the tests (0.101.0): P-256, Ed25519 or RSA, CBOR attestation 'none', signed assertions
const crypto = require('node:crypto');
const enc = v => { const hd = (mt, n) => n < 24 ? Buffer.from([mt << 5 | n]) : n < 256 ? Buffer.from([mt << 5 | 24, n]) : Buffer.from([mt << 5 | 25, n >> 8, n & 255]);
  if (typeof v === 'number') return v >= 0 ? hd(0, v) : hd(1, -1 - v); if (Buffer.isBuffer(v)) return Buffer.concat([hd(2, v.length), v]); if (typeof v === 'string') { const b = Buffer.from(v); return Buffer.concat([hd(3, b.length), b]); }
  if (v instanceof Map) return Buffer.concat([hd(5, v.size), ...[...v].flatMap(([k, x]) => [enc(k), enc(x)])]); throw new Error('enc'); };
function mk(kind) {
  const { privateKey, publicKey } = kind === 'ec' ? crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }) : kind === 'ed' ? crypto.generateKeyPairSync('ed25519') : crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const j = publicKey.export({ format: 'jwk' }); const u = s => Buffer.from(s, 'base64url');
  const cose = kind === 'ec' ? new Map([[1, 2], [3, -7], [-1, 1], [-2, u(j.x)], [-3, u(j.y)]]) : kind === 'ed' ? new Map([[1, 1], [3, -8], [-1, 6], [-2, u(j.x)]]) : new Map([[1, 3], [3, -257], [-1, u(j.n)], [-2, u(j.e)]]);
  return { kind, privateKey, cose, id: crypto.randomBytes(16), counter: 0 };
}
const ad = (k, rp, flags, withCred) => { const c = Buffer.alloc(4); c.writeUInt32BE(k.counter); const parts = [crypto.createHash('sha256').update(rp).digest(), Buffer.from([flags]), c];
  if (withCred) { const l = Buffer.alloc(2); l.writeUInt16BE(k.id.length); parts.push(Buffer.alloc(16), l, k.id, enc(k.cose)); } return Buffer.concat(parts); };
const cdj = (type, challenge, origin) => Buffer.from(JSON.stringify({ type, challenge, origin })).toString('base64url');
const regCred = (k, chal, origin, rp = new URL(origin).hostname) => ({ id: k.id.toString('base64url'), clientDataJSON: cdj('webauthn.create', chal, origin), attestationObject: enc(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', ad(k, rp, 0x45, true)]])).toString('base64url') });
function getCred(k, chal, origin, rp = new URL(origin).hostname) {
  const a = ad(k, rp, 0x05, false); const c = cdj('webauthn.get', chal, origin); const data = Buffer.concat([a, crypto.createHash('sha256').update(Buffer.from(c, 'base64url')).digest()]);
  const sig = k.kind === 'ed' ? crypto.sign(null, data, k.privateKey) : crypto.sign('sha256', data, k.privateKey);
  return { id: k.id.toString('base64url'), clientDataJSON: c, authenticatorData: a.toString('base64url'), signature: sig.toString('base64url') };
}
module.exports = { mk, regCred, getCred, enc };
