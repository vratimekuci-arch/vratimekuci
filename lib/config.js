// Sve što ćeš verovatno menjati je ovde, na jednom mestu.

export const REGULAR_PRICE = 1190;   // redovna cena priveska (precrtana)
export const PROMO_PRICE = 990;      // promo cena koja se trenutno naplaćuje (3D štampa je podrazumevana, nema posebne "gravirane" opcije)
export const SHIPPING = 250;         // interno se i dalje računa u ukupnu cenu, ali se ne prikazuje posebno na sajtu

// PROMENI OVO — email na koji kupci mogu da pišu pitanja.
export const CONTACT_EMAIL = "vratimekuci@gmail.com";

// Mejlovi o skeniranju rade tek kad su na Vercelu RESEND_API_KEY i NOTIFY_FROM, a domen potvrđen u Resendu.
// Dok je false, forma ih ne nudi, a nalazač lokaciju šalje SMS-om.
export const NOTIFY_ENABLED = false;

// Datum poslednje izmene uslova i politike privatnosti. Promeni kad menjaš te tekstove.
export const LEGAL_UPDATED = "2026-12-22";

export const ORDER_STATUSES = ["Nova", "Odštampano", "Poslato", "Naplaćeno"];
