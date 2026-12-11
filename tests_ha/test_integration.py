"""Home Heizung inside Home Assistant: set-up, learning sensors, control with preheat and hands-off after a manual change."""
from datetime import timedelta

from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service

from custom_components.home_heizung.const import DOMAIN

ROOM = "climate.wohnzimmer"


def room(hass, cur, target, action="idle", mode="heat"):
    hass.states.async_set(ROOM, mode, {"current_temperature": cur, "temperature": target, "hvac_action": action, "friendly_name": "Wohnzimmer"})


async def test_config_flow(hass: HomeAssistant):
    room(hass, 20, 20)
    hass.states.async_set("sensor.aussen", "3.5")
    r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert r["type"] is FlowResultType.FORM
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {"climates": []})
    assert r["errors"] == {"climates": "no_climates"}
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {"climates": [ROOM], "outside": "sensor.aussen"})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert hass.states.get("sensor.home_heizung_wohnzimmer_warm_up_speed").state == "1.5"   # not learned yet
    # a second set-up is refused
    r = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert r["type"] is FlowResultType.ABORT


async def setup(hass, options=None):
    room(hass, 20.6, 18)
    hass.states.async_set("sensor.aussen", "0.6")
    e = MockConfigEntry(domain=DOMAIN, data={"climates": [ROOM], "outside": "sensor.aussen"}, options=options or {})
    e.add_to_hass(hass)
    assert await hass.config_entries.async_setup(e.entry_id)
    await hass.async_block_till_done()
    return e, hass.data[DOMAIN][e.entry_id]


async def test_learning_from_samples(hass: HomeAssistant):
    e, c = await setup(hass)
    base = dt_util.utcnow().timestamp() - 10 * 86400
    rows, out = [], []
    for i in range(8):   # heating runs 1.2 deg/h, cool-downs 20 -> 19.2 in an hour at 0 outside
        at = base + i * 6 * 3600
        out.append({"at": at - 600, "t": 0.0})
        rows += [{"at": at, "t": 18.0, "h": 1}, {"at": at + 1800, "t": 18.6, "h": 1}, {"at": at + 3600, "t": 20.0, "h": 0}, {"at": at + 7200, "t": 19.2, "h": 0}, {"at": at + 7300, "t": 19.2, "h": 1}]
    c.hist["rooms"][ROOM], c.hist["out"] = rows, out
    c._models.clear()
    await c.async_refresh()
    await hass.async_block_till_done()
    assert hass.states.get("sensor.home_heizung_wohnzimmer_warm_up_speed").state == "1.2"
    assert hass.states.get("sensor.home_heizung_wohnzimmer_insulation").state == "mid"
    assert float(hass.states.get("sensor.home_heizung_wohnzimmer_cooling_constant").state) == 0.04
    assert len(c.hist["rooms"][ROOM]) == len(rows) + 1   # the refresh stored a new sample


async def test_control_preheats_and_respects_hand(hass: HomeAssistant, freezer):
    freezer.move_to(dt_util.now().replace(hour=12, minute=0))
    calls = async_mock_service(hass, "climate", "set_temperature")
    now = dt_util.now()
    start = (now + timedelta(minutes=30)).strftime("%H:%M")
    opts = {"rooms": {ROOM: {"control": True, "start": start, "end": "23:59", "comfort": 22, "eco": 18, "days": [str(d) for d in range(7)], "early_start": True, "early_off": False, "dip": 0.5, "slow": False}}}
    e, c = await setup(hass, opts)
    await c.async_control()
    assert calls and calls[-1].data["temperature"] == 22   # 20.6 -> 22 at 1.5 deg/h needs 56 min: preheat now
    assert hass.states.get("sensor.home_heizung_wohnzimmer_reason").state == "early"
    # the thermostat took it; someone turns it to 19 by hand: left alone
    room(hass, 20.6, 18)   # not reported yet: no hand change, nothing sent twice
    n0 = len(calls)
    await c.async_control()
    assert len(calls) == n0 and not c.hist["hand"]
    room(hass, 20.6, 22)
    await c.async_control()
    assert len(calls) == n0
    room(hass, 20.6, 19)   # by hand, right away (no waiting time needed)
    n = len(calls)
    await c.async_control()
    assert len(calls) == n
    assert c.hist["hand"].get(ROOM) is not None
    await c.async_refresh()
    await hass.async_block_till_done()
    assert hass.states.get("sensor.home_heizung_wohnzimmer_reason").state == "manual"
    # control off: nothing is sent, the hand mark goes
    hass.config_entries.async_update_entry(e, options={"rooms": {ROOM: {**opts["rooms"][ROOM], "control": False}}})
    await hass.async_block_till_done()
    c = hass.data[DOMAIN][e.entry_id]
    await c.async_control()
    assert len(calls) == n


async def test_thermostat_off_is_left_alone(hass: HomeAssistant):
    calls = async_mock_service(hass, "climate", "set_temperature")
    opts = {"rooms": {ROOM: {"control": True, "start": "00:00", "end": "23:59", "comfort": 22, "eco": 18, "days": [str(d) for d in range(7)]}}}
    e, c = await setup(hass, opts)
    room(hass, 20.6, None, mode="off")
    await c.async_control()
    assert not calls


async def test_options_flow(hass: HomeAssistant):
    e, c = await setup(hass)
    r = await hass.config_entries.options.async_init(e.entry_id)
    assert r["type"] is FlowResultType.MENU
    r = await hass.config_entries.options.async_configure(r["flow_id"], {"next_step_id": "pick"})
    r = await hass.config_entries.options.async_configure(r["flow_id"], {"room": ROOM})
    assert r["step_id"] == "room"
    base = {"control": True, "start": "07:00:00", "end": "06:00:00", "comfort": 21, "eco": 17, "days": ["0", "1"], "early_start": True, "early_off": True, "dip": "0.5", "slow": False, "window_temp": 7}
    r = await hass.config_entries.options.async_configure(r["flow_id"], base)
    assert r["errors"] == {"end": "end_before_start"}
    r = await hass.config_entries.options.async_configure(r["flow_id"], {**base, "end": "22:00:00"})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    assert e.options["rooms"][ROOM]["start"] == "07:00" and e.options["rooms"][ROOM]["dip"] == 0.5


async def test_presence_options(hass: HomeAssistant):
    e, c = await setup(hass)
    r = await hass.config_entries.options.async_init(e.entry_id)
    r = await hass.config_entries.options.async_configure(r["flow_id"], {"next_step_id": "general"})
    r = await hass.config_entries.options.async_configure(r["flow_id"], {"presence": ["person.ana"]})
    assert r["type"] is FlowResultType.CREATE_ENTRY and e.options["presence"] == ["person.ana"]


FULL = {"control": True, "comfort": 22, "eco": 18, "days": [str(d) for d in range(7)], "early_start": True, "early_off": False, "dip": 0.5, "slow": False, "window_temp": 7}


async def test_schedule_helper_window_and_presence(hass: HomeAssistant, freezer):
    freezer.move_to(dt_util.now().replace(hour=12, minute=0))
    calls = async_mock_service(hass, "climate", "set_temperature")
    nxt = dt_util.now() + timedelta(minutes=40)
    hass.states.async_set("schedule.wohnzimmer", "off", {"next_event": nxt.isoformat()})
    hass.states.async_set("binary_sensor.fenster", "off")
    hass.states.async_set("person.ana", "home")
    e, c = await setup(hass, {"presence": ["person.ana"], "rooms": {ROOM: {**FULL, "start": "00:00", "end": "23:59", "schedule": "schedule.wohnzimmer", "windows": ["binary_sensor.fenster"]}}})
    await c.async_control()
    assert calls[-1].data["temperature"] == 22   # schedule turns on in 40 min, the room needs 56: preheat now
    room(hass, 20.6, 22)
    hass.states.async_set("binary_sensor.fenster", "on")
    await c.async_control()
    assert calls[-1].data["temperature"] == 7    # window open
    room(hass, 20.6, 7)
    hass.states.async_set("binary_sensor.fenster", "off")
    await c.async_control()
    assert calls[-1].data["temperature"] == 22   # closed: back, no 'by hand' mix-up
    room(hass, 20.6, 22)
    hass.states.async_set("person.ana", "not_home")
    await c.async_control()
    assert calls[-1].data["temperature"] == 18   # nobody home: eco, no preheating
    room(hass, 20.6, 18)
    await c.async_refresh(); await hass.async_block_till_done()
    assert hass.states.get("sensor.home_heizung_wohnzimmer_reason").state == "away"
    hass.states.async_set("person.ana", "home")
    hass.states.async_set("schedule.wohnzimmer", "on", {"next_event": (dt_util.now() + timedelta(hours=3)).isoformat()})
    await c.async_control()
    assert calls[-1].data["temperature"] == 22   # schedule on
