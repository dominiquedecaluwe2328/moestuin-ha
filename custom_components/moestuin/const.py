"""Constants for the Moestuin integration."""

from typing import Final

DOMAIN: Final = "moestuin"

CONF_LANGUAGE: Final = "language"
CONF_LOCATION: Final = "location"

LANGUAGES: Final = ["nl", "en"]
DEFAULT_LANGUAGE: Final = "nl"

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
