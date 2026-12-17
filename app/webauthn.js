'use strict';
// Passkeys (Face ID, fingerprint, Windows Hello) and one-time codes (authenticator app), without dependencies
// (0.101.0, owner 2026-12-17). Used by Home and by the portal.
// WebAuthn: attestation 'none' (we trust the browser, not the maker), discoverable keys so login needs no name.
// Keys: ES256 (P-256), RS256 and Ed25519 from the COSE key, stored as JWK.
const crypto = require('node:crypto');

const b64u = b => Buffer.from(b).toString('base64url');
const unb64u = s => Buffer.from(String(s || ''), 'base64url');

// minimal CBOR decoder (what authenticators send): ints, byte/text strings, arrays, maps, simple values
function cbor(buf) {
  let i = 0;
  const len = ai => { if (ai < 24) return ai; if (ai === 24) return buf[i++]; if (ai === 25) { const v = buf.readUInt16BE(i); i += 2; return v; } if (ai === 26) { const v = buf.readUInt32BE(i); i += 4; return v; } if (ai === 27) { const v = Number(buf.readBigUInt64BE(i)); i += 8; return v; } throw new Error('cbor length'); };
  const item = () => {
    if (i >= buf.length) throw new Error('cbor end');
    const b = buf[i++], mt = b >> 5, ai = b & 31;
    if (mt === 0) return len(ai);
    if (mt === 1) return -1 - len(ai);
    if (mt === 2) { const n = len(ai); if (i + n > buf.length) throw new Error('cbor bytes'); const v = buf.subarray(i, i + n); i += n; return v; }
    if (mt === 3) { const n = len(ai); if (i + n > buf.length) throw new Error('cbor text'); const v = buf.subarray(i, i + n).toString('utf8'); i += n; return v; }
    if (mt === 4) { const n = len(ai); if (n > 1000) throw new Error('cbor array'); const a = []; for (let k = 0; k < n; k++) a.push(item()); return a; }
    if (mt === 5) { const n = len(ai); if (n > 1000) throw new Error('cbor map'); const m = new Map(); for (let k = 0; k < n; k++) { const key = item(); m.set(key, item()); } return m; }
    if (mt === 6) { len(ai); return item(); }
    if (mt === 7) { if (ai === 20) return false; if (ai === 21) return true; if (ai === 22 || ai === 23) return null; throw new Error('cbor simple'); }
    throw new Error('cbor type');
  };
  const v = item(); return { value: v, end: i };
}

function coseToJwk(m) {
  const kty = m.get(1), alg = m.get(3);
  if (kty === 2 && m.get(-1) === 1) return { kty: 'EC', crv: 'P-256', x: b64u(m.get(-2)), y: b64u(m.get(-3)), alg: 'ES256' };
  if (kty === 3) return { kty: 'RSA', n: b64u(m.get(-1)), e: b64u(m.get(-2)), alg: 'RS256' };
  if (kty === 1 && m.get(-1) === 6) return { kty: 'OKP', crv: 'Ed25519', x: b64u(m.get(-2)), alg: 'EdDSA' };
  throw new Error('key type ' + kty + '/' + alg);
}

// authenticator data: rpIdHash(32) flags(1) counter(4) [attested credential data] [extensions]
function authData(buf, withCred) {
  if (buf.length < 37) throw new Error('authData short');
  const out = { rpIdHash: buf.subarray(0, 32), flags: buf[32], counter: buf.readUInt32BE(33) };
  if (withCred) {
    if (!(out.flags & 0x40)) throw new Error('no credential');
    const n = buf.readUInt16BE(53); out.credId = buf.subarray(55, 55 + n);
    out.jwk = coseToJwk(cbor(buf.subarray(55 + n)).value);
  }
  return out;
}

const challenge = () => b64u(crypto.randomBytes(32));

function client(cdj, type, chal, origins) {
  const raw = unb64u(cdj); const c = JSON.parse(raw.toString('utf8'));
  if (c.type !== type) throw new Error('type');
  if (c.challenge !== chal) throw new Error('challenge');
  if (!origins.includes(c.origin)) throw new Error('origin ' + c.origin);
  return { raw, origin: c.origin, rpId: new URL(c.origin).hostname };
}

// registration: { id, clientDataJSON, attestationObject } (base64url) -> { id, jwk, rpId, counter }
function verifyReg(cred, chal, origins) {
  const c = client(cred.clientDataJSON, 'webauthn.create', chal, origins);
  const att = cbor(unb64u(cred.attestationObject)).value; if (!(att instanceof Map)) throw new Error('attestation');
  const ad = authData(att.get('authData'), true);
  if (!ad.rpIdHash.equals(crypto.createHash('sha256').update(c.rpId).digest())) throw new Error('rpId');
  if (!(ad.flags & 0x01)) throw new Error('user not present');
  crypto.createPublicKey({ key: ad.jwk, format: 'jwk' });   // throws for a broken key
  return { id: b64u(ad.credId), jwk: ad.jwk, rpId: c.rpId, counter: ad.counter };
}

// login: { id, clientDataJSON, authenticatorData, signature } + stored { jwk, rpId, counter } -> new counter
function verifyAuth(cred, chal, origins, stored) {
  const c = client(cred.clientDataJSON, 'webauthn.get', chal, origins);
  if (c.rpId !== stored.rpId) throw new Error('rpId');
  const adRaw = unb64u(cred.authenticatorData); const ad = authData(adRaw, false);
  if (!ad.rpIdHash.equals(crypto.createHash('sha256').update(stored.rpId).digest())) throw new Error('rpId hash');
  if (!(ad.flags & 0x01)) throw new Error('user not present');
  const data = Buffer.concat([adRaw, crypto.createHash('sha256').update(c.raw).digest()]);
  const key = crypto.createPublicKey({ key: stored.jwk, format: 'jwk' }); const sig = unb64u(cred.signature);
  const ok = stored.jwk.kty === 'OKP' ? crypto.verify(null, data, key, sig) : crypto.verify('sha256', data, stored.jwk.kty === 'EC' ? { key, dsaEncoding: 'der' } : key, sig);
  if (!ok) throw new Error('signature');
  if (ad.counter && stored.counter && ad.counter <= stored.counter) throw new Error('counter');   // a cloned key
  return ad.counter;
}

// ── one-time codes (RFC 6238: 30 s, 6 digits, SHA-1, as every authenticator app does) ──
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32 = buf => { let bits = '', out = ''; for (const x of buf) bits += x.toString(2).padStart(8, '0'); for (let k = 0; k + 5 <= bits.length; k += 5) out += B32[parseInt(bits.slice(k, k + 5), 2)]; return out; };
const unb32 = s => { let bits = ''; for (const ch of String(s).toUpperCase().replace(/[^A-Z2-7]/g, '')) bits += B32.indexOf(ch).toString(2).padStart(5, '0'); const out = []; for (let k = 0; k + 8 <= bits.length; k += 8) out.push(parseInt(bits.slice(k, k + 8), 2)); return Buffer.from(out); };
const totpSecret = () => b32(crypto.randomBytes(20));
function totpAt(secret, step) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', unb32(secret)).update(msg).digest(); const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0');
}
// a code is accepted for the current 30 s and one step before/after (clock drift); each step only once (used = last step)
function totpCheck(secret, code, used = -1, now = Date.now()) {
  const c = String(code || '').replace(/\s/g, ''); if (!/^\d{6}$/.test(c)) return null;
  const s = Math.floor(now / 30000);
  for (const d of [0, -1, 1]) if (s + d > used && crypto.timingSafeEqual(Buffer.from(totpAt(secret, s + d)), Buffer.from(c))) return s + d;
  return null;
}
const totpUri = (secret, label, issuer = 'Home') => `otpauth://totp/${encodeURIComponent(issuer + ':' + label)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

module.exports = { cbor, coseToJwk, authData, challenge, verifyReg, verifyAuth, b64u, unb64u, totpSecret, totpAt, totpCheck, totpUri, b32, unb32 };
