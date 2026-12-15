# Nieuwe planten van gebruikers ontvangen

Gebruikers kunnen in de Moestuin-instellingen **"Nieuwe planten delen voor de gewassenlijst"** aanzetten. Voegen ze daarna een plant toe die niet in de lijst staat, dan stuurt Moestuin de **plantnaam en de door AI ingevulde teeltgegevens** naar een kleine ontvanger. Die maakt er een melding (issue) van in dit GitHub-project, met het label `nieuw-gewas`. Zo zie je per versie welke planten je nog kunt toevoegen.

Er wordt niets over de gebruiker verstuurd of bewaard: geen naam, adres, locatie, IP-adres of notities.

De ontvanger staat online op `https://moestuin-inbox.moestuin-ha.workers.dev/` (Cloudflare Worker `moestuin-inbox`), en `SHARE_URL` in `const.py` verwijst ernaar. Het label `nieuw-gewas` bestaat al.

## Eenmalig instellen (± 15 minuten)

1. **GitHub-sleutel maken**: ga naar GitHub → *Settings* → *Developer settings* → *Fine-grained tokens* → *Generate new token*. Kies alleen de repository `moestuin-ha` en zet bij *Permissions* alleen **Issues: Read and write** aan. Kopieer de sleutel.
2. **Label maken**: maak in het project onder *Issues* → *Labels* een label `nieuw-gewas`.
3. **Cloudflare-account**: maak een gratis account op cloudflare.com.
4. **Worker maken**: *Workers & Pages* → *Create* → *Worker*, naam bijvoorbeeld `moestuin-inbox`. Plak de inhoud van [`tools/plant-inbox/worker.js`](../tools/plant-inbox/worker.js) en klik *Deploy*.
5. **Sleutel toevoegen**: bij de worker → *Settings* → *Variables and Secrets* → *Add* → type *Secret*, naam `GITHUB_TOKEN`, waarde = de sleutel uit stap 1.
6. **Adres doorgeven**: het adres van de worker (zoiets als `https://moestuin-inbox.<jouw-naam>.workers.dev`) komt in `SHARE_URL` in `custom_components/moestuin/const.py`. Vanaf de volgende versie zien gebruikers de optie.

Vermeld in de README/privacytekst dat deze optie bestaat en standaard uit staat.
