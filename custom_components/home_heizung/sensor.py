"""Per room: warm-up speed, cooling, insulation, minutes to comfort, what Home Heizung wants now."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorEntityDescription, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory, UnitOfTemperature, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN
from .coordinator import HeizungCoordinator


@dataclass(frozen=True, kw_only=True)
class HeizungSensor(SensorEntityDescription):
    value: Callable[[dict[str, Any]], Any]


SENSORS = (
    HeizungSensor(key="rate", translation_key="rate", native_unit_of_measurement="°C/h", state_class=SensorStateClass.MEASUREMENT,
                  suggested_display_precision=2, value=lambda d: d["rate"]),
    HeizungSensor(key="preheat", translation_key="preheat", native_unit_of_measurement=UnitOfTime.MINUTES,
                  device_class=SensorDeviceClass.DURATION, value=lambda d: d["preheat"]),
    HeizungSensor(key="insulation", translation_key="insulation", device_class=SensorDeviceClass.ENUM,
                  options=["good", "mid", "poor"], value=lambda d: d["insulation"]),
    HeizungSensor(key="k", translation_key="k", native_unit_of_measurement="1/h", suggested_display_precision=3,
                  entity_category=EntityCategory.DIAGNOSTIC, value=lambda d: d["k"]),
    HeizungSensor(key="wanted", translation_key="wanted", native_unit_of_measurement=UnitOfTemperature.CELSIUS,
                  device_class=SensorDeviceClass.TEMPERATURE, value=lambda d: d["wanted"] if d["control"] else None),
    HeizungSensor(key="why", translation_key="why", device_class=SensorDeviceClass.ENUM,
                  options=["plan", "early", "coast", "manual", "window", "away"], value=lambda d: d["why"] if d["control"] else None),
)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, add: AddEntitiesCallback) -> None:
    coord: HeizungCoordinator = hass.data[DOMAIN][entry.entry_id]
    add(RoomSensor(coord, eid, d) for eid in coord.climates for d in SENSORS)


class RoomSensor(CoordinatorEntity[HeizungCoordinator], SensorEntity):
    _attr_has_entity_name = True
    entity_description: HeizungSensor

    def __init__(self, coord: HeizungCoordinator, climate: str, desc: HeizungSensor) -> None:
        super().__init__(coord)
        self.entity_description = desc
        self._climate = climate
        self._attr_unique_id = f"{climate}_{desc.key}"
        st = coord.hass.states.get(climate)
        name = (st.name if st else climate.split(".", 1)[1])
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, climate)}, name=f"Home Heizung {name}", manufacturer="Home Heizung")

    @property
    def native_value(self) -> Any:
        d = (self.coordinator.data or {}).get(self._climate)
        return self.entity_description.value(d) if d else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        d = (self.coordinator.data or {}).get(self._climate)
        if not d or self.entity_description.key != "rate":
            return None
        return {"median": d["rate_median"], "follows_outside": d["learned_outside"], "samples": d["samples"]}
