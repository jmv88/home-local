"""Set-up in the Home Assistant UI: thermostats + outside temperature; options: comfort period per room."""
from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import CONF_CLIMATES, CONF_OUTSIDE, CONF_ROOMS, DOMAIN
from .coordinator import ROOM_DEFAULTS

DAYS = ["0", "1", "2", "3", "4", "5", "6"]


class HeizungConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        errors: dict[str, str] = {}
        if user_input is not None:
            if not user_input.get(CONF_CLIMATES):
                errors[CONF_CLIMATES] = "no_climates"
            else:
                return self.async_create_entry(title="Home Heizung", data=user_input)
        schema = vol.Schema({
            vol.Required(CONF_CLIMATES): selector.EntitySelector(selector.EntitySelectorConfig(domain="climate", multiple=True)),
            vol.Optional(CONF_OUTSIDE): selector.EntitySelector(selector.EntitySelectorConfig(domain=["weather", "sensor"])),
        })
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return HeizungOptionsFlow()


class HeizungOptionsFlow(OptionsFlow):
    """Pick a room, then its comfort period and what Home Heizung may do there."""

    def __init__(self) -> None:
        self._room: str | None = None

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(step_id="init", menu_options=["pick", "general"])

    async def async_step_general(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Who counts as at home: persons, device trackers, groups or binary sensors; nobody home -> eco."""
        if user_input is not None:
            return self.async_create_entry(data={**self.config_entry.options, "presence": user_input.get("presence") or []})
        return self.async_show_form(step_id="general", data_schema=vol.Schema({
            vol.Optional("presence", description={"suggested_value": self.config_entry.options.get("presence") or []}): selector.EntitySelector(
                selector.EntitySelectorConfig(domain=["person", "device_tracker", "group", "binary_sensor", "input_boolean"], multiple=True)),
        }))

    async def async_step_pick(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        rooms = list(self.config_entry.data.get(CONF_CLIMATES, []))
        if user_input is not None:
            self._room = user_input["room"]
            return await self.async_step_room()
        return self.async_show_form(step_id="pick", data_schema=vol.Schema({
            vol.Required("room", default=rooms[0] if rooms else vol.UNDEFINED): selector.EntitySelector(selector.EntitySelectorConfig(domain="climate", include_entities=rooms)),
        }))

    async def async_step_room(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        assert self._room
        all_rooms = dict(self.config_entry.options.get(CONF_ROOMS, {}))
        cur = {**ROOM_DEFAULTS, **(all_rooms.get(self._room) or {})}
        errors: dict[str, str] = {}
        if user_input is not None:
            if user_input["end"][:5] <= user_input["start"][:5]:
                errors["end"] = "end_before_start"
            elif float(user_input["eco"]) > float(user_input["comfort"]):
                errors["eco"] = "eco_above_comfort"
            else:
                v = {"schedule": None, "windows": [], **user_input}
                v["start"], v["end"], v["dip"] = v["start"][:5], v["end"][:5], float(v["dip"])
                all_rooms[self._room] = v
                return self.async_create_entry(data={**self.config_entry.options, CONF_ROOMS: all_rooms})
        temp = selector.NumberSelector(selector.NumberSelectorConfig(min=5, max=25, step=0.5, unit_of_measurement="°C", mode=selector.NumberSelectorMode.BOX))
        schema = vol.Schema({
            vol.Required("control", default=cur["control"]): selector.BooleanSelector(),
            vol.Optional("schedule", description={"suggested_value": cur.get("schedule")}): selector.EntitySelector(selector.EntitySelectorConfig(domain="schedule")),
            vol.Required("start", default=cur["start"]): selector.TimeSelector(),
            vol.Required("end", default=cur["end"]): selector.TimeSelector(),
            vol.Required("comfort", default=cur["comfort"]): temp,
            vol.Required("eco", default=cur["eco"]): temp,
            vol.Required("days", default=[str(d) for d in cur["days"]]): selector.SelectSelector(selector.SelectSelectorConfig(
                options=DAYS, multiple=True, translation_key="days", mode=selector.SelectSelectorMode.LIST)),
            vol.Required("early_start", default=cur["early_start"]): selector.BooleanSelector(),
            vol.Required("early_off", default=cur["early_off"]): selector.BooleanSelector(),
            vol.Required("dip", default=str(cur["dip"])): selector.SelectSelector(selector.SelectSelectorConfig(
                options=["0.3", "0.5", "0.8", "1.0"], mode=selector.SelectSelectorMode.DROPDOWN)),
            vol.Required("slow", default=cur["slow"]): selector.BooleanSelector(),
            vol.Optional("windows", description={"suggested_value": cur.get("windows") or []}): selector.EntitySelector(selector.EntitySelectorConfig(domain="binary_sensor", multiple=True)),
            vol.Required("window_temp", default=float(cur.get("window_temp") or 7)): selector.NumberSelector(selector.NumberSelectorConfig(min=5, max=16, step=0.5, unit_of_measurement="°C", mode=selector.NumberSelectorMode.BOX)),
        })
        return self.async_show_form(step_id="room", data_schema=schema, errors=errors,
                                    description_placeholders={"room": (st.name if (st := self.hass.states.get(self._room)) else self._room)})
