# Moestuin voor Home Assistant

🇳🇱 Nederlands · [🇬🇧 English](#english)

Moestuin brengt je groentetuin naar Home Assistant: een zaai- en oogstkalender, het lokale weer, een overzicht van wat er in je tuin staat, meldingen en tips. In natuurlijke kleuren en eenvoudig in gebruik.

![Moestuin met het weer, taken en je planten](docs/overzicht.png)

![Encyclopedie met bijna 3.500 planten en rassen](docs/encyclopedie.png)

![Startwizard: een paar vragen en je moestuin staat klaar](docs/startwizard.png)

## Wat zit erin

- **Startwizard**: beantwoord een paar vragen (tuin, bakken of balkon, grootte, grondsoort, zon, ervaring en wat je graag eet) en je moestuin staat klaar, met passende gewassen verdeeld over je bedden en goede buren bij elkaar. Verschijnt vanzelf zolang je moestuin leeg is.
- **Zaai- en oogstkalender** als Home Assistant-agenda, met per maand wat je binnen of buiten zaait, uitplant en oogst.
- **Past bij jouw plek**: de kalender past zich aan het klimaat en de hoogte van je tuin aan, in heel Europa, de Verenigde Staten en Canada. Je kunt de streek ook zelf kiezen, en bij elke plant de kalender in andere streken bekijken. Alle [schema's per streek](docs/planting-schedules/nl.md) staan ook als tabel klaar.
- **Deze maand**: vier sensoren met wat er nu gezaaid, geplant en geoogst kan worden.
- **Weer vandaag en de komende 5 dagen** van je eigen weerbron, met signalen voor **nachtvorst** en **droogte**.
- **Encyclopedie**: zoek in bijna 3.500 planten en rassen (groenten, fruit en noten, kruiden, eetbare bloemen, tomaten, aardappelen, granen en groenbemesters) met kalender, verzorging, smaak en gerechten, en zet ze met één tik in je moestuin.
- **Kiemgroenten**: 33 soorten voor op een kweekschaal binnen, het hele jaar door, van tuinkers en radijs tot daikon, rode shiso en maisscheuten. Per soort lees je hoe je weekt, zaait en oogst. Zaai je een schaal, dan houdt Moestuin bij wanneer hij in het licht mag en wanneer je kunt oogsten, met een melding op de dag zelf.
- **Mijn moestuin**: een lijst waarin je een plant typt of kiest. Staat hij in de ingebouwde lijst van 110 gewassen (alle soorten uit gangbare zaad- en pootgoedassortimenten plus gangbare keukenkruiden, met Vlaamse en Nederlandse namen), dan worden zon, water, grond, voeding en kalender meteen ingevuld. Zo niet, dan vult de AI die je in Home Assistant hebt ingesteld het aan. Je kunt eigen foto's toevoegen. Afvinken betekent geoogst.
- **Weekoverzicht op zaterdagochtend**: één melding op je telefoon met wat je dat weekend kunt zaaien, planten, bemesten en oogsten, afgestemd op het weer en op jouw planten en zaden. Alleen echte nachtvorst en droogte bij warm weer komen ook op andere dagen. Liever losse meldingen, met een maandoverzicht op de 1e? Dan zet je het weekoverzicht uit.
- **Plantagenda**: leg met één tik vast wanneer je iets binnen of buiten hebt gezaaid, uitgeplant, gepoot, bemest of geoogst. Een jaaroverzicht laat in één oogopslag zien wat je wanneer hebt gedaan. Alles staat ook in een eigen Home Assistant-agenda.
- **Activiteitenkalender**: alles wat er de komende twaalf maanden in jouw moestuin te doen is, van zaaien, poten, stekken en uitdunnen tot water, bemesten, snoeien en oogsten. Voor jouw planten, je jaarplan en het klimaat bij jou, en met één tik af te vinken. Staat ook in een eigen Home Assistant-agenda.
- **Bemestingsagenda**: per plant wanneer je weer moet bemesten (zware eters elke 2 weken, middelmatige elke 4, lichte elke 8, van april tot en met september), ook in het weekoverzicht.
- **Goede en slechte buren**: bij het kiezen van een plant zie je welke gewassen er graag naast groeien en welke niet, en een waarschuwing als een slechte buur al in je moestuin staat.
- **Tuinplattegrond**: teken je bedden op maat, sleep ze op hun plek en zie per bed wat er staat.
- **Kas, koude bak en potten**: kies per bed waar het staat. De zaai- en oogstkalender, het water geven en de vorstmeldingen passen zich daarop aan.
- **Wisselteelt**: een waarschuwing als een gewas uit dezelfde familie de afgelopen 3 jaar al in hetzelfde bed stond.
- **Automatisch jaarplan**: kies wat je wilt eten en voor hoeveel personen, en Moestuin verdeelt de juiste aantallen over je bedden en het seizoen, met een boodschappenlijst erbij.
- **Plantvoorstellen** die passen bij wat er al in je moestuin groeit.
- **Opvolging en tussenteelt**: per bed zie je wat er nu na de vorige teelt kan, en welke snelle gewassen ertussen passen.
- **Oogstlogboek**: leg vast hoeveel je oogst (kilo, gram, stuks of bossen) en zie je oogst van het jaar per gewas.
- **Praten tegen je moestuin**: zeg tegen de spraakassistent van Home Assistant "Ik heb twee kilo tomaten geoogst" en het staat in je logboek. Zie [Praten tegen je moestuin](#praten-tegen-je-moestuin).
- **Foto's en notities** bij elke regel in de plantagenda. Je eigen foto wordt de foto van de plant. Foto's komen in *Media > Mijn media > moestuin*.
- **Zadenvoorraad**: welke zaden je hebt, tot wanneer ze goed kiemen (berekend per plantenfamilie) en welke je nu kunt zaaien, met een kooplink als ze op of over datum zijn. Het weekoverzicht noemt de zaden uit je voorraad die je nu kunt zaaien.
- **Water geven per bed**: houdt de regen bij en ziet wanneer een bed droog staat (na 2 tot 5 droge dagen, afhankelijk van de warmte). Koppel een bodemvochtsensor of een slimme kraan per bed: dan meet hij echt en zet je de kraan met één knop een aantal minuten open.
- **Plagen en ziektes**: maak een foto van een ziek blad of een aangevreten vrucht en de AI van Home Assistant vertelt wat het is, met natuurlijke oplossingen. Daarnaast zie je per maand op welke plagen en ziektes je bij jouw planten moet letten (18 bekende, zoals bladluis, slakken, meeldauw en wortelvlieg).
- **Na het seizoen**: geef elke plant sterren en kies *weer doen*, *misschien* of *niet meer*, met een notitie. Volgend jaar zie je je oordeel terug bij het kiezen van een plant en in het maandoverzicht. Begin oktober en begin november herinnert een melding je eraan.
- **Weer bij taken**: op het tabblad Vandaag staat de beste dag van de komende dagen om te zaaien en planten, te bemesten en water te geven (bijvoorbeeld een droge dag vlak voor een buitje).
- Acties `moestuin.add_plant`, `moestuin.log_action`, `moestuin.remove_log_entry`, `moestuin.save_bed`, `moestuin.delete_bed`, `moestuin.set_plan`, `moestuin.move_plant`, `moestuin.save_seed`, `moestuin.delete_seed`, `moestuin.water_bed`, `moestuin.identify_problem`, `moestuin.review_plant`, `moestuin.start_microgreens`, `moestuin.harvest_microgreens`, `moestuin.delete_microgreens` en `moestuin.setup_garden` voor automatiseringen.
- **Tip van de dag**, met tips die passen bij de maand.
- **Dashboardkaart** in natuurlijke kleuren met twaalf tabbladen: Vandaag, Activiteiten, Deze maand, Mijn moestuin, Kiemgroenten, Encyclopedie, Plantagenda, Plattegrond, Jaarplan, Zaden, Gezondheid en Kalender. Werkt in licht en donker thema.

## Dashboardkaart toevoegen

De kaart wordt automatisch meegeladen. Open je dashboard, kies **Kaart toevoegen** en zoek op **Moestuin**. In YAML:

```yaml
type: custom:moestuin-card
# optioneel:
# tabs: [today, activities, month, garden, microgreens, guide, agenda, plan, yearplan, seeds, calendar]
# default_tab: garden
# title: Onze moestuin
```

## Praten tegen je moestuin

Dit werkt met Assist, de spraakassistent van Home Assistant, zonder iets in te stellen. Je kunt de zinnen inspreken of typen, in het Nederlands of Engels:

- **Oogsten:** "Ik heb twee kilo tomaten en drie courgettes geoogst"
- **Zaaien en planten:** "Ik heb gisteren sla gezaaid in bed 1", "Ik heb aardappels gepoot"
- **Verzorgen:** "Ik heb de pompoenen bemest", "Ik heb bed 1 water gegeven" (dit noteert het water, de kraan gaat niet open)
- **Navragen:** "Hoeveel tomaten heb ik dit jaar geoogst?", "Wanneer heb ik sla gezaaid?"
- **Herstellen:** "Verwijder de laatste oogst"

Gebruik je een AI als spraakassistent, dan kan die ook vrijere zinnen in je plantagenda zetten.

## Installatie

Je hebt Home Assistant 2026.11 of nieuwer nodig, met een gekoppeld GitHub-account in de Marketplace.

1. Klik op deze knop:

   [![Open Moestuin in de Marketplace van je Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=dominiquedecaluwe2328&repository=moestuin-ha&category=integration)

   Of ga naar **Instellingen → Marketplace**, kies rechtsboven *Toevoegen via link* en plak `https://github.com/dominiquedecaluwe2328/moestuin-ha`.
2. Kies **Moestuin** in de lijst, installeer en herstart Home Assistant. Ga daarna naar **Instellingen → Apparaten & diensten → Integratie toevoegen → Moestuin**.
3. Kies je taal (Nederlands, Engels, Frans of Duits) en controleer de locatie van je moestuin.

## Links naar zadenwinkels

Moestuin kan bij gewassen een link "Zaden kopen" tonen. Via sommige van die links kan de maker van Moestuin een kleine vergoeding krijgen, zonder extra kosten voor jou. Moestuin stuurt geen gegevens over jou of je tuin naar een winkel. Je zet de links uit via **Instellingen → Apparaten & diensten → Moestuin → Configureren**.

Met de optie **"Nieuwe planten delen voor de gewassenlijst"** (standaard uit) stuurt Moestuin de naam en de door AI ingevulde teeltgegevens van planten die niet in de lijst staan naar de makers, zodat ze in een volgende versie in de lijst komen. Er wordt niets over jou, je huis of je tuin verstuurd. Zie [docs/plant-inbox.md](docs/plant-inbox.md).

## Privacy

Moestuin werkt lokaal in Home Assistant. Alleen bij het toevoegen van een plant wordt Wikipedia gevraagd om een foto, en, als je dat hebt ingesteld, je eigen AI-dienst om gegevens aan te vullen.

## Licentie

MIT, zie [LICENSE](LICENSE).

---

## English

Moestuin brings your vegetable garden into Home Assistant: a sowing and harvest calendar, local weather, an overview of what grows in your garden, notifications and tips. Natural colours, easy to use.

![Moestuin with the weather, tasks and your plants](docs/my-garden.png)

![Plant guide with almost 3,500 plants and varieties](docs/plant-guide.png)

![Setup wizard: a few questions and your garden is ready](docs/setup-wizard.png)

Includes a sowing and harvest calendar that fits the climate and height of your garden anywhere in Europe, the United States and Canada (or choose the region yourself; see the [planting schedules per region](docs/planting-schedules/en.md)), "this month" sensors, local weather with frost and drought warnings, a plant guide with almost 3,500 plants and varieties, microgreens to grow indoors all year round (33 kinds, with a schedule per tray), a "My garden" list filled in from a built-in list of 110 crops or by your Home Assistant AI, your own plant photos, one push notification on Saturday morning with what to do that weekend, a tip of the day and a dashboard card in natural colours (add it with *Add card → Moestuin*, or `type: custom:moestuin-card`).

### Installation

You need Home Assistant 2026.11 or newer, with a GitHub account connected in the Marketplace.

1. Select this button:

   [![Open Moestuin in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=dominiquedecaluwe2328&repository=moestuin-ha&category=integration)

   Or go to **Settings → Marketplace**, select *Add from link* and paste `https://github.com/dominiquedecaluwe2328/moestuin-ha`.
2. Select **Moestuin** in the list, install it and restart Home Assistant. Then go to **Settings → Devices & services → Add integration → Moestuin**.
3. Choose your language (Dutch, English, French or German) and check your garden location.

### Talk to your garden

Works with Assist, Home Assistant's voice assistant, without any setup. Say or type "I harvested two kilos of tomatoes", "I sowed lettuce in bed 1 yesterday", "I fertilized the pumpkins", "How many tomatoes did I harvest this year?" or "Delete the last harvest". An AI voice assistant can also note freer sentences in your planting diary.

### Seed shop links and privacy

Moestuin can show a "Buy seeds" link next to crops. The maker of Moestuin may receive a small commission through some of these links, at no extra cost to you, and no data about you or your garden is sent to a shop. You can turn the links off in the integration options. Moestuin runs locally; only when you add a plant does it ask Wikipedia for a photo and, if you set one up, your own AI service for details.

### License

MIT, see [LICENSE](LICENSE).
