"""Tests for talking to the garden, through Home Assistant's own conversation agent."""

from __future__ import annotations

import re

import pytest

from homeassistant.components import conversation
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import intent, llm
from homeassistant.setup import async_setup_component

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.voice import INTENT_LOG

TODAY = "2027-05-15"  # a Saturday, see conftest


@pytest.fixture
async def assist(hass: HomeAssistant, no_wikipedia):
    """Home Assistant's voice assistant, loaded before the garden."""
    no_wikipedia.get(re.compile(r"https://(nl|en)\.wikipedia\.org/.*"), status=404)
    assert await async_setup_component(hass, "homeassistant", {})
    assert await async_setup_component(hass, "conversation", {})


@pytest.fixture
def say(hass: HomeAssistant, assist, entry):
    """Say something and return the answer."""

    async def _say(sentence: str, language: str = "nl") -> str:
        result = await conversation.async_converse(hass, sentence, None, Context(), language=language)
        await hass.async_block_till_done()
        return result.response.speech["plain"]["speech"]

    return _say


def diary(entry) -> list[tuple]:
    """Return (plant, action, date, amount, unit, note) for every entry, oldest plant first."""
    return [
        (p.name, e["action"], e["date"], e.get("amount"), e.get("unit"), e["note"])
        for p in entry.runtime_data.garden.plants
        for e in p.log
    ]


@pytest.mark.parametrize(
    ("language", "sentence", "expected"),
    [
        ("nl", "Ik heb twee kilo tomaten geoogst", [("Tomaat", "harvest", TODAY, 2, "kg", None)]),
        ("nl", "Ik heb 2,5 kilo tomaten geoogst.", [("Tomaat", "harvest", TODAY, 2.5, "kg", None)]),
        ("nl", "Twee en een halve kilo tomaten geoogst", [("Tomaat", "harvest", TODAY, 2.5, "kg", None)]),
        ("nl", "Ik heb gisteren anderhalve kilo aardappelen gerooid", [("Aardappel", "harvest", "2027-05-14", 1.5, "kg", None)]),
        ("nl", "Gisteren heb ik een pond sperziebonen geplukt", [("Sperzieboon", "harvest", "2027-05-14", 0.5, "kg", None)]),
        ("nl", "Ik heb drie courgettes en 500g sla geoogst",
         [("Courgette", "harvest", TODAY, 3, "pieces", None), ("Sla", "harvest", TODAY, 500, "g", None)]),
        ("nl", "Ik heb een kilo en 200 gram tomaten geoogst", [("Tomaat", "harvest", TODAY, 1.2, "kg", None)]),
        ("nl", "Ik heb een kilo sla en 200 gram tomaten geoogst",
         [("Sla", "harvest", TODAY, 1, "kg", None), ("Tomaat", "harvest", TODAY, 200, "g", None)]),
        ("nl", "Ik heb tomaten geoogst, twee kilo", [("Tomaat", "harvest", TODAY, 2, "kg", None)]),
        ("nl", "Wij hebben vijfentwintig radijsjes geoogst", [("Radijs", "harvest", TODAY, 25, "pieces", None)]),
        ("nl", "Ik heb twee bosjes wortels geoogst", [("Wortel", "harvest", TODAY, 2, "bunches", None)]),
        ("nl", "Ik heb een bakje aardbeien geplukt", [("Aardbei", "harvest", TODAY, None, None, "een bakje")]),
        ("nl", "Ik heb een paar kilo uien geoogst", [("Ui (plantuitjes)", "harvest", TODAY, None, None, "een paar kilo")]),
        ("nl", "Ik heb afgelopen woensdag een krop sla geoogst", [("Sla", "harvest", "2027-05-12", 1, "pieces", None)]),
        ("nl", "Ik heb 3 dagen geleden 12 tomaten geoogst", [("Tomaat", "harvest", "2027-05-12", 12, "pieces", None)]),
        ("nl", "Ik heb op 10 mei twee kilo rode bieten geoogst", [("Rode biet", "harvest", "2027-05-10", 2, "kg", None)]),
        ("nl", "Zet 300 gram aardbeien in het oogstlogboek", [("Aardbei", "harvest", TODAY, 300, "g", None)]),
        ("nl", "Noteer dat ik twee kilo Moneymaker tomaten geoogst heb",
         [("Tomaat 'Moneymaker'", "harvest", TODAY, 2, "kg", None)]),
        ("nl", "Ik heb wortels gezaaid", [("Wortel", "sow_outdoors", TODAY, None, None, None)]),
        ("nl", "Ik heb basilicum binnen gezaaid", [("Basilicum", "sow_indoors", TODAY, None, None, None)]),
        ("nl", "Ik heb tien courgettes geplant", [("Courgette", "plant_out", TODAY, None, None, "10 stuks")]),
        ("nl", "Ik heb aardappels gepoot", [("Aardappel", "set_out", TODAY, None, None, None)]),
        ("nl", "Ik heb de tomaten water gegeven", [("Tomaat", "water", TODAY, None, None, None)]),
        ("nl", "Ik heb water gegeven aan de tomaten", [("Tomaat", "water", TODAY, None, None, None)]),
        ("nl", "Ik heb de pompoenen bemest", [("Pompoen", "fertilize", TODAY, None, None, None)]),
        ("en", "I harvested two kilos of tomatoes", [("Tomaat", "harvest", TODAY, 2, "kg", None)]),
        ("en", "I've picked half a pound of strawberries yesterday", [("Aardbei", "harvest", "2027-05-14", 0.227, "kg", None)]),
        ("en", "Yesterday I harvested two and a half kilos of potatoes", [("Aardappel", "harvest", "2027-05-14", 2.5, "kg", None)]),
        ("en", "I have just harvested twenty five radishes", [("Radijs", "harvest", TODAY, 25, "pieces", None)]),
        ("en", "I harvested a bunch of carrots on May 12th", [("Wortel", "harvest", "2027-05-12", 1, "bunches", None)]),
        ("en", "I sowed lettuce indoors", [("Sla", "sow_indoors", TODAY, None, None, None)]),
        ("en", "I planted garlic the day before yesterday", [("Knoflook", "set_out", "2027-05-13", None, None, None)]),
        ("en", "I watered the tomato plants", [("Tomaat", "water", TODAY, None, None, None)]),
    ],
)
async def test_sentences(say, entry, language: str, sentence: str, expected) -> None:
    """Everyday sentences end up in the diary."""
    answer = await say(sentence, language)
    assert diary(entry) == expected, answer


async def test_answers(say, entry) -> None:
    """The answer repeats what was noted, so a mishearing is noticed."""
    assert await say("Ik heb twee kilo tomaten geoogst") == (
        "Genoteerd: 2 kilo Tomaat geoogst. Tomaat stond nog niet in je moestuin en heb ik toegevoegd."
    )
    assert await say("Ik heb 1,5 kilo tomaten geoogst") == (
        "Genoteerd: 1,5 kilo Tomaat geoogst. Dit jaar heb je nu 3,5 kilo Tomaat."
    )
    assert await say("I harvested 500 grams of tomatoes", "en") == (
        "Noted: 500 grams of Tomaat harvested. That makes 4 kilos of Tomaat this year."
    )


async def test_nothing_wrong_is_noted(say, entry) -> None:
    """Things that are not a garden plant, not done, or unclear leave the diary alone."""
    assert "ken ik niet" in await say("Ik heb twee kilo kaas geoogst")
    assert "noteer ik niets" in await say("Ik heb geen tomaten geoogst")
    assert "meerdere dingen" in await say("Ik heb tomaten geoogst en sla gezaaid")
    assert "niet verstaan" in await say("Ik heb gisteren geoogst")
    assert "geen oogst" in await say("Heb ik tomaten geoogst")
    await say("Ik heb een lamp gekocht")
    assert diary(entry) == []


async def test_partly_known(say, entry) -> None:
    """The known plant is noted and the unknown one is named."""
    answer = await say("Ik heb twee kilo tomaten en drie kilo kaas geoogst")
    assert "Kaas ken ik niet" in answer
    assert diary(entry) == [("Tomaat", "harvest", TODAY, 2, "kg", None)]


async def test_several_varieties(say, entry) -> None:
    """With more than one tomato, the answer says which one was used and how to pick another."""
    await say("Ik heb Roma gezaaid")
    await say("Ik heb Moneymaker gezaaid")
    answer = await say("Ik heb een kilo tomaten geoogst")
    assert "Je hebt meer tomaten staan" in answer
    assert "meer" not in await say("Ik heb een kilo Roma tomaten geoogst")
    assert len(entry.runtime_data.garden.plants) == 2
    await say("Ik heb de tomaten water gegeven")
    assert [e[0] for e in diary(entry) if e[1] == "water"] == ["Tomaat 'Roma'", "Tomaat 'Moneymaker'"]


async def test_undo(hass: HomeAssistant, say, entry) -> None:
    """The last spoken entry can be taken back, including the plant it added."""
    await say("Ik heb twee kilo tomaten geoogst")
    await say("Ik heb drie kilo tomaten en sla geoogst")
    assert await say("Verwijder de laatste oogst") == "Weggehaald: 3 kilo Tomaat en Sla geoogst."
    assert diary(entry) == [("Tomaat", "harvest", TODAY, 2, "kg", None)]
    assert "niets om weg te halen" in await say("Verwijder de laatste oogst")
    assert len(diary(entry)) == 1


async def test_beds(hass: HomeAssistant, say, entry) -> None:
    """A spoken bed picks the right plant, and beds can be watered as a whole."""
    beds = []
    for name in ("Bed 1", "Kruidentuin"):
        beds.append(await hass.services.async_call(DOMAIN, "save_bed", {"name": name}, blocking=True, return_response=True))
    await say("Ik heb sla gezaaid in bed één")
    await say("Ik heb sla gezaaid in de kruidentuin")
    garden = entry.runtime_data.garden
    assert [p.bed_id for p in garden.plants] == [beds[0]["id"], beds[1]["id"]]
    await say("Ik heb twee kroppen sla geoogst uit de kruidentuin")
    assert [len(p.log) for p in garden.plants] == [1, 2]
    assert "staat niet op je plattegrond" in await say("Ik heb een krop sla geoogst uit bed 7")

    assert await say("Ik heb bed 1 water gegeven") == "Genoteerd: Bed 1 water gegeven."
    assert [b.last_watered for b in garden.beds] == [TODAY, None]
    assert "alle bedden" in await say("Ik heb gisteren de moestuin water gegeven")
    assert [b.last_watered for b in garden.beds] == [TODAY, "2027-05-14"]
    await say("Verwijder de laatste notitie uit de moestuin")
    assert [b.last_watered for b in garden.beds] == [TODAY, None]


async def test_last_years_plant_is_left_alone(say, entry, fixed_today) -> None:
    """Sowing again next year starts a new plant; overwintered plants can still be harvested."""
    await say("Ik heb sla gezaaid")
    await say("Ik heb knoflook geplant")
    fixed_today.move_to("2028-05-15 12:00:00+00:00")
    await say("Ik heb sla gezaaid")
    await say("Ik heb tien knoflook geoogst")
    assert [(p.name, len(p.log)) for p in entry.runtime_data.garden.plants] == [("Sla", 1), ("Knoflook", 2), ("Sla", 1)]


async def test_questions(say, entry) -> None:
    """You can ask what is in the diary."""
    await say("Ik heb gisteren twee kilo tomaten geoogst")
    await say("Ik heb 500 gram tomaten geoogst")
    await say("Ik heb 3 courgettes geoogst")
    before = diary(entry)
    assert await say("Hoeveel tomaten heb ik dit jaar geoogst?") == "Dit jaar heb je 2,5 kilo tomaten geoogst."
    assert await say("Hoeveel tomaten heb ik vandaag geoogst?") == "Vandaag heb je 500 gram tomaten geoogst."
    assert await say("Wat heb ik geoogst?") == "Dit jaar heb je 2,5 kilo Tomaat en 3 stuks Courgette geoogst."
    assert await say("Hoeveel sla heb ik geoogst?") == "Dit jaar staat er geen oogst van sla in je logboek."
    assert await say("Hoeveel kaas heb ik geoogst?") == "Dit jaar staat er geen oogst van kaas in je logboek."
    assert await say("Wanneer heb ik tomaten geoogst?") == "Tomaten: voor het laatst geoogst op 15 mei 2027."
    assert "niet dat sla is gezaaid" in await say("Wanneer heb ik sla gezaaid?")
    assert await say("How many tomatoes did I harvest this year?", "en") == "This year you harvested 2.5 kilos of tomatoes."
    assert await say("When did I harvest the courgettes?", "en") == "Courgettes: last harvested on May 15, 2027."
    assert diary(entry) == before


async def test_ai_assistant(hass: HomeAssistant, say, entry) -> None:
    """An AI voice assistant gets a tool, and using it fills the diary."""
    context = llm.LLMContext(
        platform="test", context=Context(), language="nl", assistant="conversation", device_id=None
    )
    api = await llm.async_get_api(hass, "assist", context)
    tool = next(t for t in api.tools if t.name.endswith(INTENT_LOG))
    result = await api.async_call_tool(
        llm.ToolInput(
            tool.name,
            {"action": "harvest", "plant": "tomaten", "amount": 2, "unit": "kg", "date": "2027-05-13", "note": "eerste"},
        )
    )
    assert "2 kilo Tomaat geoogst op 13 mei" in str(result)
    assert diary(entry) == [("Tomaat", "harvest", "2027-05-13", 2, "kg", "eerste")]


async def test_unload(hass: HomeAssistant, say, entry) -> None:
    """After removing Moestuin it no longer listens."""
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert "Genoteerd" not in await say("Ik heb twee kilo tomaten geoogst")
    assert INTENT_LOG not in [handler.intent_type for handler in intent.async_get(hass)]


async def test_works_without_voice(hass: HomeAssistant, entry) -> None:
    """Moestuin also loads when Home Assistant has no voice assistant."""
    assert "conversation" not in hass.config.components
    assert entry.state.name == "LOADED"


async def test_plant_from_the_encyclopedia_while_in_the_garden(hass: HomeAssistant, say, entry) -> None:
    """Encyclopedia plants answer to their short name and aliases once they grow in the garden."""
    for crop in ("tomato_sakura", "hokkaido"):
        await hass.services.async_call(DOMAIN, "add_plant", {"crop": crop}, blocking=True)
    await say("Ik heb 500 gram Sakura geoogst")
    await say("Ik heb twee red kuri geoogst")
    assert diary(entry) == [
        ("Tomaat 'Sakura'", "harvest", TODAY, 500, "g", None),
        ("Hokkaidopompoen", "harvest", TODAY, 2, "pieces", None),
    ]
