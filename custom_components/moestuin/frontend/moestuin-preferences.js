/*
 * Harvestino preferences: where the garden is, language, units, weather source and notifications.
 * Used by moestuin-card.js, which keeps one element alive so unsaved choices survive a redraw.
 * Reading and saving happens in preferences.py; it writes the same options as the integration settings.
 */

import { localeFor } from "./moestuin-garden-words.js";

const TEXTS = {
  nl: {
    intro: "Stel Harvestino in zoals jij het prettig vindt.", loading: "Voorkeuren ophalen…", failed: "De voorkeuren konden niet geladen worden.", retry: "Opnieuw proberen",
    only_admin: "Alleen een beheerder van Home Assistant kan de voorkeuren wijzigen.",
    place: "Locatie van je moestuin", place_help: "Bepaalt je streek en het weer van eerder.", no_name: "Eigen locatie", search: "Zoek een andere plaats", search_button: "Zoeken",
    searching: "Zoeken…", not_found: "Niet gevonden. Probeer een grotere plaats in de buurt.", search_failed: "Zoeken lukt nu niet. Controleer de internetverbinding.", use_home: "Gebruik de locatie van Home Assistant", new_place: (p) => `Wordt: ${p}`,
    climate: "Streek", climate_help: "Bepaalt wanneer je kunt zaaien, planten en oogsten.", in_use: "Nu gebruikt",
    soil: "Grondsoort", soil_help: "Bepaalt hoe vaak je water en mest geeft. Hoe je je grond herkent, lees je in de Tuinplanner.",
    soils: { unknown: "Weet ik niet", sand: "Zand", loam: "Leem", clay: "Klei", peat: "Veen", mixed: "Zelf gemengd" },
    language: "Taal", language_help: "Geldt voor alles in Harvestino: schermen, plantnamen, tips en meldingen.",
    units: "Eenheden", temperature: "Temperatuur", rain: "Neerslag", auto: "Automatisch", auto_help: "Automatisch neemt de eenheden van Home Assistant over.", inch: "inch", weight: "Gewicht van de oogst", kilo: "kg en gram", pound: "lb en oz",
    weather: "Weer", weather_entity: "Weerbron", weather_help: "Voor het weer van vandaag, de komende dagen en de waarschuwingen.",
    notifications: "Meldingen", notify_service: "Sturen naar", nobody: "Niemand (meldingen uit)", notify_time: "Tijdstip",
    notify_weekly: "Weekoverzicht op zaterdag", notify_frost: "Nachtvorst", notify_water: "Droogte", notify_fertilize: "Bemesten", notify_monthly: "Maandoverzicht op de 1e", notify_checkups: "Vragen hoe je planten het doen", notify_microgreens: "Kiemgroenten die klaar zijn",
    notify_tasks: "Je eigen taken", notify_email: "Ook e-mailen via", no_email: "Geen e-mail", email_help: "Alle meldingen van een dag in één e-mail, vanaf je eigen mailadres. Dat kost niets.",
    email_missing: "Er is nog geen e-mail ingesteld in Home Assistant.", email_how: "Zo stel je dat in",
    weekly_help: "Met het weekoverzicht aan krijg je geen losse meldingen over bemesten en de nieuwe maand.",
    people: "Wie mag wat", people_help: "Iedereen met een account in dit Home Assistant kan Harvestino openen. Kies wie ook iets mag aanpassen.", look: "Kijken", change: "Aanpassen", admin: "Beheerder, mag altijd alles", alone: "Er zijn nog geen andere mensen met een account. Die voeg je toe bij Instellingen > Personen.",
    save: "Opslaan", saving: "Opslaan…", saved: "Opgeslagen", cancel: "Wijzigingen weggooien", save_failed: "Opslaan is niet gelukt. Probeer het opnieuw.",
    more: "Meer instellingen (AI en zijbalk)",
  },
  en: {
    intro: "Set up Harvestino the way you like it.", loading: "Fetching your preferences…", failed: "The preferences could not be loaded.", retry: "Try again",
    only_admin: "Only an administrator of Home Assistant can change the preferences.",
    place: "Where your garden is", place_help: "Decides your region and the weather of the past.", no_name: "Own location", search: "Search for another town", search_button: "Search",
    searching: "Searching…", not_found: "Not found. Try a larger town nearby.", search_failed: "Searching does not work right now. Check the internet connection.", use_home: "Use the location of Home Assistant", new_place: (p) => `Will become: ${p}`,
    climate: "Region", climate_help: "Decides when you can sow, plant and harvest.", in_use: "In use now",
    soil: "Soil", soil_help: "Decides how often you water and feed. The garden planner shows how to recognise your soil.",
    soils: { unknown: "Not sure", sand: "Sand", loam: "Loam", clay: "Clay", peat: "Peat", mixed: "Own mix" },
    language: "Language", language_help: "For everything in Harvestino: screens, plant names, tips and notifications.",
    units: "Units", temperature: "Temperature", rain: "Rain", auto: "Automatic", auto_help: "Automatic uses the units of Home Assistant.", inch: "inches", weight: "Weight of the harvest", kilo: "kg and grams", pound: "lb and oz",
    weather: "Weather", weather_entity: "Weather source", weather_help: "For today's weather, the days ahead and the warnings.",
    notifications: "Notifications", notify_service: "Send to", nobody: "Nobody (notifications off)", notify_time: "Time",
    notify_weekly: "Weekend overview on Saturday", notify_frost: "Night frost", notify_water: "Dry weather", notify_fertilize: "Feeding", notify_monthly: "Monthly overview on the 1st", notify_checkups: "Questions about how your plants are doing", notify_microgreens: "Microgreens that are ready",
    notify_tasks: "Your own tasks", notify_email: "Also email with", no_email: "No email", email_help: "All notifications of a day in one email, from your own mail address. This is free.",
    email_missing: "Email is not set up in Home Assistant yet.", email_how: "How to set it up",
    weekly_help: "With the weekend overview on, there are no separate messages about feeding and the new month.",
    people: "Who can do what", people_help: "Everybody with an account in this Home Assistant can open Harvestino. Choose who can make changes too.", look: "Look", change: "Change", admin: "Administrator, can always do everything", alone: "Nobody else has an account yet. You add people under Settings > People.",
    save: "Save", saving: "Saving…", saved: "Saved", cancel: "Discard changes", save_failed: "Saving did not work. Please try again.",
    more: "More settings (AI and sidebar)",
  },
  fr: {
    intro: "Réglez Harvestino comme vous l'aimez.", loading: "Récupération de vos préférences…", failed: "Les préférences n'ont pas pu être chargées.", retry: "Réessayer",
    only_admin: "Seul un administrateur de Home Assistant peut modifier les préférences.",
    place: "Emplacement de votre potager", place_help: "Détermine votre région et la météo passée.", no_name: "Emplacement personnel", search: "Chercher une autre ville", search_button: "Rechercher",
    searching: "Recherche…", not_found: "Introuvable. Essayez une plus grande ville à proximité.", search_failed: "La recherche ne fonctionne pas pour l'instant. Vérifiez la connexion internet.", use_home: "Utiliser l'emplacement de Home Assistant", new_place: (p) => `Deviendra : ${p}`,
    climate: "Région", climate_help: "Détermine quand vous pouvez semer, planter et récolter.", in_use: "Utilisée actuellement",
    soil: "Sol", soil_help: "Détermine la fréquence d'arrosage et de fertilisation. Le planificateur explique comment reconnaître votre sol.",
    soils: { unknown: "Je ne sais pas", sand: "Sable", loam: "Limon", clay: "Argile", peat: "Tourbe", mixed: "Mélange maison" },
    language: "Langue", language_help: "Pour tout Harvestino : écrans, noms des plantes, conseils et notifications.",
    units: "Unités", temperature: "Température", rain: "Précipitations", auto: "Automatique", auto_help: "Automatique reprend les unités de Home Assistant.", inch: "pouces", weight: "Poids des récoltes", kilo: "kg et grammes", pound: "lb et oz",
    weather: "Météo", weather_entity: "Source météo", weather_help: "Pour la météo du jour, les jours à venir et les alertes.",
    notifications: "Notifications", notify_service: "Envoyer à", nobody: "Personne (notifications désactivées)", notify_time: "Heure",
    notify_weekly: "Aperçu du week-end le samedi", notify_frost: "Gel nocturne", notify_water: "Sécheresse", notify_fertilize: "Fertilisation", notify_monthly: "Aperçu du mois le 1er", notify_checkups: "Questions sur l'état de vos plantes", notify_microgreens: "Micropousses prêtes",
    notify_tasks: "Vos propres tâches", notify_email: "Aussi par e-mail avec", no_email: "Pas d'e-mail", email_help: "Toutes les notifications d'une journée dans un seul e-mail, depuis votre propre adresse. C'est gratuit.",
    email_missing: "L'e-mail n'est pas encore configuré dans Home Assistant.", email_how: "Comment le configurer",
    weekly_help: "Avec l'aperçu du week-end, il n'y a pas de messages séparés sur la fertilisation et le nouveau mois.",
    people: "Qui peut faire quoi", people_help: "Toute personne ayant un compte dans ce Home Assistant peut ouvrir Harvestino. Choisissez qui peut aussi modifier le potager.", look: "Consulter", change: "Modifier", admin: "Administrateur, peut toujours tout faire", alone: "Personne d'autre n'a encore de compte. Ajoutez des personnes sous Paramètres > Personnes.",
    save: "Enregistrer", saving: "Enregistrement…", saved: "Enregistré", cancel: "Annuler les modifications", save_failed: "L'enregistrement a échoué. Veuillez réessayer.",
    more: "Plus de réglages (IA et barre latérale)",
  },
  de: {
    intro: "Stelle Harvestino so ein, wie es dir gefällt.", loading: "Einstellungen werden abgerufen…", failed: "Die Einstellungen konnten nicht geladen werden.", retry: "Erneut versuchen",
    only_admin: "Nur ein Administrator von Home Assistant kann die Einstellungen ändern.",
    place: "Standort deines Gartens", place_help: "Bestimmt deine Region und das Wetter von früher.", no_name: "Eigener Standort", search: "Anderen Ort suchen", search_button: "Suchen",
    searching: "Suche läuft…", not_found: "Nicht gefunden. Versuche einen größeren Ort in der Nähe.", search_failed: "Die Suche geht gerade nicht. Prüfe die Internetverbindung.", use_home: "Standort von Home Assistant verwenden", new_place: (p) => `Wird: ${p}`,
    climate: "Region", climate_help: "Bestimmt, wann du säen, pflanzen und ernten kannst.", in_use: "Gerade verwendet",
    soil: "Boden", soil_help: "Bestimmt, wie oft du gießt und düngst. Wie du deinen Boden erkennst, steht im Gartenplaner.",
    soils: { unknown: "Weiß ich nicht", sand: "Sand", loam: "Lehm", clay: "Ton", peat: "Moorboden", mixed: "Eigene Mischung" },
    language: "Sprache", language_help: "Für alles in Harvestino: Ansichten, Pflanzennamen, Tipps und Mitteilungen.",
    units: "Einheiten", temperature: "Temperatur", rain: "Niederschlag", auto: "Automatisch", auto_help: "Automatisch übernimmt die Einheiten von Home Assistant.", inch: "Zoll", weight: "Gewicht der Ernte", kilo: "kg und Gramm", pound: "lb und oz",
    weather: "Wetter", weather_entity: "Wetterquelle", weather_help: "Für das Wetter von heute, die nächsten Tage und die Warnungen.",
    notifications: "Mitteilungen", notify_service: "Senden an", nobody: "Niemand (Mitteilungen aus)", notify_time: "Uhrzeit",
    notify_weekly: "Wochenüberblick am Samstag", notify_frost: "Nachtfrost", notify_water: "Trockenheit", notify_fertilize: "Düngen", notify_monthly: "Monatsüberblick am 1.", notify_checkups: "Fragen, wie es deinen Pflanzen geht", notify_microgreens: "Microgreens, die fertig sind",
    notify_tasks: "Deine eigenen Aufgaben", notify_email: "Auch per E-Mail mit", no_email: "Keine E-Mail", email_help: "Alle Mitteilungen eines Tages in einer E-Mail, von deiner eigenen Mailadresse. Das kostet nichts.",
    email_missing: "E-Mail ist in Home Assistant noch nicht eingerichtet.", email_how: "So richtest du sie ein",
    weekly_help: "Mit dem Wochenüberblick gibt es keine einzelnen Mitteilungen über Düngen und den neuen Monat.",
    people: "Wer darf was", people_help: "Alle mit einem Konto in diesem Home Assistant können Harvestino öffnen. Wähle, wer auch etwas ändern darf.", look: "Ansehen", change: "Ändern", admin: "Administrator, darf immer alles", alone: "Noch niemand anderes hat ein Konto. Personen fügst du unter Einstellungen > Personen hinzu.",
    save: "Speichern", saving: "Wird gespeichert…", saved: "Gespeichert", cancel: "Änderungen verwerfen", save_failed: "Das Speichern hat nicht geklappt. Bitte versuche es noch einmal.",
    more: "Weitere Einstellungen (KI und Seitenleiste)",
  },
  it: {
    intro: "Imposta Harvestino come piace a te.", loading: "Carico le tue preferenze…", failed: "Non è stato possibile caricare le preferenze.", retry: "Riprova", only_admin: "Solo un amministratore di Home Assistant può cambiare le preferenze.",
    place: "Dov'è il tuo orto", place_help: "Decide la tua zona e il meteo del passato.", no_name: "Posizione propria", search: "Cerca un altro luogo", search_button: "Cerca", searching: "Cerco…", not_found: "Non trovato. Prova con una città più grande nei dintorni.", search_failed: "Ora la ricerca non funziona. Controlla la connessione a internet.", use_home: "Usa la posizione di Home Assistant", new_place: (p) => `Diventerà: ${p}`,
    climate: "Zona", climate_help: "Decide quando puoi seminare, piantare e raccogliere.", in_use: "In uso ora",
    soil: "Terreno", soil_help: "Decide ogni quanto annaffiare e concimare. Il pianificatore spiega come riconoscere il tuo terreno.", soils: { unknown: "Non lo so", sand: "Sabbia", loam: "Medio impasto", clay: "Argilla", peat: "Torba", mixed: "Miscela propria" },
    language: "Lingua", language_help: "Per tutto Harvestino: schermate, nomi delle piante, consigli e notifiche.", units: "Unità", temperature: "Temperatura", rain: "Pioggia", auto: "Automatico", auto_help: "Automatico usa le unità di Home Assistant.", inch: "pollici", weight: "Peso del raccolto", kilo: "kg e grammi", pound: "lb e oz",
    weather: "Meteo", weather_entity: "Fonte del meteo", weather_help: "Per il meteo di oggi, i prossimi giorni e gli avvisi.",
    notifications: "Notifiche", notify_service: "Invia a", nobody: "Nessuno (notifiche spente)", notify_time: "Orario", notify_weekly: "Riepilogo del fine settimana il sabato", notify_frost: "Gelo notturno", notify_water: "Siccità", notify_fertilize: "Concimazione", notify_monthly: "Riepilogo mensile il giorno 1", notify_checkups: "Domande su come stanno le piante", notify_microgreens: "Microgreens pronti", notify_tasks: "Le tue attività", notify_email: "Invia anche per e-mail con", no_email: "Niente e-mail",
    email_help: "Tutte le notifiche del giorno in una sola e-mail, dal tuo indirizzo. È gratis.", email_missing: "L'e-mail non è ancora configurata in Home Assistant.", email_how: "Come si configura", weekly_help: "Con il riepilogo del fine settimana attivo non arrivano messaggi separati su concimazione e nuovo mese.",
    people: "Chi può fare cosa", people_help: "Chiunque abbia un account in questo Home Assistant può aprire Harvestino. Scegli chi può anche modificare.", look: "Guardare", change: "Modificare", admin: "Amministratore, può sempre fare tutto", alone: "Nessun altro ha ancora un account. Aggiungi persone in Impostazioni > Persone.",
    save: "Salva", saving: "Salvo…", saved: "Salvato", cancel: "Annulla le modifiche", save_failed: "Salvataggio non riuscito. Riprova.", more: "Altre impostazioni (IA e barra laterale)",
  },
  pl: {
    intro: "Ustaw Harvestino po swojemu.", loading: "Wczytuję ustawienia…", failed: "Nie udało się wczytać ustawień.", retry: "Spróbuj ponownie", only_admin: "Ustawienia może zmieniać tylko administrator Home Assistant.",
    place: "Gdzie jest Twój ogród", place_help: "Decyduje o regionie i o pogodzie z przeszłości.", no_name: "Własne położenie", search: "Szukaj innej miejscowości", search_button: "Szukaj", searching: "Szukam…", not_found: "Nie znaleziono. Spróbuj większej miejscowości w pobliżu.", search_failed: "Wyszukiwanie teraz nie działa. Sprawdź połączenie z internetem.", use_home: "Użyj położenia z Home Assistant", new_place: (p) => `Nowe położenie: ${p}`,
    climate: "Region", climate_help: "Decyduje, kiedy możesz siać, sadzić i zbierać.", in_use: "Teraz w użyciu",
    soil: "Gleba", soil_help: "Decyduje, jak często podlewać i nawozić. Planer ogrodu pokazuje, jak rozpoznać glebę.", soils: { unknown: "Nie wiem", sand: "Piasek", loam: "Glina uprawna", clay: "Ił", peat: "Torf", mixed: "Własna mieszanka" },
    language: "Język", language_help: "Dla całego Harvestino: ekrany, nazwy roślin, wskazówki i powiadomienia.", units: "Jednostki", temperature: "Temperatura", rain: "Opady", auto: "Automatycznie", auto_help: "Automatycznie używa jednostek z Home Assistant.", inch: "cale", weight: "Waga zbiorów", kilo: "kg i gramy", pound: "lb i oz",
    weather: "Pogoda", weather_entity: "Źródło pogody", weather_help: "Do dzisiejszej pogody, najbliższych dni i ostrzeżeń.",
    notifications: "Powiadomienia", notify_service: "Wysyłaj do", nobody: "Nikt (powiadomienia wyłączone)", notify_time: "Godzina", notify_weekly: "Przegląd weekendu w sobotę", notify_frost: "Nocny przymrozek", notify_water: "Susza", notify_fertilize: "Nawożenie", notify_monthly: "Przegląd miesiąca pierwszego dnia", notify_checkups: "Pytania o stan roślin", notify_microgreens: "Gotowe mikroliście", notify_tasks: "Własne zadania", notify_email: "Wysyłaj też e-mailem przez", no_email: "Bez e-maila",
    email_help: "Wszystkie powiadomienia dnia w jednym e-mailu, z Twojego adresu. To nic nie kosztuje.", email_missing: "E-mail nie jest jeszcze skonfigurowany w Home Assistant.", email_how: "Jak to skonfigurować", weekly_help: "Przy włączonym przeglądzie weekendu nie ma osobnych wiadomości o nawożeniu i nowym miesiącu.",
    people: "Kto co może", people_help: "Każda osoba z kontem w tym Home Assistant może otworzyć Harvestino. Wybierz, kto może też wprowadzać zmiany.", look: "Oglądać", change: "Zmieniać", admin: "Administrator, zawsze może wszystko", alone: "Nikt inny nie ma jeszcze konta. Osoby dodasz w Ustawienia > Osoby.",
    save: "Zapisz", saving: "Zapisuję…", saved: "Zapisano", cancel: "Odrzuć zmiany", save_failed: "Nie udało się zapisać. Spróbuj ponownie.", more: "Więcej ustawień (SI i pasek boczny)",
  },
  pt: {
    intro: "Configure o Harvestino a seu gosto.", loading: "A carregar as suas preferências…", failed: "Não foi possível carregar as preferências.", retry: "Tentar de novo", only_admin: "Só um administrador do Home Assistant pode alterar as preferências.",
    place: "Onde é a sua horta", place_help: "Decide a sua região e o tempo do passado.", no_name: "Localização própria", search: "Procurar outra localidade", search_button: "Procurar", searching: "A procurar…", not_found: "Não encontrado. Tente uma localidade maior por perto.", search_failed: "A pesquisa não está a funcionar. Verifique a ligação à internet.", use_home: "Usar a localização do Home Assistant", new_place: (p) => `Passa a ser: ${p}`,
    climate: "Região", climate_help: "Decide quando pode semear, plantar e colher.", in_use: "Em uso agora",
    soil: "Solo", soil_help: "Decide com que frequência rega e aduba. O planeador mostra como reconhecer o seu solo.", soils: { unknown: "Não sei", sand: "Areia", loam: "Terra franca", clay: "Argila", peat: "Turfa", mixed: "Mistura própria" },
    language: "Língua", language_help: "Para tudo no Harvestino: ecrãs, nomes das plantas, dicas e notificações.", units: "Unidades", temperature: "Temperatura", rain: "Chuva", auto: "Automático", auto_help: "Automático usa as unidades do Home Assistant.", inch: "polegadas", weight: "Peso da colheita", kilo: "kg e gramas", pound: "lb e oz",
    weather: "Tempo", weather_entity: "Fonte do tempo", weather_help: "Para o tempo de hoje, os próximos dias e os avisos.",
    notifications: "Notificações", notify_service: "Enviar para", nobody: "Ninguém (notificações desligadas)", notify_time: "Hora", notify_weekly: "Resumo do fim de semana ao sábado", notify_frost: "Geada noturna", notify_water: "Tempo seco", notify_fertilize: "Adubação", notify_monthly: "Resumo mensal no dia 1", notify_checkups: "Perguntas sobre como estão as plantas", notify_microgreens: "Microverdes prontos", notify_tasks: "As suas tarefas", notify_email: "Enviar também por e-mail com", no_email: "Sem e-mail",
    email_help: "Todas as notificações do dia num só e-mail, a partir do seu endereço. É grátis.", email_missing: "O e-mail ainda não está configurado no Home Assistant.", email_how: "Como configurar", weekly_help: "Com o resumo do fim de semana ligado, não há mensagens separadas sobre adubação e o novo mês.",
    people: "Quem pode fazer o quê", people_help: "Qualquer pessoa com conta neste Home Assistant pode abrir o Harvestino. Escolha quem também pode fazer alterações.", look: "Ver", change: "Alterar", admin: "Administrador, pode sempre fazer tudo", alone: "Mais ninguém tem conta por agora. Pode acrescentar pessoas em Definições > Pessoas.",
    save: "Guardar", saving: "A guardar…", saved: "Guardado", cancel: "Descartar alterações", save_failed: "Não foi possível guardar. Tente de novo.", more: "Mais definições (IA e barra lateral)",
  },
  es: {
    intro: "Ajusta Harvestino a tu gusto.", loading: "Cargando tus preferencias…", failed: "No se han podido cargar las preferencias.", retry: "Reintentar",
    only_admin: "Solo un administrador de Home Assistant puede cambiar las preferencias.",
    place: "Dónde está tu huerto", place_help: "Determina tu región y el tiempo de años anteriores.", no_name: "Ubicación propia", search: "Buscar otra localidad", search_button: "Buscar",
    searching: "Buscando…", not_found: "No se ha encontrado. Prueba con una localidad más grande cercana.", search_failed: "Ahora mismo la búsqueda no funciona. Comprueba la conexión a internet.", use_home: "Usar la ubicación de Home Assistant", new_place: (p) => `Pasará a ser: ${p}`,
    climate: "Región", climate_help: "Determina cuándo puedes sembrar, plantar y cosechar.", in_use: "En uso ahora",
    soil: "Suelo", soil_help: "Determina cada cuánto riegas y abonas. El plano del huerto explica cómo reconocer tu suelo.",
    soils: { unknown: "No lo sé", sand: "Arenoso", loam: "Franco", clay: "Arcilloso", peat: "Turboso", mixed: "Mezcla propia" },
    language: "Idioma", language_help: "Para todo Harvestino: pantallas, nombres de plantas, consejos y avisos.",
    units: "Unidades", temperature: "Temperatura", rain: "Lluvia", auto: "Automático", auto_help: "Automático usa las unidades de Home Assistant.", inch: "pulgadas", weight: "Peso de la cosecha", kilo: "kg y gramos", pound: "lb y oz",
    weather: "Tiempo", weather_entity: "Fuente del tiempo", weather_help: "Para el tiempo de hoy, los próximos días y los avisos.",
    notifications: "Avisos", notify_service: "Enviar a", nobody: "Nadie (sin avisos)", notify_time: "Hora",
    notify_weekly: "Resumen del fin de semana, los sábados", notify_frost: "Helada nocturna", notify_water: "Tiempo seco", notify_fertilize: "Abonado", notify_monthly: "Resumen mensual, el día 1", notify_checkups: "Preguntas sobre cómo van tus plantas", notify_microgreens: "Microbrotes listos",
    notify_tasks: "Tus propias tareas", notify_email: "También por correo con", no_email: "Sin correo", email_help: "Todos los avisos del día en un solo correo, desde tu propia dirección. Es gratis.",
    email_missing: "El correo aún no está configurado en Home Assistant.", email_how: "Cómo configurarlo",
    weekly_help: "Con el resumen del fin de semana activado no hay mensajes aparte sobre el abonado y el nuevo mes.",
    people: "Quién puede hacer qué", people_help: "Cualquiera con una cuenta en este Home Assistant puede abrir Harvestino. Elige quién puede además hacer cambios.", look: "Ver", change: "Cambiar", admin: "Administrador, siempre puede hacer todo", alone: "Nadie más tiene cuenta todavía. Puedes añadir personas en Ajustes > Personas.",
    save: "Guardar", saving: "Guardando…", saved: "Guardado", cancel: "Descartar cambios", save_failed: "No se ha podido guardar. Inténtalo de nuevo.",
    more: "Más ajustes (IA y barra lateral)",
  },
  gl: {
    intro: "Axusta Harvestino ao teu gusto.", loading: "Cargando as túas preferencias…", failed: "Non se puideron cargar as preferencias.", retry: "Tentar de novo",
    only_admin: "Só un administrador de Home Assistant pode cambiar as preferencias.",
    place: "Onde está a túa horta", place_help: "Determina a túa rexión e o tempo de anos anteriores.", no_name: "Localización propia", search: "Buscar outra localidade", search_button: "Buscar",
    searching: "Buscando…", not_found: "Non se atopou. Proba cunha localidade máis grande próxima.", search_failed: "Agora mesmo a busca non funciona. Comproba a conexión a internet.", use_home: "Usar a localización de Home Assistant", new_place: (p) => `Pasará a ser: ${p}`,
    climate: "Rexión", climate_help: "Determina cando podes sementar, plantar e colleitar.", in_use: "En uso agora",
    soil: "Solo", soil_help: "Determina cada canto regas e aboas. O plano da horta explica como recoñecer o teu solo.",
    soils: { unknown: "Non o sei", sand: "Areoso", loam: "Franco", clay: "Arxiloso", peat: "Turboso", mixed: "Mestura propia" },
    language: "Idioma", language_help: "Para todo Harvestino: pantallas, nomes de plantas, consellos e avisos.",
    units: "Unidades", temperature: "Temperatura", rain: "Chuvia", auto: "Automático", auto_help: "Automático usa as unidades de Home Assistant.", inch: "polgadas", weight: "Peso da colleita", kilo: "kg e gramos", pound: "lb e oz",
    weather: "Tempo", weather_entity: "Fonte do tempo", weather_help: "Para o tempo de hoxe, os próximos días e os avisos.",
    notifications: "Avisos", notify_service: "Enviar a", nobody: "Ninguén (sen avisos)", notify_time: "Hora",
    notify_weekly: "Resumo da fin de semana, os sábados", notify_frost: "Xeada nocturna", notify_water: "Tempo seco", notify_fertilize: "Aboamento", notify_monthly: "Resumo mensual, o día 1", notify_checkups: "Preguntas sobre como van as túas plantas", notify_microgreens: "Microbrotes listos",
    notify_tasks: "As túas propias tarefas", notify_email: "Tamén por correo con", no_email: "Sen correo", email_help: "Todos os avisos do día nun só correo, desde o teu propio enderezo. É de balde.",
    email_missing: "O correo aínda non está configurado en Home Assistant.", email_how: "Como configuralo",
    weekly_help: "Co resumo da fin de semana activado non hai mensaxes á parte sobre o aboamento e o novo mes.",
    people: "Quen pode facer que", people_help: "Calquera cunha conta neste Home Assistant pode abrir Harvestino. Escolle quen pode ademais facer cambios.", look: "Ver", change: "Cambiar", admin: "Administrador, sempre pode facer todo", alone: "Ninguén máis ten conta aínda. Podes engadir persoas en Axustes > Persoas.",
    save: "Gardar", saving: "Gardando…", saved: "Gardado", cancel: "Descartar cambios", save_failed: "Non se puido gardar. Téntao de novo.",
    more: "Máis axustes (IA e barra lateral)",
  },
};

const LANGUAGES = { nl: "Nederlands", en: "English", fr: "Français", de: "Deutsch", it: "Italiano", pl: "Polski", pt: "Português", es: "Español", gl: "Galego" };
const NOTIFY = ["notify_weekly", "notify_tasks", "notify_frost", "notify_water", "notify_checkups", "notify_microgreens", "notify_fertilize", "notify_monthly"];
// The weekend overview has these in it; see garden_messages in notifications.py.
const IN_WEEKLY = ["notify_fertilize", "notify_monthly"];
const EMAIL_URL = "https://www.home-assistant.io/integrations/smtp/";
const SETTINGS_URL = "/config/integrations/integration/moestuin";

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinPreferences extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._changes = {};
    this._found = null; // towns that were looked up
    this._note = "";
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old) this._load();
    else if (old.language !== context.language) {
      this._render();
      // Chosen with the globe at the top: the choice and the names of the regions are of before.
      if (this._data && !this._busy && this._data.values.language !== context.language) this._load();
    }
    if (this._backup) this._backup.context = context;
  }

  get context() {
    return this._context;
  }

  // Shown again: someone may have changed the settings elsewhere.
  connectedCallback() {
    if (this._data && !this._busy && !Object.keys(this._changes).length && Date.now() - this._loaded > 5000) this._load();
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  _call(message) {
    return this._context.hass.connection.sendMessagePromise(message);
  }

  async _load() {
    this._failed = false;
    if (!this._data) this._render();
    try {
      this._data = await this._call({ type: "moestuin/preferences" });
      this._loaded = Date.now();
    } catch (err) {
      console.error("Harvestino: could not load the preferences", err);
      this._failed = !this._data;
    }
    this._render();
  }

  // ---------- choices ----------

  _value(key) {
    return key in this._changes ? this._changes[key] : this._data.values[key];
  }

  _set(key, value) {
    if (key !== "place" && value === this._data.values[key]) delete this._changes[key];
    else this._changes[key] = value;
    this._note = "";
    this._render();
  }

  async _search(query) {
    if (query.trim().length < 2) return;
    this._query = query;
    this._found = { busy: true };
    this._render();
    try {
      const { places } = await this._call({ type: "moestuin/preferences/places", query: query.trim(), language: TEXTS[this._context.language] ? this._context.language : "en" });
      this._found = { places };
    } catch (err) {
      this._found = { failed: true };
    }
    this._render();
  }

  async _save() {
    const changes = { ...this._changes };
    if (changes.place && changes.place !== "home") {
      const { name, latitude, longitude, elevation } = changes.place;
      changes.place = { name, latitude, longitude, elevation: elevation ?? null };
    }
    this._busy = true;
    this._note = "";
    this._render();
    try {
      this._data = await this._call({ type: "moestuin/preferences/save", changes });
      this._loaded = Date.now();
      this._changes = {};
      this._found = null;
      this._query = "";
      this._note = "saved";
      setTimeout(() => {
        if (this._note !== "saved") return;
        this._note = "";
        this._renderBar();
      }, 5000);
    } catch (err) {
      console.error("Harvestino: could not save the preferences", err);
      this._note = "save_failed";
    }
    this._busy = false;
    this._render();
  }

  // ---------- drawing ----------

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="preferences">${html}</div>`;
  }

  _select(key, options) {
    const value = this._value(key) ?? "";
    const option = ([id, name]) => `<option value="${esc(id)}" ${id === value ? "selected" : ""}>${esc(name)}</option>`;
    const groups = [...new Set(options.map(([, , group]) => group))];
    const items = groups.map((group) => {
      const own = options.filter((o) => o[2] === group).map(option).join("");
      return group ? `<optgroup label="${esc(group)}">${own}</optgroup>` : own;
    });
    return `<select id="${key}" data-key="${key}" ${this._locked}>${items.join("")}</select>`;
  }

  _segments(key, label, options) {
    const value = this._value(key);
    return `<div class="segments ${options.length > 3 ? "even" : ""}" role="group" aria-label="${esc(label)}">${options
      .map(([id, name]) => `<button data-key="${key}" data-value="${esc(id)}" aria-pressed="${id === value}" ${this._locked}>${esc(name)}</button>`).join("")}</div>`;
  }

  // Whether anything is sent at all.
  get _sends() {
    return Boolean(this._value("notify_service") || this._value("notify_email"));
  }

  _switch(key) {
    const t = this._t;
    const off = !this._sends || (IN_WEEKLY.includes(key) && this._value("notify_weekly"));
    return `<label class="switch ${off ? "off" : ""}"><span>${esc(t[key])}</span><input type="checkbox" data-key="${key}" ${this._value(key) ? "checked" : ""} ${off ? "disabled" : this._locked}></label>`;
  }

  _placeName(place) {
    return [place.name, place.region, place.country].filter((part, i, all) => part && all.indexOf(part) === i).join(", ");
  }

  _placeSection() {
    const t = this._t;
    const { place, can_edit } = this._data;
    const next = this._changes.place;
    const name = place.name || t.no_name;
    const spot = [place.latitude, place.longitude].map((n) => n.toLocaleString(localeFor(this._context.language === "en" ? "en-GB" : this._context.language))).join(" · ");
    let results = "";
    if (this._found?.busy) results = `<p class="muted" role="status">${esc(t.searching)}</p>`;
    else if (this._found?.failed) results = `<p class="warn" role="alert">${esc(t.search_failed)}</p>`;
    else if (this._found) {
      results = this._found.places.length
        ? `<div class="chips" role="group" aria-label="${esc(t.search)}">${this._found.places.map((p, i) => `<button class="chip" data-place="${i}" aria-pressed="${p === next}">${esc(this._placeName(p))}</button>`).join("")}</div>`
        : `<p class="muted" role="status">${esc(t.not_found)}</p>`;
    }
    return `<section class="panel"><h3><ha-icon icon="mdi:map-marker"></ha-icon>${esc(t.place)}</h3>
      <p><b>${esc(name)}</b> <small>${esc(spot)}</small></p>
      ${next ? `<p class="new">${esc(t.new_place(next === "home" ? t.use_home : this._placeName(next)))}</p>` : ""}
      ${can_edit ? `<form id="search"><label for="query">${esc(t.search)}</label><div class="row"><input id="query" type="search" minlength="2" maxlength="80" value="${esc(this._query || "")}" autocomplete="off"><button class="plain" ${this._locked}>${esc(t.search_button)}</button></div></form>
        ${results}${place.home ? "" : `<button class="link" id="home">${esc(t.use_home)}</button>`}` : ""}
      <p class="muted">${esc(t.place_help)}</p>
      <label for="climate">${esc(t.climate)}</label>${this._select("climate", this._data.choices.climate.map(({ id, name: label, group }) => [id, label, group]))}
      ${"climate" in this._changes || next ? "" : `<p class="muted">${esc(t.in_use)}: ${esc(this._data.climate_in_use)}</p>`}
      <p class="muted">${esc(t.climate_help)}</p>
      <label for="soil">${esc(t.soil)}</label>${this._select("soil", Object.entries(t.soils))}
      <p class="muted">${esc(t.soil_help)}</p></section>`;
  }

  // Who can only look. Administrators can always change everything, so there is nothing to choose for them.
  _peopleSection() {
    const t = this._t;
    const { people } = this._data;
    const viewers = this._value("viewers");
    const row = ({ id, name, admin }) => {
      const looks = viewers.includes(id);
      const button = (look, label) => `<button data-person="${esc(id)}" data-look="${look}" aria-pressed="${looks === look}" ${this._locked}>${esc(label)}</button>`;
      return `<li><span><b>${esc(name)}</b>${admin ? `<small>${esc(t.admin)}</small>` : ""}</span>${admin ? "" : `<div class="segments" role="group" aria-label="${esc(name)}">${button(true, t.look)}${button(false, t.change)}</div>`}</li>`;
    };
    return `<section class="panel"><h3><ha-icon icon="mdi:account-group-outline"></ha-icon>${esc(t.people)}</h3>
      <p class="muted">${esc(t.people_help)}</p><ul class="people">${people.map(row).join("")}</ul>
      ${people.some((p) => !p.admin) || people.length > 1 ? "" : `<p class="muted">${esc(t.alone)}</p>`}</section>`;
  }

  _choosePerson(id, look) {
    const others = this._value("viewers").filter((other) => other !== id);
    const viewers = look ? [...others, id] : others;
    const saved = this._data.values.viewers;
    this._set("viewers", viewers.length === saved.length && viewers.every((v) => saved.includes(v)) ? saved : viewers);
  }

  // The backup keeps its own place while the preferences are drawn again.
  _mountBackup() {
    const slot = this.shadowRoot.querySelector("#backup");
    if (!slot) return;
    if (!this._backup) {
      this._backup = document.createElement("moestuin-backup");
      const url = new URL("./moestuin-backup.js", import.meta.url);
      url.search = new URL(import.meta.url).search; // the version
      import(url.href).catch((err) => console.error("Harvestino: could not load the backup", err));
    }
    this._backup.context = this._context;
    slot.replaceWith(this._backup);
  }

  _render() {
    const t = this._t;
    if (!this._data) {
      this._frame(this._failed
        ? `<div class="panel"><p>${esc(t.failed)}</p><button class="primary" id="retry">${esc(t.retry)}</button></div>`
        : `<p class="muted" role="status">${esc(t.loading)}</p>`);
      this.shadowRoot.querySelector("#retry")?.addEventListener("click", () => this._load());
      return;
    }
    // A redraw must not lose the place of someone using the keyboard, or what is being typed.
    const active = this.shadowRoot.activeElement;
    const focus = active && (active.id ? `#${active.id}` : active.dataset.person ? `[data-person="${active.dataset.person}"][data-look="${active.dataset.look}"]` : active.dataset.value ? `[data-key="${active.dataset.key}"][data-value="${active.dataset.value}"]` : active.dataset.key ? `[data-key="${active.dataset.key}"]` : null);
    const typed = this.shadowRoot.querySelector("#query")?.value;
    if (typed !== undefined && this._note !== "saved") this._query = typed;
    const { can_edit, choices, units_in_use } = this._data;
    this._locked = can_edit && !this._busy ? "" : "disabled";
    const auto = (unit) => `${t.auto} (${unit})`;
    this._frame(`
      <p class="muted intro">${esc(t.intro)}</p>
      ${can_edit ? "" : `<p class="warn">${esc(t.only_admin)}</p>`}
      <div class="grid">
        <div class="col">${this._placeSection()}${can_edit ? this._peopleSection() : ""}</div>
        <div class="col">
          <section class="panel"><h3><ha-icon icon="mdi:translate"></ha-icon>${esc(t.language)}</h3>
            ${this._segments("language", t.language, Object.entries(LANGUAGES))}
            <p class="muted">${esc(t.language_help)}</p></section>
          <section class="panel"><h3><ha-icon icon="mdi:thermometer"></ha-icon>${esc(t.units)}</h3>
            <span class="label">${esc(t.temperature)}</span>
            ${this._segments("temperature_unit", t.temperature, [["auto", this._value("temperature_unit") === "auto" && !("temperature_unit" in this._changes) ? auto(`°${units_in_use.temperature}`) : t.auto], ["celsius", "Celsius"], ["fahrenheit", "Fahrenheit"]])}
            <span class="label">${esc(t.rain)}</span>
            ${this._segments("rain_unit", t.rain, [["auto", this._value("rain_unit") === "auto" && !("rain_unit" in this._changes) ? auto(units_in_use.rain === "in" ? t.inch : "mm") : t.auto], ["mm", "mm"], ["inch", t.inch]])}
            <span class="label">${esc(t.weight)}</span>
            ${this._segments("weight_unit", t.weight, [["auto", this._value("weight_unit") === "auto" && !("weight_unit" in this._changes) ? auto(units_in_use.weight) : t.auto], ["kilo", t.kilo], ["pound", t.pound]])}
            <p class="muted">${esc(t.auto_help)}</p></section>
          <section class="panel"><h3><ha-icon icon="mdi:weather-partly-cloudy"></ha-icon>${esc(t.weather)}</h3>
            <label for="weather_entity">${esc(t.weather_entity)}</label>
            ${this._select("weather_entity", [...(this._value("weather_entity") ? [] : [["", "–"]]), ...choices.weather.map(({ id, name }) => [id, name])])}
            <p class="muted">${esc(t.weather_help)}</p></section>
        </div>
        <div class="col"><section class="panel"><h3><ha-icon icon="mdi:bell-outline"></ha-icon>${esc(t.notifications)}</h3>
          <label for="notify_service">${esc(t.notify_service)}</label>
          ${this._select("notify_service", [["", t.nobody], ...choices.notify.map((id) => [id, id.replace("notify.", "").replace(/^mobile_app_/, "").replaceAll("_", " ")])])}
          ${choices.email.length ? `<label for="notify_email">${esc(t.notify_email)}</label>
          ${this._select("notify_email", [["", t.no_email], ...choices.email.map((id) => [id, id.replace("notify.", "").replaceAll("_", " ")])])}
          <p class="muted">${esc(t.email_help)}</p>` : `<p class="muted">${esc(t.email_missing)} <a href="${EMAIL_URL}" target="_blank" rel="noopener">${esc(t.email_how)}</a></p>`}
          <label for="notify_time">${esc(t.notify_time)}</label>
          <input type="time" id="notify_time" data-key="notify_time" value="${esc(this._value("notify_time"))}" ${this._sends ? this._locked : "disabled"}>
          <div class="switches">${NOTIFY.map((key) => this._switch(key)).join("")}</div>
          ${this._value("notify_weekly") ? `<p class="muted">${esc(t.weekly_help)}</p>` : ""}</section>
          ${can_edit ? `<div id="backup"></div>` : ""}
          ${can_edit ? `<p><a href="${SETTINGS_URL}">${esc(t.more)}</a></p>` : ""}</div>
      </div>
      <div id="bar"></div>`);
    this._mountBackup();
    this._wire();
    this._renderBar();
    if (focus) this.shadowRoot.querySelector(focus)?.focus({ preventScroll: true });
  }

  // The bar with the save button; on its own, so that it can appear while someone is typing a time.
  _renderBar() {
    const t = this._t;
    const dirty = Object.keys(this._changes).length > 0;
    const bar = this.shadowRoot.querySelector("#bar");
    if (!dirty && !this._busy && !this._note) return void (bar.innerHTML = "");
    bar.innerHTML = `<div class="bar ${this._note}" role="status">${this._busy ? `<span>${esc(t.saving)}</span>` : dirty
      ? `${this._note === "save_failed" ? `<span>${esc(t.save_failed)}</span>` : ""}<button class="link" id="cancel">${esc(t.cancel)}</button><button class="primary" id="save">${esc(t.save)}</button>`
      : `<span>✓ ${esc(t.saved)}</span>`}</div>`;
    bar.querySelector("#save")?.addEventListener("click", () => this._save());
    bar.querySelector("#cancel")?.addEventListener("click", () => {
      this._changes = {};
      this._found = null;
      this._note = "";
      this._render();
    });
  }

  _wire() {
    const root = this.shadowRoot;
    root.querySelectorAll("button[data-key]").forEach((el) => el.addEventListener("click", () => this._set(el.dataset.key, el.dataset.value)));
    root.querySelectorAll("[data-person]").forEach((el) => el.addEventListener("click", () => this._choosePerson(el.dataset.person, el.dataset.look === "true")));
    root.querySelectorAll("select, input[type=checkbox]").forEach((el) =>
      el.addEventListener("change", () => this._set(el.dataset.key, el.type === "checkbox" ? el.checked : el.value || null))
    );
    // Without a redraw: that would take the hours or minutes from under the keyboard.
    root.querySelector("#notify_time").addEventListener("input", (ev) => {
      const { value } = ev.target;
      if (value && value !== this._data.values.notify_time) this._changes.notify_time = value;
      else delete this._changes.notify_time;
      const shown = root.querySelector("#save");
      this._note = "";
      if (!shown || !Object.keys(this._changes).length) this._renderBar();
    });
    root.querySelector("#search")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this._search(root.querySelector("#query").value);
    });
    root.querySelectorAll("[data-place]").forEach((el) => el.addEventListener("click", () => this._set("place", this._found.places[Number(el.dataset.place)])));
    root.querySelector("#home")?.addEventListener("click", () => this._set("place", "home"));
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: #8b957c; --field: #fff; }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --field: #20241b; color-scheme: dark; }
  * { box-sizing: border-box; }
  .preferences { color: var(--text); container-type: inline-size; }
  .grid { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
  .col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
  @container (min-width: 700px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @container (min-width: 1100px) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .panel { background: var(--surface); border-radius: 18px; padding: 16px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
  h3, p { margin: 0; }
  h3 { font-size: 1.1rem; display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
  h3 ha-icon { color: var(--green); }
  p { line-height: 1.45; }
  .muted, small { color: var(--muted); }
  .muted { font-size: 0.88rem; }
  .intro { font-size: 1rem; margin-bottom: 12px; }
  label, .label { font-weight: 600; font-size: 0.92rem; }
  select, input[type=search], input[type=time] { font: inherit; color: var(--text); background: var(--field); border: 1px solid var(--line); border-radius: 12px; padding: 0 12px; height: 44px; width: 100%; min-width: 0; }
  button { font: inherit; color: inherit; cursor: pointer; border: none; background: none; }
  button:disabled, select:disabled, input:disabled { cursor: default; opacity: 0.6; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  a { color: var(--green-dark); }
  #search { display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; gap: 8px; }
  .plain, .primary { border-radius: 12px; min-height: 44px; padding: 0 18px; font-weight: 700; }
  .plain { background: var(--soft); color: var(--green-dark); }
  .primary { background: var(--green); color: #fff; }
  :host([dark]) .primary { color: #15200f; }
  .link { color: var(--green-dark); text-decoration: underline; padding: 8px 0; text-align: left; align-self: flex-start; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { background: var(--soft); color: var(--green-dark); border-radius: 999px; padding: 9px 14px; font-size: 0.92rem; text-align: left; }
  .chip[aria-pressed="true"] { background: var(--green); color: #fff; }
  :host([dark]) .chip[aria-pressed="true"] { color: #15200f; }
  .new { background: var(--soft); border-radius: 12px; padding: 9px 13px; font-weight: 600; }
  .segments { display: flex; flex-wrap: wrap; gap: 6px; }
  .segments.even { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); }
  .segments button { flex: 1 1 auto; min-height: 42px; padding: 6px 10px; border-radius: 12px; border: 1px solid var(--line); font-size: 0.95rem; }
  @media (max-width: 480px) { .segments:not(.even) { gap: 4px; } .segments:not(.even) button { padding: 6px 4px; font-size: 0.86rem; } }
  .segments [aria-pressed="true"] { background: var(--green); border-color: var(--green); color: #fff; font-weight: 700; }
  :host([dark]) .segments [aria-pressed="true"] { color: #15200f; }
  .people { list-style: none; margin: 0; padding: 0; }
  .people li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 8px 0; min-height: 44px; }
  .people li + li { border-top: 1px solid var(--soft); }
  .people small { display: block; }
  .people .segments { flex-wrap: nowrap; }
  .switches { display: flex; flex-direction: column; margin-top: 4px; }
  .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; font-weight: 400; font-size: 1rem; cursor: pointer; }
  .switch.off { color: var(--muted); cursor: default; }
  .switch input { appearance: none; flex: none; width: 46px; height: 26px; margin: 0; border-radius: 999px; background: var(--line); position: relative; cursor: inherit; transition: background 0.15s; }
  .switch input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
  .switch input:checked { background: var(--green); }
  .switch input:checked::after { transform: translateX(20px); }
  .warn { background: #fdf0c8; color: #5c4400; border-radius: 12px; padding: 9px 13px; }
  .preferences > .warn { margin-bottom: 14px; }
  #bar { position: sticky; bottom: 12px; z-index: 1; margin-top: 14px; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 6px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 10px 14px; box-shadow: 0 6px 20px rgba(40,50,25,0.22); }
  .bar span { margin-right: auto; font-weight: 600; }
  .bar.saved { background: var(--soft); color: var(--green-dark); border-color: transparent; }
  .bar .link { align-self: center; }
`;

if (!customElements.get("moestuin-preferences")) customElements.define("moestuin-preferences", MoestuinPreferences);
