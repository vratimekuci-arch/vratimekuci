// Dozvoljava slova (uključujući ćčšđž), razmake, crtice i apostrofe — za imena/gradove.
export function lettersOnly(value) {
  return value.replace(/[^\p{L}\s'-]/gu, "");
}

// Dozvoljava samo cifre — za telefone i poštanski broj.
export function digitsOnly(value) {
  return value.replace(/[^0-9]/g, "");
}

// Uz pozivni broj države nema početne nule: +381 0641234567 → 641234567 (inače poziv ne radi).
// Italija (+39) je izuzetak, tamo je nula deo broja.
export function withoutTrunkZero(country, phone) {
  return country === "+39" ? phone : phone.replace(/^0+/, "");
}

// Dozvoljava cifre i jednu decimalnu tačku (zarez se pretvara u tačku) — za mere u mm, npr. 3.5.
export function decimalOnly(value) {
  const cleaned = value.replace(",", ".").replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  return parts.length > 1 ? parts[0] + "." + parts.slice(1).join("").slice(0, 1) : cleaned;
}

// Stroža provera mejla: tačno jedan @, domena sa tačkom, nastavak od bar 2 slova, bez dvostrukih tačaka.
export function isValidEmail(value) {
  const e = String(value || "").trim();
  if (e.length < 6 || e.length > 200) return false;
  if (e.includes("..")) return false;
  return /^[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/.test(e);
}

const KNOWN_DOMAINS = [
  "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "live.com",
  "mail.com", "gmx.com", "gmx.net", "yahoo.rs", "mts.rs", "ptt.rs", "eunet.rs",
  "protonmail.com", "proton.me", "msn.com", "aol.com", "me.com", "yandex.com", "mail.ru",
];
const TYPO_TARGETS = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "live.com"];

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

// Ako je domena skoro isti kao poznata (npr. gmial.com, gmail.con), vraća ispravljen mejl; inače null.
export function suggestEmail(value) {
  const e = String(value || "").trim().toLowerCase();
  if (!isValidEmail(e)) return null;
  const [user, domain] = e.split("@");
  if (KNOWN_DOMAINS.includes(domain)) return null;
  for (const target of TYPO_TARGETS) {
    if (editDistance(domain, target) <= 2) return `${user}@${target}`;
  }
  return null;
}
