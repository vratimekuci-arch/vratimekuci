// Uvek tačno 6 znakova (a-z, 0-9): tako QR ostaje najmanji, a server zna šta da prihvati.
export const SLUG = /^[a-z0-9]{6}$/;

export function makeSlug() {
  const abc = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
}
