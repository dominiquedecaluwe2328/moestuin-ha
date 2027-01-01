"""Constants for the Harvestino integration."""

from datetime import timedelta
from typing import Final

# The domain keeps the first name of the app: changing it would break existing gardens and automations.
DOMAIN: Final = "moestuin"
NAME: Final = "Harvestino"
OLD_NAME: Final = "Moestuin"

CONF_LANGUAGE: Final = "language"
CONF_LOCATION: Final = "location"
CONF_PLACE_NAME: Final = "place_name"
CONF_TEMPERATURE_UNIT: Final = "temperature_unit"
CONF_RAIN_UNIT: Final = "rain_unit"
CONF_WEIGHT_UNIT: Final = "weight_unit"
CONF_WEATHER_ENTITY: Final = "weather_entity"
CONF_AI_TASK_ENTITY: Final = "ai_task_entity"
CONF_NOTIFY_SERVICE: Final = "notify_service"
CONF_NOTIFY_FROST: Final = "notify_frost"
CONF_NOTIFY_WATER: Final = "notify_water"
CONF_NOTIFY_MONTHLY: Final = "notify_monthly"
CONF_NOTIFY_WEEKLY: Final = "notify_weekly"
CONF_NOTIFY_TIME: Final = "notify_time"
CONF_SHOP_LINKS: Final = "shop_links"
CONF_SHARE_PLANTS: Final = "share_new_plants"

# Where shared new plants go (see docs/plant-inbox.md). Empty until the inbox is online;
# the option to share is only shown when this is set.
SHARE_URL: Final = "https://moestuin-inbox.moestuin-ha.workers.dev/"

# Server for Harvestino Plus accounts, see plans.py. Empty until it is public: then the free version
# gets its limits and the settings show how to link an account.
PLUS_URL: Final = ""
# Where the contact form sends its messages, see contact.py. The form shows as soon as this answers.
CONTACT_URL: Final = "https://harvestino.app/v1/contact"
CONF_PLUS: Final = "plus_account"
CONF_SIDEBAR: Final = "sidebar"
CONF_VIEWERS: Final = "viewers"  # ids of the users who can look at the garden but not change it
CONF_NOTIFY_FERTILIZE: Final = "notify_fertilize"
CONF_NOTIFY_MICROGREENS: Final = "notify_microgreens"
CONF_NOTIFY_CHECKUPS: Final = "notify_checkups"
CONF_NOTIFY_TASKS: Final = "notify_tasks"
CONF_NOTIFY_EMAIL: Final = "notify_email"

LANGUAGES: Final = ["nl", "en", "fr", "de", "it", "pl", "pt", "es", "gl"]
DEFAULT_LANGUAGE: Final = "nl"
DEFAULT_NOTIFY_TIME: Final = "08:00:00"

# How temperatures and rain are shown, see units.py. "auto" follows Home Assistant.
AUTO_UNIT: Final = "auto"
FAHRENHEIT: Final = "fahrenheit"
INCH: Final = "inch"
POUND: Final = "pound"
TEMPERATURE_UNITS: Final = [AUTO_UNIT, "celsius", FAHRENHEIT]
RAIN_UNITS: Final = [AUTO_UNIT, "mm", INCH]
WEIGHT_UNITS: Final = [AUTO_UNIT, "kilo", POUND]

# In hass.data while the preferences are saved: the sidebar app stays where it is.
KEEP_PANEL: Final = f"{DOMAIN}_keep_panel"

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
ATTR_BELONGS_TO: Final = "belongs_to"
ATTR_PLANTED_ON: Final = "planted_on"
ATTR_NOTES: Final = "notes"

# What the user can record in the planting diary.
LOG_SET_OUT: Final = "set_out"  # potatoes, onion sets, garlic ("poten")
LOG_FERTILIZE: Final = "fertilize"
LOG_WATER: Final = "water"
LOG_PROBLEM: Final = "problem"
LOG_PHOTO: Final = "photo"  # just a picture of the plant
LOG_PRICK_OUT: Final = "prick_out"
LOG_THIN: Final = "thin"
LOG_CUTTINGS: Final = "cuttings"
LOG_CARE: Final = "care"  # pruning, earthing up and other jobs; which one is in "job"
LOG_CHECKUP: Final = "checkup"  # an answer to "how is it doing?", see checkups.py
# Looking after a plant that is already there: these say nothing about when it was planted.
CARE_ACTIONS: Final = [LOG_PRICK_OUT, LOG_THIN, LOG_CUTTINGS, LOG_CARE]
LOG_ACTIONS: Final = [
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTION_PLANT_OUT,
    LOG_SET_OUT,
    LOG_FERTILIZE,
    LOG_WATER,
    LOG_PROBLEM,
    LOG_PHOTO,
    *CARE_ACTIONS,
    ACTION_HARVEST,
]
# Actions after which a plant is in the ground and can be fed.
IN_GROUND_ACTIONS: Final = [ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT, LOG_SET_OUT]
# Actions with which a plant begins. With a date that is still to come they are a plan.
BEGIN_ACTIONS: Final = (ACTION_SOW_INDOORS, *IN_GROUND_ACTIONS)

# A plant counts as outside for this many days after it was sown outdoors or planted out,
# even when that is earlier than its calendar says.
INDOOR_START_DAYS: Final = 42  # head start of a plant that was bought or raised as a seedling
QUESTION_STANDING: Final = "standing"  # asked after the harvest: is this plant still there?
PICK_PAUSE_DAYS: Final = 7  # after a harvest: this long no advice to harvest again
QUICK_HARVEST_DAYS: Final = 21  # a plant that is ready late can still be harvested this long
RECENT_START_DAYS: Final = 60
# Months in which a frost warning without specific plants is still useful (late and early frost).
FROST_SEASON_MONTHS: Final = (4, 5, 6, 7, 8, 9, 10)

# Days between feeds, by how hungry a crop is. Feeding season is April - September.
FERTILIZE_INTERVAL_DAYS: Final = {"heavy": 14, "medium": 28, "light": 56}
FERTILIZE_MONTHS: Final = (4, 5, 6, 7, 8, 9)

# Months to give advice on sowing and planting outside in general. Outside them (garlic in
# October) only when a plant in the garden can go outside that month.
SOW_SEASON_MONTHS: Final = (3, 4, 5, 6, 7, 8, 9)
# Months in which beds in the open ground may need water; in winter the soil stays moist.
WATER_SEASON_MONTHS: Final = (4, 5, 6, 7, 8, 9, 10)

SERVICE_LOG_ACTION: Final = "log_action"
SERVICE_REMOVE_LOG_ENTRY: Final = "remove_log_entry"
ATTR_PLANT: Final = "plant"
ATTR_PLANTS: Final = "plants"
ATTR_AREA: Final = "area"
ATTR_ACTION: Final = "action"
ATTR_DATE: Final = "date"
ATTR_ENTRY_ID: Final = "entry_id"

# Garden plan (beds). Sizes are in centimetres.
DEFAULT_PLAN_WIDTH_CM: Final = 1000
DEFAULT_PLAN_LENGTH_CM: Final = 600
# Families that should not come back in the same bed within this many years.
ROTATION_YEARS: Final = 3
ROTATION_FAMILIES: Final = frozenset(
    {"brassicaceae", "solanaceae", "apiaceae", "amaryllidaceae", "fabaceae",
     "cucurbitaceae", "amaranthaceae", "asteraceae"}
)
SERVICE_SAVE_BED: Final = "save_bed"
SERVICE_DELETE_BED: Final = "delete_bed"
SERVICE_SET_PLAN: Final = "set_plan"
SERVICE_MOVE_PLANT: Final = "move_plant"
SERVICE_ARRANGE_BED: Final = "arrange_bed"
ATTR_BED: Final = "bed"
ATTR_BEDS: Final = "beds"
ATTR_EVERYWHERE: Final = "everywhere"
ATTR_SPOTS: Final = "spots"
MAX_SPOTS: Final = 200  # plants with a spot of their own; more than that stand in rows
ATTR_BED_ID: Final = "bed_id"
ATTR_NAME: Final = "name"
ATTR_X: Final = "x"
ATTR_Y: Final = "y"
ATTR_WIDTH: Final = "width"
ATTR_LENGTH: Final = "length"

ATTR_AMOUNT: Final = "amount"
ATTR_UNIT: Final = "unit"
ATTR_PHOTO: Final = "photo"
HARVEST_UNITS: Final = ["kg", "g", "lb", "oz", "pieces", "bunches"]
MEDIA_FOLDER: Final = "moestuin"

SERVICE_SAVE_SEED: Final = "save_seed"
SERVICE_DELETE_SEED: Final = "delete_seed"
ATTR_SEED_ID: Final = "seed_id"
ATTR_VARIETY: Final = "variety"
ATTR_YEAR: Final = "year"
ATTR_USE_BY: Final = "use_by"
ATTR_GERMINATION: Final = "germination"
ATTR_TESTED_ON: Final = "tested_on"
ATTR_STORAGE: Final = "storage"

SERVICE_WATER_BED: Final = "water_bed"
ATTR_MINUTES: Final = "minutes"
ATTR_MOISTURE_ENTITY: Final = "moisture_entity"
ATTR_MOISTURE_MIN: Final = "moisture_min"
ATTR_VALVE_ENTITY: Final = "valve_entity"
ATTR_WATER_MINUTES: Final = "water_minutes"

SERVICE_IDENTIFY_PROBLEM: Final = "identify_problem"
ATTR_LOG: Final = "log"
ATTR_JOB: Final = "job"

# After the season: a review per plant.
SERVICE_REVIEW_PLANT: Final = "review_plant"
ATTR_RATING: Final = "rating"
ATTR_VERDICT: Final = "verdict"
VERDICTS: Final = ["repeat", "maybe", "avoid"]
REVIEW_MONTH: Final = 10  # remind on 1 October and 1 November, see climate.review_months

# Climate zones, see climate.py.
TEMPERATE: Final = "temperate"  # North Sea and Atlantic lowlands: the calendars as they are
MILD: Final = "mild"  # around the Mediterranean, the inland south-east of the USA
WARM: Final = "warm"  # hardly any frost, hot summers: the far south of Europe, Gulf coast, California
OCEANIC: Final = "oceanic"  # hardly any frost, cool summers: Galicia, Brittany, Cornwall, San Francisco
PLAINS: Final = "plains"  # frosty winters, long hot summers: the Po valley, the Danube plain, the US around Washington
INLAND: Final = "inland"  # light frost, hot and dry summers: inland Spain and Portugal, central California
TROPICAL: Final = "tropical"  # no frost at all: south Florida, Hawaii
CONTINENTAL: Final = "continental"  # Central Europe: cold winters, warm summers
COOL: Final = "cool"  # Scotland, southern Scandinavia, Atlantic Canada and high ground
NORDIC: Final = "nordic"  # a short summer: the far north, the Canadian prairies, Alaska
# Humid summers and mild winters without real frost: Brisbane, Durban. Only used in the south.
SUBTROPICAL: Final = "subtropical"
# In the southern hemisphere the same climates have their seasons half a year later, see south.py.
SOUTH: Final = "_south"
NORTHERN_ZONES: Final = [TEMPERATE, OCEANIC, CONTINENTAL, PLAINS, COOL, NORDIC, MILD, INLAND, WARM, TROPICAL]
SOUTHERN_ZONES: Final = [f"{zone}{SOUTH}" for zone in (COOL, TEMPERATE, MILD, INLAND, WARM, SUBTROPICAL, TROPICAL)]
ZONES: Final = [*NORTHERN_ZONES, *SOUTHERN_ZONES]
# Here the cool season is the growing season; the months are in data/calendars.json.
TURNED_AROUND: Final = (WARM, SUBTROPICAL, TROPICAL, *(f"{zone}{SOUTH}" for zone in (WARM, SUBTROPICAL, TROPICAL)))
