import { CONTACT_EMAIL } from "@/lib/config";

// Slanje mejla preko Resend-a (https://resend.com). Ako nisu postavljene
// promenljive RESEND_API_KEY i NOTIFY_FROM, ne radi ništa (sajt i dalje radi normalno).
// Opciono: ADMIN_NOTIFY_EMAIL — dobija skrivenu kopiju obaveštenja o skeniranju (BCC),
// a mejlovi o novim narudžbinama stižu direktno na tu adresu.
const TIMEOUT_MS = 5000; // Resend koji ne odgovara ne sme da drži kupca na formi
export async function sendEmail({ to, subject, text }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFY_FROM;
  if (!key || !from) return { ok: false, skipped: true };
  const admin = process.env.ADMIN_NOTIFY_EMAIL;
  const bcc = admin && admin !== to ? [admin] : undefined;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], bcc, subject, text }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error("Resend nije prihvatio mejl, status:", res.status);
    return { ok: res.ok };
  } catch (e) {
    console.error("Mejl nije poslat:", e?.name);
    return { ok: false };
  }
}

// Javlja prodavcu da je stigla narudžbina. Telefon i adresa kupca se namerno ne šalju mejlom:
// oni ostaju u bazi i vide se u adminu.
export function sendOrderEmail({ petName, isStrap, widthMm, petSize, showName, price }) {
  const name = petName.replace(/\s+/g, " ").trim();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://vratimekuci.com";
  const fit = isStrap
    ? `Traka za navlačenje, širina ogrlice ${widthMm} mm`
    : `Alkica, veličina ${petSize === "small" ? "mala" : "standardna"}`;
  return sendEmail({
    to: process.env.ADMIN_NOTIFY_EMAIL || CONTACT_EMAIL,
    subject: `Nova narudžbina: ${name}`,
    text:
      `Stigla je nova narudžbina (${belgradeTime()}).\n\n` +
      `Ljubimac: ${name}\n` +
      `Privezak: ${fit}\n` +
      `Prikaz: ${showName ? "Sa imenom" : "Samo QR"}\n` +
      `Cena: ${price} din + dostava\n\n` +
      `Kontakt i adresa kupca su u adminu: ${site}/admin\n\n— Vrati Me Kući`,
  });
}

export function belgradeTime(date = new Date()) {
  return date.toLocaleString("sr-RS", { timeZone: "Europe/Belgrade" });
}
