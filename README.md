# Moestuin voor Home Assistant

🇳🇱 Nederlands · [🇬🇧 English](#english)

Moestuin brengt je groentetuin naar Home Assistant: een zaai- en oogstkalender, het lokale weer, een overzicht van wat er in je tuin staat, meldingen en tips. In natuurlijke kleuren en eenvoudig in gebruik.

> **Status:** vroege versie (0.2).

## Wat zit erin

- **Zaai- en oogstkalender** als Home Assistant-agenda, met per maand wat je binnen of buiten zaait, uitplant en oogst.
- **Deze maand**: vier sensoren met wat er nu gezaaid, geplant en geoogst kan worden.
- **Weer vandaag en de komende 5 dagen** van je eigen weerbron, met signalen voor **nachtvorst** en **droogte**.
- **Mijn moestuin**: een lijst waarin je een plant typt of kiest. Staat hij in de ingebouwde lijst van 44 gewassen, dan worden zon, water, grond, voeding en kalender meteen ingevuld. Zo niet, dan vult de AI die je in Home Assistant hebt ingesteld het aan. Er komt een foto bij van Wikipedia. Afvinken betekent geoogst.
- **Pushmeldingen** naar bijvoorbeeld je telefoon: nachtvorst (met de planten die gevaar lopen), droogte en een maandoverzicht op de 1e.
- Actie `moestuin.add_plant` om planten toe te voegen vanuit automatiseringen.

## Gepland

- Eigen dashboardkaart in natuurlijke kleuren
- Tips & tricks

## Installatie

1. Open in Home Assistant de **Marketplace** en zoek naar **Moestuin**. Staat hij er nog niet tussen, kies dan *Toevoegen via link* en plak de link van deze repository.
2. Installeer en ga naar **Instellingen → Apparaten & diensten → Integratie toevoegen → Moestuin**.
3. Kies je taal en controleer de locatie van je moestuin.

---

## English

Moestuin brings your vegetable garden into Home Assistant: a sowing and harvest calendar, local weather, an overview of what grows in your garden, notifications and tips. Natural colours, easy to use.

> **Status:** early version (0.2). Includes a sowing and harvest calendar, "this month" sensors, local weather with frost and drought warnings, a "My garden" list filled in from a built-in list of 44 crops or by your Home Assistant AI, Wikipedia photos and push notifications. A dashboard card and tips are coming next.

### Installation

1. In Home Assistant, open the **Marketplace** and search for **Moestuin**, or use *Add from link* with this repository's URL.
2. Install it and go to **Settings → Devices & services → Add integration → Moestuin**.
3. Choose your language and check your garden location.
