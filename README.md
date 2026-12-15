# Moestuin voor Home Assistant

🇳🇱 Nederlands · [🇬🇧 English](#english)

Moestuin brengt je groentetuin naar Home Assistant: een zaai- en oogstkalender, het lokale weer, een overzicht van wat er in je tuin staat, meldingen en tips. In natuurlijke kleuren en eenvoudig in gebruik.

> **Status:** vroege versie (0.4).

![Moestuin-dashboardkaart](docs/dashboard.png)

## Wat zit erin

- **Zaai- en oogstkalender** als Home Assistant-agenda, met per maand wat je binnen of buiten zaait, uitplant en oogst.
- **Deze maand**: vier sensoren met wat er nu gezaaid, geplant en geoogst kan worden.
- **Weer vandaag en de komende 5 dagen** van je eigen weerbron, met signalen voor **nachtvorst** en **droogte**.
- **Mijn moestuin**: een lijst waarin je een plant typt of kiest. Staat hij in de ingebouwde lijst van 69 gewassen (alle soorten uit gangbare zaad- en pootgoedassortimenten, met Vlaamse en Nederlandse namen), dan worden zon, water, grond, voeding en kalender meteen ingevuld. Zo niet, dan vult de AI die je in Home Assistant hebt ingesteld het aan. Er komt een foto bij van Wikipedia. Afvinken betekent geoogst.
- **Pushmeldingen** naar bijvoorbeeld je telefoon: nachtvorst (met de planten die gevaar lopen), droogte en een maandoverzicht op de 1e.
- **Plantagenda**: leg met één tik vast wanneer je iets binnen of buiten hebt gezaaid, uitgeplant, gepoot, bemest of geoogst. Een jaaroverzicht laat in één oogopslag zien wat je wanneer hebt gedaan. Alles staat ook in een eigen Home Assistant-agenda.
- **Bemestingsagenda**: per plant wanneer je weer moet bemesten (zware eters elke 2 weken, middelmatige elke 4, lichte elke 8, van april tot en met september), met een pushmelding op de dag zelf.
- **Goede en slechte buren**: bij het kiezen van een plant zie je welke gewassen er graag naast groeien en welke niet, en een waarschuwing als een slechte buur al in je moestuin staat.
- **Tuinplattegrond**: teken je bedden op maat, sleep ze op hun plek en zie per bed wat er staat.
- **Wisselteelt**: een waarschuwing als een gewas uit dezelfde familie de afgelopen 3 jaar al in hetzelfde bed stond.
- **Opvolging en tussenteelt**: per bed zie je wat er nu na de vorige teelt kan, en welke snelle gewassen ertussen passen.
- **Oogstlogboek**: leg vast hoeveel je oogst (kilo, gram, stuks of bossen) en zie je oogst van het jaar per gewas.
- **Foto's en notities** bij elke regel in de plantagenda. Je eigen foto wordt de foto van de plant. Foto's komen in *Media > Mijn media > moestuin*.
- **Zadenvoorraad**: welke zaden je hebt, tot wanneer ze goed kiemen (berekend per plantenfamilie) en welke je nu kunt zaaien, met een kooplink als ze op of over datum zijn. De maandmelding noemt de zaden uit je voorraad die je nu kunt zaaien.
- Acties `moestuin.add_plant`, `moestuin.log_action`, `moestuin.remove_log_entry`, `moestuin.save_bed`, `moestuin.delete_bed`, `moestuin.set_plan`, `moestuin.move_plant`, `moestuin.save_seed` en `moestuin.delete_seed` voor automatiseringen.
- **Tip van de dag**, met tips die passen bij de maand.
- **Dashboardkaart** in natuurlijke kleuren met zeven tabbladen: Vandaag, Deze maand, Mijn moestuin, Plantagenda, Plattegrond, Zaden en Kalender. Werkt in licht en donker thema.

## Dashboardkaart toevoegen

De kaart wordt automatisch meegeladen. Open je dashboard, kies **Kaart toevoegen** en zoek op **Moestuin**. In YAML:

```yaml
type: custom:moestuin-card
# optioneel:
# tabs: [today, month, garden, agenda, plan, seeds, calendar]
# default_tab: garden
# title: Onze moestuin
```

## Installatie

1. Open in Home Assistant de **Marketplace** en zoek naar **Moestuin**. Staat hij er nog niet tussen, kies dan *Toevoegen via link* en plak de link van deze repository.
2. Installeer en ga naar **Instellingen → Apparaten & diensten → Integratie toevoegen → Moestuin**.
3. Kies je taal en controleer de locatie van je moestuin.

## Links naar zadenwinkels

Moestuin kan bij gewassen een link "Zaden kopen" tonen. Via sommige van die links kan de maker van Moestuin een kleine vergoeding krijgen, zonder extra kosten voor jou. Moestuin stuurt geen gegevens over jou of je tuin naar een winkel. Je zet de links uit via **Instellingen → Apparaten & diensten → Moestuin → Configureren**.

## Privacy

Moestuin werkt lokaal in Home Assistant. Alleen bij het toevoegen van een plant wordt Wikipedia gevraagd om een foto, en, als je dat hebt ingesteld, je eigen AI-dienst om gegevens aan te vullen.

## Licentie

MIT, zie [LICENSE](LICENSE).

---

## English

Moestuin brings your vegetable garden into Home Assistant: a sowing and harvest calendar, local weather, an overview of what grows in your garden, notifications and tips. Natural colours, easy to use.

> **Status:** early version (0.4). Includes a sowing and harvest calendar, "this month" sensors, local weather with frost and drought warnings, a "My garden" list filled in from a built-in list of 69 crops or by your Home Assistant AI, Wikipedia photos, push notifications, a tip of the day and a dashboard card in natural colours (add it with *Add card → Moestuin*, or `type: custom:moestuin-card`).

### Installation

1. In Home Assistant, open the **Marketplace** and search for **Moestuin**, or use *Add from link* with this repository's URL.
2. Install it and go to **Settings → Devices & services → Add integration → Moestuin**.
3. Choose your language and check your garden location.

### Seed shop links and privacy

Moestuin can show a "Buy seeds" link next to crops. The maker of Moestuin may receive a small commission through some of these links, at no extra cost to you, and no data about you or your garden is sent to a shop. You can turn the links off in the integration options. Moestuin runs locally; only when you add a plant does it ask Wikipedia for a photo and, if you set one up, your own AI service for details.

### License

MIT, see [LICENSE](LICENSE).
