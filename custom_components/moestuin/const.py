"""Constants for the Moestuin integration."""

from datetime import timedelta
from typing import Final

DOMAIN: Final = "moestuin"

CONF_LANGUAGE: Final = "language"
CONF_LOCATION: Final = "location"
CONF_WEATHER_ENTITY: Final = "weather_entity"
CONF_AI_TASK_ENTITY: Final = "ai_task_entity"
CONF_NOTIFY_SERVICE: Final = "notify_service"
CONF_NOTIFY_FROST: Final = "notify_frost"
CONF_NOTIFY_WATER: Final = "notify_water"
CONF_NOTIFY_MONTHLY: Final = "notify_monthly"
CONF_NOTIFY_TIME: Final = "notify_time"
CONF_SHOP_LINKS: Final = "shop_links"
CONF_SIDEBAR: Final = "sidebar"

LANGUAGES: Final = ["nl", "en"]
DEFAULT_LANGUAGE: Final = "nl"
DEFAULT_NOTIFY_TIME: Final = "08:00:00"

WEATHER_UPDATE_INTERVAL: Final = timedelta(minutes=30)
FORECAST_DAYS: Final = 6  # today + 5 days
FROST_LOOKAHEAD_DAYS: Final = 2
DRY_LOOKAHEAD_DAYS: Final = 3
DRY_MAX_PRECIPITATION_MM: Final = 1.0
DRY_MIN_TEMPERATURE_C: Final = 20.0

# Garden actions a crop can have in a month.
ACTION_SOW_INDOORS: Final = "sow_indoors"
ACTION_SOW_OUTDOORS: Final = "sow_outdoors"
ACTION_PLANT_OUT: Final = "plant_out"
ACTION_HARVEST: Final = "harvest"
ACTIONS: Final = [
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTION_PLANT_OUT,
    ACTION_HARVEST,
]

SERVICE_ADD_PLANT: Final = "add_plant"
ATTR_CROP: Final = "crop"
ATTR_PLANTED_ON: Final = "planted_on"
ATTR_NOTES: Final = "notes"
