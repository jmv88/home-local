// Alexa skill (0.108.0): Amazon's request check and the answers. Run: node test/voice/alexa.js
'use strict';
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ax = require('../../app/alexa.js');
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ax-'));
cp.execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', d + '/k.pem', '-out', d + '/c.pem', '-days', '2', '-subj', '/CN=echo-api.amazon.com', '-addext', 'subjectAltName=DNS:echo-api.amazon.com'], { stdio: 'ignore' });
const key = fs.readFileSync(d + '/k.pem'), cert = new crypto.X509Certificate(fs.readFileSync(d + '/c.pem'));
const U = 'https://s3.amazonaws.com/echo.api/echo-api-cert-12.pem';
const body = (o = {}) => Buffer.from(JSON.stringify({ version: '1.0', session: { application: { applicationId: 'amzn1.ask.skill.x' } }, request: { type: 'LaunchRequest', timestamp: new Date().toISOString(), ...o } }));
const H = raw => ({ signaturecertchainurl: U, 'signature-256': crypto.sign('sha256', raw, key).toString('base64') });
const O = { chain: async () => [cert], skipChain: true };
let n = 0; const ok = () => n++;
(async () => {
  for (const u of ['https://s3.amazonaws.com/echo.api/echo-api-cert.pem', 'https://s3.amazonaws.com:443/echo.api/echo-api-cert.pem', 'HTTPS://S3.AMAZONAWS.COM/echo.api/x.pem']) { assert.ok(ax.certUrlOk(u), u); ok(); }
  for (const u of ['http://s3.amazonaws.com/echo.api/x.pem', 'https://notamazon.com/echo.api/x.pem', 'https://s3.amazonaws.com/EcHo.aPi/x.pem', 'https://s3.amazonaws.com:563/echo.api/x.pem', 'https://s3.amazonaws.com/invalid.path/x.pem', 'https://s3.amazonaws.com/echo.api/../x.pem']) { assert.ok(!ax.certUrlOk(u), u); ok(); }
  const raw = body();
  assert.equal(await ax.verify(H(raw), raw, O), null); ok();
  assert.equal(await ax.verify({ ...H(raw), signaturecertchainurl: 'https://evil.example/echo.api/c.pem' }, raw, O), 'certurl'); ok();
  assert.equal(await ax.verify({}, raw, O), 'headers'); ok();
  const other = Buffer.from(raw.toString().replace('LaunchRequest', 'IntentRequest'));
  assert.equal(await ax.verify(H(raw), other, O), 'signature', 'changed body'); ok();
  const old = body({ timestamp: new Date(Date.now() - 200000).toISOString() });
  assert.equal(await ax.verify(H(old), old, O), 'time', 'replayed old request'); ok();
  assert.equal(await ax.verify(H(raw), raw, { chain: O.chain }), 'root', 'a self-signed certificate is not trusted'); ok();
  assert.equal(ax.chainOk([cert]), 'root'); ok();
  // answers
  const I = (name, slots) => ({ request: { type: 'IntentRequest', intent: { name, slots } } });
  let r = await ax.handle({ request: { type: 'LaunchRequest' } }, async () => assert.fail()); assert.equal(r.response.shouldEndSession, false); ok();
  r = await ax.handle(I('Befehl', { satz: { name: 'satz', value: 'bad auf 23 grad' } }), async t => ({ reply: 'Bad: 23 Grad. ' + t })); assert.equal(r.response.outputSpeech.text, 'Bad: 23 Grad. bad auf 23 grad'); assert.equal(r.response.shouldEndSession, true); ok();
  r = await ax.handle(I('Befehl', { satz: { name: 'satz', value: 'schlafzimer' } }), async () => ({ reply: 'Meinst du Schlafzimmer?', asking: true })); assert.equal(r.response.shouldEndSession, false); assert.ok(r.response.reprompt); ok();
  let heard; r = await ax.handle(I('AMAZON.YesIntent'), async t => { heard = t; return { reply: 'ok' }; }); assert.equal(heard, 'ja'); ok();
  r = await ax.handle(I('AMAZON.StopIntent'), async () => assert.fail()); assert.equal(r.response.shouldEndSession, true); ok();
  r = await ax.handle(I('Befehl', { satz: { name: 'satz', value: 'x' } }), async () => { throw new Error('boom'); }); assert.match(r.response.outputSpeech.text, /nicht geklappt/); ok();
  r = await ax.handle({ request: { type: 'SessionEndedRequest' } }); assert.deepEqual(r.response, {}); ok();
  const m = ax.model('Meine Heizung!'); assert.equal(m.interactionModel.languageModel.invocationName, 'meine heizung'); assert.ok(m.interactionModel.languageModel.types[0].values.length >= 20); ok();
  fs.rmSync(d, { recursive: true, force: true });
  console.log(`alexa ${n}/${n}`);
})().catch(e => { console.error(e); process.exit(1); });
