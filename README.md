# Harvestino voor Home Assistant

🇳🇱 Nederlands · [🇬🇧 English](#english)

Harvestino brengt je groentetuin naar Home Assistant: een zaai- en oogstkalender, het lokale weer, een overzicht van wat er in je tuin staat, meldingen en tips. In natuurlijke kleuren en eenvoudig in gebruik.

🌐 **Geen Home Assistant, of je moestuin ook onderweg op je telefoon? Harvestino is er ook als [website](https://harvestino.app/github).**

☕ **Vind je Harvestino fijn? [Steun de maker op Ko-fi](https://ko-fi.com/harvestinoapp) of [Buy Me a Coffee](https://buymeacoffee.com/harvestino.app).**

*Harvestino heette eerst Moestuin. Alleen de naam is veranderd: je tuin, je dashboard en je automatiseringen werken gewoon door.*

![Harvestino met het weer, taken en je planten](docs/overzicht.png)

![Encyclopedie met ruim 3.700 planten en rassen](docs/encyclopedie.png)

![Startwizard: een paar vragen en je moestuin staat klaar](docs/startwizard.png)

## Wat zit erin

- **Startwizard**: beantwoord een paar vragen (tuin, bakken of balkon, grootte, grondsoort, zon, ervaring en wat je graag eet) en je moestuin staat klaar, met passende gewassen verdeeld over je bedden en goede buren bij elkaar. Verschijnt vanzelf zolang je moestuin leeg is.
- **Voorbeeldtuinen**: twaalf kant-en-klare moestuinen (volle grond, bakken, balkon en kas) met elke plant op zijn plek. Neem er een over met één knop; je eigen bedden blijven staan.
- **Zaai- en plantadvies**: kies wat je wilt zaaien en zie waar het in jouw bedden het beste past, met goede en slechte buren, zon, grond en wisselteelt. Je ziet ook wat er na elke oogst nog in kan, en een uitgeschreven beschrijving per gewas om af te drukken.
- **Zaai- en oogstkalender** als Home Assistant-agenda, met per maand wat je binnen of buiten zaait, uitplant en oogst.
- **Past bij jouw plek**: de kalender past zich aan het klimaat en de hoogte van je tuin aan, in heel Europa, de Verenigde Staten, Canada, Australië, Zuid-Afrika en Jordanië. In warme streken zaai je sla, spinazie en andere koele gewassen niet in de heetste maanden. Je kunt de streek ook zelf kiezen, en bij elke plant de kalender in andere streken bekijken. Alle [schema's per streek](docs/planting-schedules/nl.md) staan ook als tabel klaar.
- **Voorzaaien**: zie wat je deze maand binnen kunt zaaien en wat nog even moet wachten, met een voorzaaikalender voor jouw streek. Maak je voorzaaibak na, teken erin wat je zaait, vul in wat er is opgekomen en zet de planten daarna in een bed.
- **Deze maand**: vier sensoren met wat er nu gezaaid, geplant en geoogst kan worden.
- **Weer vandaag en de komende 5 dagen** van je eigen weerbron, met een **barometer** en signalen voor **nachtvorst** en **droogte**.
- **Weerhistorie**: temperatuur en neerslag van de afgelopen tien jaar op de plek van je moestuin, per dag, maand en jaar, vergeleken met het gemiddelde. Met de laatste nachtvorst in het voorjaar en de eerste in het najaar.
- **Grondsoort**: leg vast of je tuin op zand, leem, klei of veen ligt, of kies zelf gemengde grond, en per bed als de grond daar anders is. Harvestino past het water geven en bemesten daarop aan, stelt geen gewassen voor die er niet passen, en laat per plant zien op welke grond hij groeit. Bij elk gewas staat ook welke zuurgraad (pH) past en wat je kunt doen als je grond te zuur is of niet zuur genoeg.
- **Encyclopedie**: zoek in ruim 3.700 planten en rassen (groenten, fruit en noten, kruiden, eetbare bloemen, tomaten, aardappelen, hete pepers, granen en groenbemesters) met kalender, verzorging, smaak en gerechten, en zet ze met één tik in je moestuin.
- **Notitieboek**: losse notities over je hele tuin, een bed of een plant, met titel, datum en foto. Je kunt ze zoeken, filteren en bovenaan vastzetten.
- **Ondersteunende planten**: bloemen die je niet voor het eten zet maar voor hun werk, zoals afrikaantjes, moerasbloem en smeerwortel, en gewassen die elkaar helpen, zoals knoflook. Kijk per plaag of doel wat helpt in jouw tuin, of per plant wat hij doet en waar je hem zet. Bij elk advies staat of het onderzocht is of tuinierservaring.
- **Kiemgroenten**: 33 soorten voor op een kweekschaal binnen, het hele jaar door, van tuinkers en radijs tot daikon, rode shiso en maisscheuten. Per soort lees je hoe je weekt, zaait en oogst. Zaai je een schaal, dan houdt Harvestino bij wanneer hij in het licht mag en wanneer je kunt oogsten, met een melding op de dag zelf.
- **Mijn moestuin**: een lijst waarin je een plant typt of kiest. Staat hij in de ingebouwde lijst van 112 gewassen (alle soorten uit gangbare zaad- en pootgoedassortimenten plus gangbare keukenkruiden, met Vlaamse en Nederlandse namen), dan worden zon, water, grond, voeding en kalender meteen ingevuld. Zo niet, dan vult de AI die je in Home Assistant hebt ingesteld het aan. Je kunt eigen foto's toevoegen. Afvinken betekent geoogst.
- **Weekoverzicht op zaterdagochtend**: één melding op je telefoon met wat je dat weekend kunt zaaien, planten, bemesten en oogsten, afgestemd op het weer en op jouw planten en zaden. Alleen echte nachtvorst en droogte bij warm weer komen ook op andere dagen. Liever losse meldingen, met een maandoverzicht op de 1e? Dan zet je het weekoverzicht uit.
- **Plantagenda**: leg met één tik vast wanneer je iets binnen of buiten hebt gezaaid, uitgeplant, gepoot, bemest of geoogst. Een jaaroverzicht laat in één oogopslag zien wat je wanneer hebt gedaan. Alles staat ook in een eigen Home Assistant-agenda.
- **Activiteitenkalender**: alles wat er de komende twaalf maanden in jouw moestuin te doen is, van zaaien, poten, stekken en uitdunnen tot water, bemesten, snoeien en oogsten. Voor jouw planten, je jaarplan en het klimaat bij jou, en met één tik af te vinken. Staat ook in een eigen Home Assistant-agenda.
- **Eigen taken en uitstellen**: zet zelf taken in Harvestino, één keer of herhalend, voor je hele tuin, een bed of een plant. Komt een taak of klus niet uit, dan stel je hem uit. Je krijgt een herinnering op de dag zelf, als melding of per e-mail. De taken staan ook in een eigen takenlijst van Home Assistant.
- **Snoeien met plaatjes**: tien manieren van snoeien, van appel en bessen tot lavendel en tomaten, met tekeningen die laten zien waar je knipt en hoe de plant er daarna uitziet. Je vindt ze bij de plant in de encyclopedie en bij de klus in de activiteitenkalender. Je kunt er je eigen plaatjes bij zetten; die staan ook in je notitieboek.
- **Hoe staat je moestuin erbij?** Harvestino vraagt op het juiste moment of iets al opkomt, of het is aangeslagen en hoe het groeit. Je tikt het antwoord aan, voegt eventueel een foto toe en krijgt advies als het tegenvalt. Na veel regen, storm, hagel, grote hitte of nachtvorst vraagt een melding de volgende ochtend of er schade is. De gewone vragen staan in het weekoverzicht.
- **Bemestingsagenda**: per plant wanneer je weer moet bemesten (zware eters elke 2 weken, middelmatige elke 4, lichte elke 8, van april tot en met september), ook in het weekoverzicht.
- **Goede en slechte buren**: bij het kiezen van een plant, ook in de tuinplanner, zie je welke gewassen er graag naast groeien en welke niet, en een waarschuwing als een slechte buur al in je moestuin staat.
- **Tuinplanner**: een eigen onderdeel, ook op volledig scherm. Teken je bedden op maat, versleep ze direct in de tekening en zie per bed wat er staat. Een bed kan ook rond, een driehoek, een L of een U zijn of een vorm die je zelf tekent, met uitsparingen voor een pad of een boom. Met Ongedaan maken ga je tot tien stappen terug. Voor een bed, plant, notitie of taak echt verdwijnt, vraagt Harvestino of je het zeker weet. Kies ook wat er tussen je bakken ligt, zoals gras, aarde of tegels, en teken zelf paden en vlakken in.
- **Seizoenstips bij het plaatsen**: zet je een plant neer, dan zie je of het bij jou het goede moment is. In Zuid-Europa kan een ui eerder de grond in dan in het noorden, en de tip houdt daar rekening mee. Je bepaalt zelf wat je ermee doet.
- **Verhoogd bed, kas, koude bak en potten**: kies per bed waar het staat. De zaai- en oogstkalender, het water geven en de vorstmeldingen passen zich daarop aan.
- **Wisselteelt**: een waarschuwing als een gewas uit dezelfde familie de afgelopen 3 jaar al in hetzelfde bed stond.
- **Automatisch jaarplan**: kies wat je wilt eten en voor hoeveel personen, en Harvestino verdeelt de juiste aantallen over je bedden en het seizoen, met een boodschappenlijst erbij.
- **Plantvoorstellen** die passen bij wat er al in je moestuin groeit.
- **Opvolging en tussenteelt**: per bed zie je wat er nu na de vorige teelt kan, en welke snelle gewassen ertussen passen.
- **Eén ras in meerdere bedden**: voeg een ras één keer toe met het aantal planten per bed, noteer de oogst per ras en zet losse planten waar je wilt, ook tussen andere planten.
- **Oogstlogboek**: leg vast hoeveel je oogst (kilo en gram of pond en ounce, stuks of bossen). Het jaaroverzicht toont per jaar het totaal per soort met de rassen eronder, met alle hete pepers samen. Vul in hoeveel planten er stonden en vergelijk de opbrengst per plant tussen rassen, bedden en jaren.
- **Oogstlijst**: vul in één lijst in wat je die dag van al je planten hebt geoogst en bewaar alles in één keer.
- **Eigen rassen**: kent Harvestino een naam niet, dan kies je bij welk gewas hij hoort. De plant krijgt de zaaitijden en verzorging van dat gewas en telt mee bij de oogst ervan.
- **Praten tegen je moestuin**: zeg tegen de spraakassistent van Home Assistant "Ik heb twee kilo tomaten geoogst" en het staat in je logboek. Zie [Praten tegen je moestuin](#praten-tegen-je-moestuin).
- **Foto's en notities** bij elke regel in de plantagenda. Je eigen foto wordt de foto van de plant. Foto's komen in *Media > Mijn media > moestuin*.
- **Zadenvoorraad**: welke zaden je hebt, tot wanneer ze goed kiemen (berekend per plantenfamilie) en welke je nu kunt zaaien. Noteer ook de bewaarplaats en de kiemkracht, of test het zaad zelf: je leest dan of je dichter moet zaaien. Het weekoverzicht noemt de zaden uit je voorraad die je nu kunt zaaien.
- **Water geven per bed**: houdt de regen bij en ziet wanneer een bed droog staat (na 2 tot 5 droge dagen, afhankelijk van de warmte). Koppel een bodemvochtsensor of een slimme kraan per bed: dan meet hij echt en zet je de kraan met één knop een aantal minuten open.
- **Plagen en ziektes**: maak een foto van een ziek blad of een aangevreten vrucht en de AI van Home Assistant vertelt wat het is, met natuurlijke oplossingen. Daarnaast zie je per maand op welke plagen en ziektes je bij jouw planten moet letten (28 bekende, zoals bladluis, slakken, meeldauw en wortelvlieg), hoe je ze voorkomt (bijvoorbeeld met een koolkraag) en welke planten helpen, zoals afrikaantjes bij tomaten.
- **Na het seizoen**: geef elke plant sterren en kies *weer doen*, *misschien* of *niet meer*, met een notitie. Volgend jaar zie je je oordeel terug bij het kiezen van een plant en in het maandoverzicht. Begin oktober en begin november herinnert een melding je eraan.
- **Weer bij taken**: op het tabblad Vandaag staat de beste dag van de komende dagen om te zaaien en planten, te bemesten en water te geven (bijvoorbeeld een droge dag vlak voor een buitje).
- **Acties** voor automatiseringen: `moestuin.add_plant`, `moestuin.log_action`, `moestuin.remove_log_entry`, `moestuin.save_bed`, `moestuin.water_bed`, `moestuin.delete_bed`, `moestuin.save_seed`, `moestuin.identify_problem`, `moestuin.review_plant`, `moestuin.set_plant_count`, `moestuin.set_plant_crop`, `moestuin.delete_seed`, `moestuin.set_soil`, `moestuin.set_surface`, `moestuin.set_plan`, `moestuin.move_plant`, `moestuin.arrange_bed`, `moestuin.place_crops`, `moestuin.make_year_plan`, `moestuin.delete_year_plan`, `moestuin.move_plan_block`, `moestuin.complete_plan_task`, `moestuin.setup_garden`, `moestuin.use_example_garden`, `moestuin.start_microgreens`, `moestuin.harvest_microgreens`, `moestuin.delete_microgreens`, `moestuin.answer_checkup`, `moestuin.save_note`, `moestuin.delete_note`, `moestuin.save_task`, `moestuin.complete_task`, `moestuin.postpone_task`, `moestuin.delete_task`, `moestuin.postpone_job`, `moestuin.save_sow_tray`, `moestuin.delete_sow_tray`, `moestuin.sow_in_tray`, `moestuin.check_seedlings` en `moestuin.plant_from_tray`.
- **Tip van de dag**, met tips die passen bij de maand.
- **Rondleidingen**: elk scherm heeft een korte rondleiding die in een paar stappen laat zien wat waar zit.
- **Veelgestelde vragen**: antwoorden op wat tuiniers vaak vragen, ook op GitHub, met een zoekveld. Je opent ze met de knop naast het tandwiel. Onder de vragen kun je de makers een bericht sturen.
- **Reservekopie met foto's**: download bij je voorkeuren je hele moestuin in één bestand en lees het later weer in. Je ziet eerst wat erin zit en kunt het terugzetten ongedaan maken.
- **Kijken of aanpassen**: kies per persoon in huis wie de moestuin mag aanpassen en wie alleen meekijkt.
- **Dashboardkaart** in natuurlijke kleuren met negentien tabbladen: Vandaag, Activiteiten, Voorzaaien, Deze maand, Mijn moestuin, Voorbeeldtuinen, Ondersteunende planten, Kiemgroenten, Encyclopedie, Weerhistorie, Plantagenda, Notitieboek, Tuinplanner, Jaarplan, Zaden, Gezondheid, Kalender, Veelgestelde vragen en Voorkeuren. Werkt in licht en donker thema.

## Dashboardkaart toevoegen

De kaart wordt automatisch meegeladen. Open je dashboard, kies **Kaart toevoegen**, tik op **Per kaart** en zoek op **Harvestino**. In YAML:

```yaml
type: custom:moestuin-card
# optioneel:
# tabs: [today, activities, raising, month, garden, examples, support, microgreens, guide, weather, agenda, notebook, plan, yearplan, seeds, health, calendar, faq, preferences]
# default_tab: garden
# title: Onze moestuin
```

## Praten tegen je moestuin

Dit werkt met Assist, de spraakassistent van Home Assistant, zonder iets in te stellen. Je kunt de zinnen inspreken of typen, in het Nederlands, Engels, Duits of Frans:

- **Oogsten:** "Ik heb twee kilo tomaten en drie courgettes geoogst"
- **Zaaien en planten:** "Ik heb gisteren sla gezaaid in bed 1", "Ik heb aardappels gepoot"
- **Verzorgen:** "Ik heb de pompoenen bemest", "Ik heb bed 1 water gegeven" (dit noteert het water, de kraan gaat niet open)
- **Navragen:** "Hoeveel tomaten heb ik dit jaar geoogst?", "Wanneer heb ik sla gezaaid?"
- **Herstellen:** "Verwijder de laatste oogst"

Gebruik je een AI als spraakassistent, dan kan die ook vrijere zinnen in je plantagenda zetten.

## Installatie

Voor de Marketplace heb je Home Assistant 2026.11 of nieuwer nodig, met een gekoppeld GitHub-account. Harvestino zelf werkt vanaf Home Assistant 2025.8; op een oudere versie zonder Marketplace installeer je het met HACS.

1. Klik op deze knop:

   [![Open Harvestino in de Marketplace van je Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=dominiquedecaluwe2328&repository=moestuin-ha&category=integration)

   Of ga naar **Instellingen → Marketplace**, kies rechtsboven *Toevoegen via link* en plak `https://github.com/dominiquedecaluwe2328/moestuin-ha`.
2. Kies **Harvestino** in de lijst, installeer en herstart Home Assistant. Ga daarna naar **Instellingen → Apparaten & diensten → Integratie toevoegen → Harvestino**.
3. Kies je taal (Nederlands, Engels, Frans, Duits, Italiaans, Pools, Portugees, Spaans of Galicisch) en controleer de locatie van je moestuin. Later wijzig je dit bij je voorkeuren: het tandwiel rechtsboven in Harvestino. Daar kies je ook Celsius of Fahrenheit, millimeters of inches, kilo's of ponden en welke meldingen je krijgt.

## Nieuwe planten delen

Met de optie **"Nieuwe planten delen voor de gewassenlijst"** (standaard uit) stuurt Harvestino de naam en de door AI ingevulde teeltgegevens van planten die niet in de lijst staan naar de makers, zodat ze in een volgende versie in de lijst komen. Er wordt niets over jou, je huis of je tuin verstuurd.

## Privacy

Harvestino werkt lokaal in Home Assistant. Alleen bij het toevoegen van een plant wordt Wikipedia gevraagd om een foto, en, als je dat hebt ingesteld, je eigen AI-dienst om gegevens aan te vullen. Open je de weerhistorie, dan vraagt Harvestino het weer op bij [NASA POWER](https://power.larc.nasa.gov/) met de locatie van je moestuin, afgerond op ongeveer een kilometer. Zoek je bij je voorkeuren een plaats op, dan gaat alleen die plaatsnaam naar [Open-Meteo](https://open-meteo.com/). Open je de veelgestelde vragen, dan kijkt Harvestino op harvestino.app of het contactformulier open is. Pas als je zelf een bericht verstuurt, gaan je bericht, je e-mailadres (als je dat invult), je taal en het versienummer naar de makers. Weergegevens: NASA POWER (CC BY 4.0). Plaatsen: Open-Meteo en GeoNames (CC BY 4.0).

## Bronnen

De extra tips bij acht gewassen zijn in eigen woorden geschreven, op basis van artikelen in [Libelle Lekker](https://www.libelle-lekker.be/artikelen/212659/de-moestuintips-van-wim-lybaert) en [Stadstuinieren](https://stadstuinieren.nl/artikel/de-moestuin-volgens-wim-lybaert/).

## Over deze repository

Hier staat de uitgebrachte app, klaar om te installeren. De ontwikkeling gebeurt op een andere plek. Werkt er iets niet, of heb je een vraag of wens? Klik in Harvestino onderaan op **Probleem melden**, of gebruik het [contactformulier](https://harvestino.app/contact). Ken je GitHub, dan zijn [Issues](https://github.com/dominiquedecaluwe2328/moestuin-ha/issues) ook welkom.

## Licentie

Copyright (C) 2026 dominiquedecaluwe2328

Harvestino valt onder de **GNU Affero General Public License v3.0** (AGPL-3.0-only), zie [LICENSE](LICENSE). Je mag de code gebruiken, aanpassen en delen. Verspreid je een aangepaste versie, of laat je anderen die via een netwerk gebruiken (bijvoorbeeld als website), dan moet je de volledige broncode daarvan onder dezelfde licentie beschikbaar stellen en de copyrightvermelding laten staan.

Versies tot en met commit [`c57ee3b`](https://github.com/dominiquedecaluwe2328/moestuin-ha/tree/c57ee3b) (27 december 2026) zijn onder de MIT-licentie uitgebracht en blijven daaronder beschikbaar.

---

## English

Harvestino brings your vegetable garden into Home Assistant: a sowing and harvest calendar, local weather, an overview of what grows in your garden, notifications and tips. Natural colours, easy to use.

🌐 **No Home Assistant? Harvestino is also available as a [website](https://harvestino.app/github), on your phone and on your computer.**

☕ **Do you enjoy Harvestino? [Support the maker on Ko-fi](https://ko-fi.com/harvestinoapp) or [Buy Me a Coffee](https://buymeacoffee.com/harvestino.app).**

*Harvestino used to be called Moestuin. Only the name has changed: your garden, dashboard and automations keep working.*

![Harvestino with the weather, tasks and your plants](docs/my-garden.png)

![Plant guide with more than 3,700 plants and varieties](docs/plant-guide.png)

![Setup wizard: a few questions and your garden is ready](docs/setup-wizard.png)

Includes a sowing and harvest calendar that fits the climate and height of your garden anywhere in Europe, the United States, Canada, Australia, South Africa and Jordan, with the seasons the right way round in the southern hemisphere (or choose the region yourself; see the [planting schedules per region](docs/planting-schedules/en.md)), a part for sowing indoors with trays you draw yourself, the soil acidity (pH) each crop likes, "this month" sensors, local weather with frost and drought warnings, a plant guide with more than 3,700 plants and varieties, supporting plants that keep pests away or bring bees (and whether that was tested in trials), microgreens to grow indoors all year round (33 kinds, with a schedule per tray), a "My garden" list filled in from a built-in list of 112 crops or by your Home Assistant AI, your own plant photos, short questions about how your plants are doing (after sowing and planting, and the morning after hail, storm or heavy rain) with advice when things go wrong, one push notification on Saturday morning with what to do that weekend, a tip of the day and a dashboard card in natural colours (add it with *Add card → By card → Harvestino*, or `type: custom:moestuin-card`). The harvest log adds up every year per kind with its varieties below it, with all hot peppers together, in kilos or pounds; a harvest list records everything you picked that day in one go, and a variety that Harvestino does not know can be put with the crop it belongs to.

Draw beds in any shape, drag them into place and add paths and areas between them. Undo takes you up to ten steps back. Harvestino always asks before it deletes a bed, plant, note or task. Get sowing advice per bed, keep a notebook, and add your own tasks with a reminder on the day, as a notification or by email.

Keep your garden safe with a backup: in your preferences you download everything, photos included, in one file, and you can read it back in later. You also choose for each person in your home who may change the garden and who only looks along. The button next to the gear opens the frequently asked questions, with a search field. Below them you can send the makers a message.

### Installation

For the Marketplace you need Home Assistant 2026.11 or newer, with a GitHub account connected. Harvestino itself works from Home Assistant 2025.8; on an older version without the Marketplace, install it with HACS.

1. Select this button:

   [![Open Harvestino in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=dominiquedecaluwe2328&repository=moestuin-ha&category=integration)

   Or go to **Settings → Marketplace**, select *Add from link* and paste `https://github.com/dominiquedecaluwe2328/moestuin-ha`.
2. Select **Harvestino** in the list, install it and restart Home Assistant. Then go to **Settings → Devices & services → Add integration → Harvestino**.
3. Choose your language (Dutch, English, French, German, Italian, Polish, Portuguese, Spanish or Galician) and check your garden location. You can change this later in your preferences: the gear at the top right of Harvestino. There you also choose Celsius or Fahrenheit, millimetres or inches, kilos or pounds, and which notifications you get.

### Talk to your garden

Works with Assist, Home Assistant's voice assistant, without any setup. Say or type "I harvested two kilos of tomatoes", "I sowed lettuce in bed 1 yesterday", "I fertilized the pumpkins", "How many tomatoes did I harvest this year?" or "Delete the last harvest". German and French work too: "Ich habe zwei Kilo Tomaten geerntet", "J'ai récolté deux kilos de tomates". An AI voice assistant can also note freer sentences in your planting diary.

### Privacy

Harvestino runs locally; only when you add a plant does it ask Wikipedia for a photo and, if you set one up, your own AI service for details. When you open the weather history (temperature and rain of the past ten years), Harvestino asks [NASA POWER](https://power.larc.nasa.gov/) for the weather, with the location of your garden rounded to about a kilometre. When you look up a town in your preferences, only the name you type goes to [Open-Meteo](https://open-meteo.com/). When you open the frequently asked questions, Harvestino checks on harvestino.app whether the contact form is open. Only when you send a message yourself do your message, your email address (if you fill it in), your language and the version number go to the makers. With the option "Share new plants for the crop list" (off by default), the name and the growing details of plants that are not in the list go to the makers, and nothing about you or your garden. Weather data by NASA POWER (CC BY 4.0). Places by Open-Meteo and GeoNames (CC BY 4.0).

### Sources

The extra tips for eight crops are written in our own words, based on articles in [Libelle Lekker](https://www.libelle-lekker.be/artikelen/212659/de-moestuintips-van-wim-lybaert) and [Stadstuinieren](https://stadstuinieren.nl/artikel/de-moestuin-volgens-wim-lybaert/) (both in Dutch).

### About this repository

This repository holds the released app, ready to install. Development happens elsewhere. Is something not working, or do you have a question or wish? Select **Report a problem** at the bottom of Harvestino, or use the [contact form](https://harvestino.app/contact). If you use GitHub, [Issues](https://github.com/dominiquedecaluwe2328/moestuin-ha/issues) are welcome too.

### License

Copyright (C) 2026 dominiquedecaluwe2328

Harvestino is licensed under the **GNU Affero General Public License v3.0** (AGPL-3.0-only), see [LICENSE](LICENSE). You may use, change and share the code. If you distribute a modified version, or let others use it over a network (for example as a website), you must make its complete source code available under the same license and keep the copyright notice.

Versions up to and including commit [`c57ee3b`](https://github.com/dominiquedecaluwe2328/moestuin-ha/tree/c57ee3b) (27 December 2026) were released under the MIT License and remain available under it.
