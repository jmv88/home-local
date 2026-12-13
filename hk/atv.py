# Home - Apple TV through pyatv (the library Home Assistant's apple_tv integration uses), owner 2026-12-13.
# Pairing: Companion protocol (power, apps, volume), then AirPlay (what plays, on tvOS 15+). Each step shows a 4-digit
# code on the TV. Credentials: $HK_DATA/appletv.json
import asyncio, json, os
try:
    import pyatv
    from pyatv.const import Protocol, PowerState, DeviceState
except Exception:   # image without pyatv: Apple TV is simply not offered
    pyatv = None

DATA = os.environ.get('HK_DATA', '/data')
FILE = os.path.join(DATA, 'appletv.json')
STEPS = ['Companion', 'AirPlay']
_pending = {}   # host -> {'h': pairing handler, 'step': name}


def _load():
    try:
        with open(FILE) as f: return json.load(f)
    except Exception: return {}


def _save(d):
    tmp = FILE + '.tmp'
    with open(tmp, 'w') as f: json.dump(d, f)
    os.chmod(tmp, 0o600); os.replace(tmp, FILE)


async def _conf(host):
    loop = asyncio.get_running_loop()
    res = await pyatv.scan(loop, hosts=[host], timeout=5)
    if not res: raise Exception('no answer')
    return res[0]


async def _begin(host, step):
    conf = await _conf(host)
    if not conf.get_service(getattr(Protocol, step)): return False
    h = await pyatv.pair(conf, getattr(Protocol, step), asyncio.get_running_loop(), name='Home')
    await h.begin()
    old = _pending.pop(host, None)
    if old:
        try: await old['h'].close()
        except Exception: pass
    _pending[host] = {'h': h, 'step': step}
    return True


async def pair(b):
    """{host} starts (TV shows a code); {host, pin} finishes the current step and starts the next one if any."""
    if pyatv is None: raise Exception('atv missing')
    host = str(b.get('host', ''))[:100]
    pin = str(b.get('pin') or '').strip()
    p = _pending.get(host)
    if not pin or not p:
        for step in STEPS:
            if await _begin(host, step): return {'code': step}
        raise Exception('no answer')
    h = p['h']
    h.pin(pin)
    try:
        await h.finish()
    finally:
        await h.close(); _pending.pop(host, None)
    if not h.has_paired: raise Exception('tv wrong code')
    d = _load(); d.setdefault(host, {})[p['step']] = h.service.credentials; _save(d)
    i = STEPS.index(p['step'])
    for step in STEPS[i + 1:]:
        if await _begin(host, step): return {'code': step}
    return {'paired': True}


async def _connect(host):
    if pyatv is None: raise Exception('atv missing')
    cred = _load().get(host)
    if not cred: raise Exception('tv code')
    conf = await _conf(host)
    for step, c in cred.items(): conf.set_credentials(getattr(Protocol, step), c)
    return await pyatv.connect(conf, asyncio.get_running_loop())


async def state(b):
    atv = await _connect(str(b.get('host', ''))[:100])
    try:
        out = {'name': atv.device_info.model_str if atv.device_info else 'Apple TV', 'on': None, 'playing': None, 'title': None, 'app': None, 'volume': None}
        try: out['on'] = atv.power.power_state == PowerState.On
        except Exception: pass
        try:
            m = await atv.metadata.playing()
            out['playing'] = m.device_state == DeviceState.Playing
            out['title'] = ' - '.join(x for x in [m.artist, m.title] if x)[:120] or None
        except Exception: pass
        try: out['app'] = atv.metadata.app.name if atv.metadata.app else None
        except Exception: pass
        try: out['volume'] = round(atv.audio.volume)
        except Exception: pass
        return out
    finally:
        atv.close()


async def cmd(b):
    atv = await _connect(str(b.get('host', ''))[:100])
    try:
        prop, v = b.get('prop'), b.get('value')
        if prop == 'on': await (atv.power.turn_on() if v else atv.power.turn_off())
        elif prop == 'play': await (atv.remote_control.play() if v else atv.remote_control.pause())
        elif prop == 'volume': await atv.audio.set_volume(max(0.0, min(100.0, float(v))))
        else: raise Exception('not writable')
        return {'ok': True}
    finally:
        atv.close()


def unpair(b):
    d = _load(); d.pop(str(b.get('host', '')), None); _save(d); return {'ok': True}
