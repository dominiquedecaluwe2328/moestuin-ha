// What to tell someone when Home Assistant refuses or something breaks.
//
// The text in an error itself is English and meant for the log. When it names one of our own messages, that message
// is shown in the language of the user; otherwise a plain "it did not work".
// Part of Harvestino for Home Assistant (AGPL-3.0-only).

const TEXTS = {
  nl: { failed: "Dat is niet gelukt. Probeer het opnieuw." },
  en: { failed: "That did not work. Please try again." },
  fr: { failed: "Cela n'a pas fonctionné. Veuillez réessayer." },
  de: { failed: "Das hat nicht geklappt. Bitte versuche es noch einmal." },
  it: { failed: "Non ha funzionato. Riprova." },
  pl: { failed: "Nie udało się. Spróbuj ponownie." },
  pt: { failed: "Não funcionou. Tente de novo." },
  es: { failed: "No ha funcionado. Inténtalo de nuevo." },
  gl: { failed: "Non funcionou. Téntao de novo." },
};

/** The text to show for an error. `failed` is what the screen itself says when there is nothing better. */
export async function errorText(hass, err, language, failed) {
  if (err?.code === "plus_needed") return err.message; // already in the language of the garden
  const { translation_key: key, translation_domain: domain, translation_placeholders: placeholders } = err || {};
  if (key && domain === "moestuin") {
    try {
      const localize = await hass.loadBackendTranslation("exceptions", domain);
      const text = localize(`component.${domain}.exceptions.${key}.message`, placeholders || undefined);
      if (text) return text;
    } catch (error) {
      console.debug("Harvestino: no text for this error", error);
    }
  }
  return failed || (TEXTS[language] || TEXTS.en).failed;
}
