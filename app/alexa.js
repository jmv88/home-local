'use strict';
// Alexa skill of one's own (owner 2026-12-21: "leaga Alexa de Home"). A private custom skill in the person's free Amazon
// developer account sends what was said to Home (/hook/alexa/<key>, through the portal when linked); Home understands
// it with the same rules as the Command button (app/voice.js) and answers in German (Alexa has no Romanian).
// Every request is checked as Amazon asks: certificate from Amazon's own address, valid for echo-api.amazon.com and
// signed up to a trusted root, the body's signature, a fresh timestamp. The first skill that calls is pinned.
const crypto = require('crypto');
const tls = require('tls');

const certs = new Map();   // certificate address -> { at, chain }
async function certChain(u, fetchFn = fetch) {
  const c = certs.get(u); if (c && Date.now() - c.at < 6 * 3600000) return c.chain;
  const r = await fetchFn(u, { signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error('cert ' + r.status);
  const pem = await r.text();
  const chain = (pem.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) || []).map(x => new crypto.X509Certificate(x));
  if (!chain.length) throw new Error('cert empty');
  certs.set(u, { at: Date.now(), chain }); if (certs.size > 20) certs.delete(certs.keys().next().value);
  return chain;
}
// https://s3.amazonaws.com/echo.api/... only (case of scheme and host ignored, port 443 or none, no '..')
function certUrlOk(u) {
  let x; try { x = new URL(u); } catch { return false; }
  return x.protocol === 'https:' && x.hostname.toLowerCase() === 's3.amazonaws.com' && (x.port === '' || x.port === '443') && x.pathname.startsWith('/echo.api/') && !/\/\.\.?(\/|$)/.test(decodeURIComponent(x.pathname));
}
let roots = null;
const rootsOf = () => roots || (roots = tls.rootCertificates.map(p => { try { return new crypto.X509Certificate(p); } catch { return null; } }).filter(Boolean));
function chainOk(chain, now = Date.now()) {
  const leaf = chain[0];
  for (const c of chain) if (Date.parse(c.validFrom) > now || Date.parse(c.validTo) < now) return 'expired';
  if (!leaf.checkHost('echo-api.amazon.com')) return 'host';
  for (let i = 0; i < chain.length - 1; i++) if (!chain[i].checkIssued(chain[i + 1]) || !chain[i].verify(chain[i + 1].publicKey)) return 'chain';
  // trusted when a certificate of the chain is a known root (same name and key: Amazon sends cross-signed copies) or signed by one
  const same = (a, b) => a.subject === b.subject && a.publicKey.export({ type: 'spki', format: 'der' }).equals(b.publicKey.export({ type: 'spki', format: 'der' }));
  const ok = chain.some(c => rootsOf().some(r => same(c, r) || (c.checkIssued(r) && c.verify(r.publicKey))));
  return ok ? null : 'root';
}
// raw: the body exactly as it came (Buffer). Returns null when good, otherwise why not.
async function verify(headers, raw, opts = {}) {
  const now = opts.now || Date.now();
  const u = headers.signaturecertchainurl, sig = headers['signature-256'];
  if (!u || !sig) return 'headers';
  if (!certUrlOk(u)) return 'certurl';
  let chain; try { chain = await (opts.chain ? opts.chain(u) : certChain(u)); } catch { return 'certfetch'; }
  const bad = opts.skipChain ? null : chainOk(chain, now); if (bad) return bad;
  let good = false; try { good = crypto.verify('sha256', raw, chain[0].publicKey, Buffer.from(String(sig), 'base64')); } catch {}
  if (!good) return 'signature';
  let b; try { b = JSON.parse(raw.toString('utf8')); } catch { return 'json'; }
  const ts = Date.parse(b && b.request && b.request.timestamp);
  if (!ts || Math.abs(now - ts) > 150000) return 'time';
  return null;
}

const speak = (text, end = true, reprompt) => ({ version: '1.0', response: { outputSpeech: { type: 'PlainText', text: String(text || '').slice(0, 7000) }, ...(reprompt ? { reprompt: { outputSpeech: { type: 'PlainText', text: reprompt } } } : {}), shouldEndSession: end } });
const HELP = 'Sag zum Beispiel: Schlafzimmer auf 23 Grad. Lüften im ganzen Haus. Heizung aus. Wie warm ist es im Bad. Was soll ich tun?';
// what Alexa heard -> the sentence for the rules (the slot of the catch-all intent, or yes/no)
function textOf(b) {
  const r = b.request || {}, i = r.intent || {}, n = i.name || '';
  if (n === 'AMAZON.YesIntent') return 'ja';
  if (n === 'AMAZON.NoIntent') return 'nein';
  const s = i.slots || {};
  return Object.values(s).map(x => x && x.value).filter(Boolean).join(' ').trim();
}
// b: the request; run(text) -> { reply, asking }. Never throws: Alexa always gets an answer.
async function handle(b, run) {
  const r = (b && b.request) || {}, n = (r.intent || {}).name || '';
  if (r.type === 'SessionEndedRequest') return { version: '1.0', response: {} };
  if (r.type === 'LaunchRequest') return speak('Ja? Was soll die Heizung tun?', false, HELP);
  if (r.type !== 'IntentRequest') return speak('');
  if (n === 'AMAZON.HelpIntent') return speak(HELP, false, 'Was soll ich tun?');
  if (n === 'AMAZON.StopIntent' || n === 'AMAZON.CancelIntent' || n === 'AMAZON.NavigateHomeIntent') return speak('Okay.');
  if (n === 'AMAZON.FallbackIntent') return speak('Das habe ich nicht verstanden. Sag es bitte anders.', false, HELP);
  const text = textOf(b);
  if (!text) return speak('Was soll ich tun?', false, HELP);
  try { const o = await run(text); return o.asking ? speak(o.reply, false, o.reply) : speak(o.reply); }
  catch (e) { return speak('Das hat nicht geklappt.'); }
}

// the interaction model to paste in the Alexa developer console (JSON editor), German
const SAMPLES = ['schlafzimmer auf dreiundzwanzig grad', 'heizung aus', 'lüften im ganzen haus', 'lüften im bad', 'mach die heizung im wohnzimmer aus',
  'stelle das bad auf zweiundzwanzig grad', 'wie warm ist es im schlafzimmer', 'wie warm ist es im wohnzimmer', 'heizung wieder an', 'zurück zum zeitplan',
  'mir ist kalt im büro', 'im schlafzimmer ist es zu warm', 'wärmer im bad', 'kälter im schlafzimmer', 'wir kommen um achtzehn uhr nach hause', 'ich bin zu hause',
  'wir sind weg', 'wie viel haben wir diese woche geheizt', 'bad auf dreiundzwanzig grad bis zwanzig uhr', 'heizung im arbeitszimmer aus für eine stunde',
  'wohnzimmer zwei grad wärmer', 'alle räume auf einundzwanzig grad', 'fenster auf im schlafzimmer', 'heizung überall aus', 'wie ist die temperatur im büro',
  'stell die heizung im bad höher', 'stell die heizung im wohnzimmer niedriger', 'lüften für zehn minuten', 'schlafzimmer zweiundzwanzig', 'bad auf normal'];
function model(invocation = 'meine heizung') {
  return { interactionModel: { languageModel: {
    invocationName: String(invocation || 'meine heizung').toLowerCase().replace(/[^a-zäöüß ]/g, '').replace(/\s+/g, ' ').trim() || 'meine heizung',
    intents: [
      { name: 'Befehl', slots: [{ name: 'satz', type: 'SATZ' }], samples: ['{satz}', 'bitte {satz}', 'dass {satz}', 'ob {satz}'] },
      { name: 'AMAZON.YesIntent', samples: [] }, { name: 'AMAZON.NoIntent', samples: [] }, { name: 'AMAZON.HelpIntent', samples: [] },
      { name: 'AMAZON.StopIntent', samples: [] }, { name: 'AMAZON.CancelIntent', samples: [] }, { name: 'AMAZON.NavigateHomeIntent', samples: [] },
      { name: 'AMAZON.FallbackIntent', samples: [] },
    ],
    types: [{ name: 'SATZ', values: SAMPLES.map(v => ({ name: { value: v } })) }],
  } } };
}
module.exports = { verify, certUrlOk, chainOk, handle, model, textOf, speak };
