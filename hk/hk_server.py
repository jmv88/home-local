# Home - HomeKit side: any number of HomeKit devices and bridges on the home network (HomeKit
# Accessory Protocol over IP), no cloud. HTTP on 127.0.0.1:HK_PORT only.
#   GET  /status              every thermostat of every pairing: temperature, set temperature, mode, humidity
#   GET  /things              every other accessory: lights, outlets, switches, purifiers, fans, sensors, covers, locks
#   GET  /pairings            paired devices
#   GET  /discover            HomeKit devices seen on the network
#   POST /pair   {id, pin}    pair with the 8-digit code (XXX-XX-XXX); the first pairing keeps the alias "tado"
#   POST /set    {aid, target?, mode?}   thermostat; aid is a number (first pairing) or "alias/aid"
#   POST /thing  {key, prop, value}      key "alias/aid/sid" from /things
#   POST /unpair {alias?}
#   POST /atv/pair|state|cmd|unpair {host, pin?, prop?, value?}   Apple TV via pyatv (hk/atv.py)
# Pairing keys: $HK_DATA/pairing.json
import asyncio, json, logging, os, pathlib, time, traceback, urllib.request
from zeroconf.asyncio import AsyncServiceBrowser, AsyncZeroconf
from aiohomekit import Controller
from aiohomekit.characteristic_cache import CharacteristicCacheFile
from aiohomekit.zeroconf import ZeroconfServiceListener
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import atv   # Apple TV (pyatv, optional)

DATA = os.environ.get('HK_DATA', '/data')
PAIRING = os.path.join(DATA, 'pairing.json')
ALIAS = 'tado'
PORT = int(os.environ.get('HK_PORT', '3097'))
EVENT_URL = os.environ.get('EVENT_URL', 'http://127.0.0.1:3099/internal/hk-event')
log = logging.getLogger('home-hk')
logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s')

# short HomeKit type ids
THERMOSTAT, CUR_T, TGT_T, CUR_MODE, TGT_MODE, HUM, NAME = 0x4A, 0x11, 0x35, 0x0F, 0x33, 0x10, 0x23
BATT_LOW, BATT_LEVEL = 0x79, 0x68
ACC_INFO = 0x3E
PER_DEV = 8   # seconds per paired device; a dead one must not block the others
# services worth showing (thermostats go to the heating side)
SVC_KIND = {0x43: 'light', 0x47: 'outlet', 0x49: 'switch', 0xBB: 'purifier', 0xB7: 'fan', 0x40: 'fan', 0x8A: 'temp', 0x82: 'hum',
            0x8D: 'air', 0x80: 'contact', 0x85: 'motion', 0x83: 'leak', 0x87: 'smoke', 0x7F: 'co', 0x84: 'lux', 0x8C: 'cover',
            0x45: 'lock', 0x41: 'garage', 0x86: 'occupancy', 0xD0: 'valve', 0xBC: 'heatercooler', 0xBD: 'humidifier', 0x96: 'battery'}
CHAR_PROP = {0x25: 'on', 0x08: 'brightness', 0x13: 'hue', 0x2F: 'saturation', 0xCE: 'ct', 0x26: 'inUse', 0xB0: 'active',
             0xA9: 'purifierState', 0x29: 'speed', 0x11: 'temp', 0x10: 'hum', 0x95: 'airQuality', 0xC6: 'pm25', 0xC7: 'pm10',
             0xC8: 'voc', 0x64: 'co2', 0x6A: 'contact', 0x22: 'motion', 0x70: 'leak', 0x76: 'smoke', 0x69: 'coDetected', 0x6B: 'lux',
             0x6D: 'position', 0x7C: 'targetPosition', 0x72: 'positionState', 0x1D: 'lock', 0x1E: 'lockTarget', 0x0E: 'door', 0x32: 'doorTarget',
             0x71: 'occupancy', 0xD2: 'inUse', 0x68: 'battery', 0x79: 'batteryLow', 0x75: 'online', 0xAB: 'filterLife', 0xAC: 'filterChange'}
EVENT_PROPS = ('on', 'active', 'contact', 'motion', 'leak', 'smoke', 'lock', 'door', 'position', 'occupancy', 'temp')
def short(t):
    t = str(t)
    return int(t.split('-')[0], 16) if '-' in t else int(t, 16)

class Bridge:
    def __init__(self):
        self.zc = None; self.ctrl = None; self.browser = None
        self.maps = {}; self.down = {}; self.err = None; self.lock = asyncio.Lock()

    async def start(self):
        os.makedirs(DATA, exist_ok=True)
        self.zc = AsyncZeroconf()
        self.browser = AsyncServiceBrowser(self.zc.zeroconf, ['_hap._tcp.local.', '_hap._udp.local.'], listener=ZeroconfServiceListener())
        self.ctrl = Controller(async_zeroconf_instance=self.zc, char_cache=CharacteristicCacheFile(pathlib.Path(DATA) / 'charmap.json'))
        await self.ctrl.async_start()
        if os.path.exists(PAIRING):
            try: self.ctrl.load_data(PAIRING)
            except Exception as e: self.err = 'pairing file: %s' % e
        self.subs = {}; self.unl = {}; self.seq = 0
        asyncio.get_running_loop().create_task(self.subscribe_loop())

    # ── events: the devices tell us when a value changes; the panel is poked at once ──
    async def subscribe_loop(self):
        while True:
            for alias in list(self.ctrl.aliases):
                if self.subs.get(alias): continue
                try:
                    p = self.ctrl.aliases[alias]
                    ts = await self.thermostats(alias)
                    want = [(aid, ch[k]) for _, aid, _, ch in ts for k in (CUR_T, TGT_T, CUR_MODE) if k in ch]
                    for t in self.thing_list(alias, await self.accessories(alias)):
                        want += [(t['aid'], c['iid']) for prop, c in t['chars'].items() if prop in EVENT_PROPS]
                    if alias in self.unl: self.unl.pop(alias)()          # no double listeners after a reconnect
                    self.unl[alias] = p.dispatcher_connect(lambda data, alias=alias: self.on_event(alias, data))
                    if want: await p.subscribe(want)
                    self.subs[alias] = True
                    log.info('subscribed %s: %d values', alias, len(want))
                except Exception as e:
                    log.warning('subscribe %s: %s', alias, e)
            await asyncio.sleep(120)

    def on_event(self, alias, data):
        self.seq += 1
        def poke():
            try:
                r = urllib.request.Request(EVENT_URL, data=json.dumps({'alias': alias, 'n': len(data)}).encode(), headers={'Content-Type': 'application/json'}, method='POST')
                urllib.request.urlopen(r, timeout=3).read()
            except Exception: pass
        asyncio.get_running_loop().run_in_executor(None, poke)

    def health(self):
        # every loaded pairing must also be in the file, or a restart would lose it
        try:
            with open(PAIRING) as f: saved = list(json.load(f))
        except Exception: saved = []
        loaded = list(self.ctrl.aliases)
        return {'loaded': loaded, 'saved': saved, 'missing': [a for a in loaded if a not in saved], 'subscribed': [a for a, v in self.subs.items() if v], 'events': self.seq}

    @property
    def pairing(self): return self.ctrl.aliases.get(ALIAS) or next(iter(self.ctrl.aliases.values()), None)

    # ── accessory maps, read once per pairing from /accessories ──
    async def accessories(self, alias):
        if self.maps.get(alias) is None:
            self.maps[alias] = await self.ctrl.aliases[alias].list_accessories_and_characteristics()
            self.ctrl.save_data(PAIRING)
        return self.maps[alias]

    def zid(self, alias, aid): return aid if alias == ALIAS else '%s/%s' % (alias, aid)

    async def thermostats(self, alias=None):
        # [(alias, aid, name, {type: iid})]
        out = []
        for al in ([alias] if alias else list(self.ctrl.aliases)):
            try: data = await self.accessories(al)
            except Exception as e: log.warning('accessories %s: %s', al, e); self.maps[al] = None; continue
            for acc in data:
                name = None; chars = {}
                for svc in acc['services']:
                    for c in svc['characteristics']:
                        if short(c['type']) == NAME and name is None: name = c.get('value')
                    if short(svc['type']) != THERMOSTAT: continue
                    for c in svc['characteristics']:
                        chars[short(c['type'])] = c['iid']
                        if short(c['type']) == NAME: name = c.get('value') or name
                if TGT_T in chars:
                    for svc in acc['services']:
                        for c in svc['characteristics']:
                            k = short(c['type'])
                            if k in (HUM, BATT_LOW, BATT_LEVEL) and k not in chars: chars[k] = c['iid']
                    out.append((al, acc['aid'], name or 'aid %s' % acc['aid'], chars))
        return out

    async def status(self):
        if not self.ctrl.aliases: return {'paired': False, 'error': self.err}
        async with self.lock:
            zones = []; errs = []
            for al in list(self.ctrl.aliases):
                if self.down.get(al, 0) > time.time(): errs.append('%s: not reachable' % al); continue
                try:
                    ts = await asyncio.wait_for(self.thermostats(al), PER_DEV)
                    want = [(aid, iid) for _, aid, _, ch in ts for k, iid in ch.items() if k in (CUR_T, TGT_T, CUR_MODE, TGT_MODE, HUM, BATT_LOW, BATT_LEVEL)]
                    vals = await asyncio.wait_for(self.ctrl.aliases[al].get_characteristics(want), PER_DEV) if want else {}
                    self.down.pop(al, None)
                    for _, aid, name, ch in ts:
                        v = lambda k: (vals.get((aid, ch[k])) or {}).get('value') if k in ch else None
                        zones.append({'aid': self.zid(al, aid), 'name': name, 'temp': v(CUR_T), 'target': v(TGT_T), 'mode': v(TGT_MODE), 'heating': v(CUR_MODE), 'humidity': v(HUM), 'batteryLow': v(BATT_LOW), 'battery': v(BATT_LEVEL)})
                except Exception as e:
                    if isinstance(e, (TimeoutError, asyncio.TimeoutError)): self.down[al] = time.time() + 60
                    errs.append('%s: %s' % (al, 'not reachable' if isinstance(e, (TimeoutError, asyncio.TimeoutError)) else (str(e) or e.__class__.__name__))); self.maps[al] = None; self.subs[al] = False
            self.err = '; '.join(errs) or None
            if errs and not zones and len(errs) == len(self.ctrl.aliases): return {'paired': True, 'error': self.err}
            return {'paired': True, 'at': int(time.time() * 1000), 'zones': zones, **({'warn': self.err} if self.err else {})}

    def split(self, aid):
        s = str(aid)
        if '/' in s: al, a = s.rsplit('/', 1); return al, int(a)
        return (ALIAS if ALIAS in self.ctrl.aliases else next(iter(self.ctrl.aliases), ALIAS)), int(s)

    async def set(self, b):
        async with self.lock:
            al, aid = self.split(b['aid'])
            if al not in self.ctrl.aliases: raise ValueError('unknown pairing')
            z = next((t for t in await self.thermostats(al) if t[1] == aid), None)
            if not z: raise ValueError('unknown aid')
            _, aid, _, ch = z; puts = []
            if b.get('mode') is not None: puts.append((aid, ch[TGT_MODE], int(b['mode'])))
            if b.get('target') is not None: puts.append((aid, ch[TGT_T], float(b['target'])))
            res = await self.ctrl.aliases[al].put_characteristics(puts)
            bad = {k: v for k, v in (res or {}).items() if v.get('status', 0) != 0}
            if bad: raise ValueError('device refused: %s' % bad)
            return {'ok': True}

    # ── every other accessory: one "thing" per useful service ──
    def thing_list(self, alias, data):
        out = []
        for acc in data:
            accname = None
            for svc in acc['services']:
                if short(svc['type']) == ACC_INFO:
                    for c in svc['characteristics']:
                        if short(c['type']) == NAME: accname = c.get('value')
            for svc in acc['services']:
                kind = SVC_KIND.get(short(svc['type']))
                if not kind: continue
                chars = {}; name = None
                for c in svc['characteristics']:
                    k = short(c['type'])
                    if k == NAME: name = c.get('value')
                    prop = CHAR_PROP.get(k)
                    if prop: chars[prop] = {'iid': c['iid'], 'w': 'pw' in (c.get('perms') or []), 'min': c.get('minValue'), 'max': c.get('maxValue'), 'step': c.get('minStep')}
                if not chars: continue
                out.append({'key': '%s/%s/%s' % (alias, acc['aid'], svc['iid']), 'alias': alias, 'aid': acc['aid'], 'kind': kind, 'name': name or accname or kind, 'acc': accname, 'chars': chars})
        return out

    async def things(self):
        async def one(al):
            try:
                if self.down.get(al, 0) > time.time(): raise TimeoutError('not reachable')
                items = self.thing_list(al, await asyncio.wait_for(self.accessories(al), PER_DEV))
                want = [(t['aid'], c['iid']) for t in items for c in t['chars'].values()]
                vals = await asyncio.wait_for(self.ctrl.aliases[al].get_characteristics(want), PER_DEV) if want else {}
                self.down.pop(al, None); res = []
                for t in items:
                    t['values'] = {p: (vals.get((t['aid'], c['iid'])) or {}).get('value') for p, c in t['chars'].items()}
                    t['writable'] = [p for p, c in t['chars'].items() if c['w']]
                    t['range'] = {p: [c['min'], c['max'], c['step']] for p, c in t['chars'].items() if c['min'] is not None}
                    del t['chars']; res.append(t)
                return res
            except Exception as e:
                dead = isinstance(e, (TimeoutError, asyncio.TimeoutError))
                if dead and self.down.get(al, 0) <= time.time(): self.down[al] = time.time() + 60   # skip for a minute, then try again
                log.warning('things %s: %s', al, str(e) or e.__class__.__name__); self.maps[al] = None; self.subs[al] = False
                return [{'key': al, 'alias': al, 'kind': 'error', 'name': al, 'error': 'not reachable' if dead else (str(e) or e.__class__.__name__)}]
        async with self.lock:   # all paired devices at the same time: a slow one costs PER_DEV once, not per device
            parts = await asyncio.gather(*(one(al) for al in list(self.ctrl.aliases)))
        return {'things': [t for part in parts for t in part]}

    async def thing(self, b):
        al, aid, sid = str(b['key']).rsplit('/', 2); aid = int(aid); sid = int(sid)
        if al not in self.ctrl.aliases: raise ValueError('unknown pairing')
        async with self.lock:
            item = next((t for t in self.thing_list(al, await self.accessories(al)) if t['aid'] == aid and int(t['key'].rsplit('/', 1)[1]) == sid), None)
            if not item: raise ValueError('unknown accessory')
            c = item['chars'].get(b.get('prop'))
            if not c or not c['w']: raise ValueError('not writable')
            v = b.get('value')
            if isinstance(v, bool) and b.get('prop') != 'on': v = int(v)   # 'on' is a bool in HomeKit, the rest are numbers
            if c['min'] is not None and isinstance(v, (int, float)) and not isinstance(v, bool): v = max(c['min'], min(c['max'] if c['max'] is not None else v, v))
            res = await self.ctrl.aliases[al].put_characteristics([(aid, c['iid'], v)])
            bad = {k: x for k, x in (res or {}).items() if x.get('status', 0) != 0}
            if bad: raise ValueError('device refused: %s' % bad)
            return {'ok': True}

    def pairings(self):
        return {'pairings': [{'alias': a, 'id': (getattr(p, 'pairing_data', None) or {}).get('AccessoryPairingID')} for a, p in self.ctrl.aliases.items()]}

    async def discover(self):
        out = []
        async for d in self.ctrl.async_discover():
            i = d.description
            out.append({'id': i.id, 'name': i.name, 'model': i.model, 'paired': not (i.status_flags & 1), 'category': int(i.category)})
        return out

    async def pair(self, b):
        dev = str(b['id']).lower()
        for a, p in self.ctrl.aliases.items():
            if str((getattr(p, 'pairing_data', None) or {}).get('AccessoryPairingID', '')).lower() == dev: raise ValueError('already paired')
        # the first pairing keeps the old name "tado" (existing installs and thermostat ids stay the same)
        alias = ALIAS if not self.ctrl.aliases else 'hk-' + ''.join(ch for ch in dev if ch.isalnum())
        pin = str(b.get('pin', '')).strip()
        if len(pin.replace('-', '')) != 8 or not pin.replace('-', '').isdigit(): raise ValueError('code must have 8 digits')
        digits = pin.replace('-', ''); pin = '%s-%s-%s' % (digits[:3], digits[3:5], digits[5:])
        disc = await self.ctrl.async_find(dev)
        finish = await disc.async_start_pairing(alias)
        pairing = await finish(pin)
        # aiohomekit 4 puts the new pairing in controller.pairings[alias] only; save_data() writes
        # controller.aliases -> register it there too, or the keys are lost (happened 2026-12-08)
        self.ctrl.aliases[alias] = pairing or self.ctrl.pairings.get(alias)
        self.ctrl.save_data(PAIRING); self.maps[alias] = None; self.subs[alias] = False
        if not self.ctrl.aliases.get(alias): raise ValueError('pairing not stored')
        with open(PAIRING) as f:
            if alias not in json.load(f): raise ValueError('pairing not written to file')
        return {'ok': True, 'alias': alias}

    async def unpair(self, b=None):
        alias = (b or {}).get('alias') or ALIAS
        if not self.ctrl.aliases.get(alias): return {'ok': True}
        try: await self.ctrl.remove_pairing(alias)
        except Exception as e: log.warning('remove_pairing: %s', e)
        self.ctrl.aliases.pop(alias, None)
        self.ctrl.save_data(PAIRING); self.maps.pop(alias, None); self.subs.pop(alias, None)
        return {'ok': True}

B = Bridge()

async def handle(reader, writer):
    try:
        head = await asyncio.wait_for(reader.readuntil(b'\r\n\r\n'), 10)
        lines = head.decode('latin1').split('\r\n'); method, path, _ = lines[0].split(' ', 2)
        hdr = {l.split(':', 1)[0].lower(): l.split(':', 1)[1].strip() for l in lines[1:] if ':' in l}
        n = int(hdr.get('content-length', '0') or 0)
        body = json.loads((await reader.readexactly(n)).decode() or '{}') if n else {}
        try:
            if method == 'GET' and path == '/status': out = await B.status()
            elif method == 'GET' and path == '/discover': out = await asyncio.wait_for(B.discover(), 20)
            elif method == 'POST' and path == '/pair': out = await asyncio.wait_for(B.pair(body), 300)
            elif method == 'POST' and path == '/set': out = await asyncio.wait_for(B.set(body), 20)
            elif method == 'POST' and path == '/unpair': out = await B.unpair(body)
            elif method == 'GET' and path == '/health': out = B.health()
            elif method == 'GET' and path == '/things': out = await asyncio.wait_for(B.things(), 120)
            elif method == 'POST' and path == '/thing': out = await asyncio.wait_for(B.thing(body), 20)
            elif method == 'GET' and path == '/pairings': out = B.pairings()
            elif method == 'POST' and path == '/atv/pair': out = await asyncio.wait_for(atv.pair(body), 60)
            elif method == 'POST' and path == '/atv/state': out = await asyncio.wait_for(atv.state(body), 25)
            elif method == 'POST' and path == '/atv/cmd': out = await asyncio.wait_for(atv.cmd(body), 25)
            elif method == 'POST' and path == '/atv/unpair': out = atv.unpair(body)
            else: out, code = {'error': 'not found'}, 404
            code = locals().get('code', 200)
        except Exception as e:
            log.warning('%s %s: %s', method, path, traceback.format_exc(limit=2))
            out, code = {'error': str(e) or e.__class__.__name__}, 400
        data = json.dumps(out).encode()
        writer.write(b'HTTP/1.1 %d X\r\nContent-Type: application/json\r\nContent-Length: %d\r\nConnection: close\r\n\r\n' % (code, len(data)) + data)
        await writer.drain()
    except Exception as e:
        log.warning('request: %s', e)
    finally:
        writer.close()

async def main():
    await B.start()
    srv = await asyncio.start_server(handle, '127.0.0.1', PORT)
    log.info('listening on 127.0.0.1:%d, pairings=%s', PORT, list(B.ctrl.aliases))
    async with srv: await srv.serve_forever()

asyncio.run(main())
