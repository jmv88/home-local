const vm = require('vm'), fs = require('fs');
const files = ['rooms-i18n.js','casa-i18n.js','app.js','feel.js','dnsui.js','failsafe.js','pause.js','security.js','moveover.js','calib.js','more.js','things.js','sky.js','humid.js','house.js','plandraw.js','plus.js','icons.js'];
const owner = { de: {}, en: {}, ro: {} }; const clashes = []; let cur = '';
const el = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : el, apply: () => el, construct: () => el, set: () => true });
const ctx = { console, setTimeout: () => 0, setInterval: () => 0, clearTimeout() {}, clearInterval() {}, localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} }, navigator: { language: 'de' }, location: { search: '', hostname: 'x', href: 'http://x/' }, document: el, window: null, fetch: () => new Promise(() => {}), matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, history: el, URLSearchParams, Intl, Date, Math, JSON };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
let wrapped = false;
for (const f of files) { cur = f; vm.runInContext(fs.readFileSync(require('path').join(__dirname, '..', 'public', f), 'utf8'), ctx, { filename: f });
  let LL = null; try { LL = vm.runInContext('typeof L !== "undefined" ? L : null', ctx); } catch {} if (!wrapped && LL && LL.de) { ctx.L = LL; wrapped = true; for (const lg of ['de', 'en', 'ro']) { const obj = ctx.L[lg]; for (const k of Object.keys(obj)) owner[lg][k] = f; ctx.L[lg] = new Proxy(obj, { set(t, k, v) { if (owner[lg][k] && owner[lg][k] !== cur && JSON.stringify(t[k]) !== JSON.stringify(v)) clashes.push(`${lg}.${String(k)}: ${owner[lg][k]} vs ${cur}`); owner[lg][k] = cur; t[k] = v; return true; } }); } } }
module.exports = () => clashes.filter(c => !/^\w+\.why:/.test(c));   // 'why' is extended on purpose (house.js adds homeday)
if (require.main === module) console.log(module.exports().join('\n') || 'no clashes');
