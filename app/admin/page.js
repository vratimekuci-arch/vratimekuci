import { supabaseAdmin } from "@/lib/supabase-admin";
import StatusSelect from "./StatusSelect";
import CopyButton from "./CopyButton";

// KLJUČNO: bez ovoga Next.js statički keširao ovu stranicu (renderovao je JEDNOM na build-u
// i nikad je više ne osvežavao), pa nove narudžbine nisu bile vidljive dok se ponovo ne deploy-uje.
// Isti domen koji koriste sitemap.js/robots.js — postavi NEXT_PUBLIC_SITE_URL u Vercelu
// kad dobiješ pravi domen, pa će i ovaj link automatski biti tačan.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://vratimekuci.com";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Isti nazivi kao promenljiva "velicina" u stampa/privezak.scad; starije narudžbine je nemaju.
const ringSize = (o) => (o.attachment_type === "strap" ? null : { S: "mala", M: "standardna" }[o.slot_size]);

export default async function AdminPage() {
  const db = supabaseAdmin();

  const { data: orders } = await db
    .from("orders")
    .select("*, pets(*, owner_addresses(*))")
    .order("created_at", { ascending: false });

  const petIds = (orders || []).map((o) => o.pets?.id).filter(Boolean);
  const { data: scans } = petIds.length
    ? await db.from("scan_events").select("pet_id, created_at, lat, lng, accuracy_m, location_at").in("pet_id", petIds)
    : { data: [] };

  // Sabijamo skeniranja u obično mapiranje: pet_id -> { count, last }
  const scanStats = {};
  for (const s of scans || []) {
    if (!scanStats[s.pet_id]) scanStats[s.pet_id] = { count: 0, last: null, locations: 0, lastLoc: null };
    scanStats[s.pet_id].count += 1;
    if (s.lat != null) {
      scanStats[s.pet_id].locations += 1;
      const cur = scanStats[s.pet_id].lastLoc;
      if (!cur || s.location_at > cur.at) scanStats[s.pet_id].lastLoc = { lat: s.lat, lng: s.lng, acc: s.accuracy_m, at: s.location_at };
    }
    if (!scanStats[s.pet_id].last || s.created_at > scanStats[s.pet_id].last) {
      scanStats[s.pet_id].last = s.created_at;
    }
  }

  return (
    <div>
      <div className="nav">
        <a className="brand" href="/"><img src="/logo.png" alt="Vrati Me Kući" className="brandlogo" /> Vrati Me Kući — Admin</a>
        <form action="/admin/logout" method="post"><button className="ghost" style={{ padding: "8px 14px" }}>Odjava</button></form>
      </div>

      <div className="panel" style={{ marginTop: 28, maxWidth: 1200 }}>
        <div className="panelhead"><h2>Narudžbine ({orders?.length || 0})</h2></div>
        <table className="ordertable">
          <thead>
            <tr>
              <th>Datum</th><th>Ljubimac</th><th>Vlasnik i kontakt</th><th>Adresa dostave</th>
              <th>Napomene</th><th>Pričvršćivanje/Prikaz</th><th>Cena</th><th>Skeniranja</th><th>Status</th><th>QR</th>
            </tr>
          </thead>
          <tbody>
            {orders?.map((o) => {
              const pet = o.pets;
              const addr = pet?.owner_addresses?.[0];
              return (
                <tr key={o.id}>
                  <td>{new Date(o.created_at).toLocaleDateString("sr-RS")}</td>
                  <td>
                    <strong>{pet?.pet_name}</strong><br />
                    <span style={{ opacity: 0.5, fontSize: 11 }}>/p/{pet?.slug}</span><br />
                    <span style={{ fontSize: 11, color: pet?.page_mode === "roaming" ? "var(--teal)" : "var(--rust)" }}>
                      {pet?.page_mode === "roaming" ? "Ne kontaktirati (slobodan)" : "Kontakt uključen"}
                    </span>
                    {pet?.notify_scan && (
                      <>
                        <br />
                        <span style={{ fontSize: 11, opacity: 0.7 }}>🔔 obaveštenja: {pet.notify_email}</span>
                      </>
                    )}
                  </td>
                  <td>
                    {pet?.owner_name && <div>{pet.owner_name}</div>}
                    <a href={`tel:${pet?.phone1_country}${pet?.phone1}`} style={{ color: "var(--brass)" }}>
                      {pet?.phone1_country} {pet?.phone1}
                    </a>
                    {pet?.phone2 && <div><a href={`tel:${pet.phone2_country}${pet.phone2}`} style={{ color: "var(--brass)" }}>{pet.phone2_country} {pet.phone2}</a></div>}
                    {addr?.contact_email && <div style={{ fontSize: 12, opacity: 0.7 }}>{addr.contact_email}</div>}
                  </td>
                  <td>
                    {addr ? (
                      <>
                        {addr.street}<br />
                        {addr.postal_code} {addr.city}{addr.municipality ? `, ${addr.municipality}` : ""}<br />
                        {addr.country}<br />
                        <a href={`tel:${addr.contact_phone}`} style={{ color: "var(--brass)", fontSize: 12 }}>{addr.contact_phone}</a>
                      </>
                    ) : "—"}
                  </td>
                  <td style={{ maxWidth: 180 }}>{pet?.notes || "—"}</td>
                  <td>
                    {o.attachment_type === "strap" ? "Traka za navlačenje" : "Alkica"}<br />
                    <span style={{ fontSize: 11, opacity: 0.6 }}>
                      {o.show_name_on_tag === false ? "Samo QR" : "Sa imenom"}
                    </span>
                    {ringSize(o) && (
                      <>
                        <br />
                        <span style={{ fontSize: 11, opacity: 0.6 }}>Veličina: {ringSize(o)}</span>
                      </>
                    )}
                    {o.attachment_type === "strap" && o.slot_width_mm && (
                      <>
                        <br />
                        <span style={{ fontSize: 11, opacity: 0.6 }}>
                          Širina ogrlice: {o.slot_width_mm}mm
                        </span>
                      </>
                    )}
                  </td>
                  <td>{o.price} din</td>
                  <td>
                    {(() => {
                      const stat = scanStats[pet?.id];
                      if (!stat) return <span style={{ opacity: 0.4 }}>0</span>;
                      return (
                        <>
                          <strong>{stat.count}×</strong><br />
                          <span style={{ fontSize: 11, opacity: 0.55 }}>
                            poslednje: {new Date(stat.last).toLocaleString("sr-RS")}
                          </span>
                          {stat.lastLoc && (
                            <>
                              <br />
                              <a
                                href={`https://www.google.com/maps?q=${stat.lastLoc.lat},${stat.lastLoc.lng}`}
                                target="_blank" rel="noreferrer" className="svglink"
                              >
                                📍 lokacija ({stat.locations}×){stat.lastLoc.acc != null ? ` ±${stat.lastLoc.acc}m` : ""}
                              </a>
                            </>
                          )}
                        </>
                      );
                    })()}
                  </td>
                  <td><StatusSelect orderId={o.id} current={o.status} /></td>
                  <td>
                    <a className="svglink" href={`/api/qr/${pet?.slug}`} target="_blank" rel="noreferrer">
                      Preuzmi SVG ↓
                    </a>
                    <br />
                    <CopyButton text={`${SITE_URL}/p/${pet?.slug}`} label="Kopiraj link" copiedLabel="Link kopiran ✓" />
                    <br />
                    <CopyButton
                      text={[
                        `Link: ${SITE_URL}/p/${pet?.slug}`, // čita ga stampa/napravi-stl.command
                        `Ljubimac: ${pet?.pet_name}`,
                        pet?.notify_scan ? `Obaveštenja o skeniranju: ${pet.notify_email}` : null,
                        pet?.owner_name ? `Vlasnik: ${pet.owner_name}` : null,
                        `Telefon: ${pet?.phone1_country} ${pet?.phone1}`,
                        pet?.phone2 ? `Telefon 2: ${pet.phone2_country} ${pet.phone2}` : null,
                        addr ? `Adresa: ${addr.street}, ${addr.postal_code} ${addr.city}${addr.municipality ? ", " + addr.municipality : ""}, ${addr.country}` : null,
                        addr?.contact_phone ? `Telefon za kurira: ${addr.contact_phone}` : null,
                        addr?.contact_email ? `Email: ${addr.contact_email}` : null,
                        pet?.notes ? `Napomene: ${pet.notes}` : null,
                        `Pričvršćivanje: ${o.attachment_type === "strap" ? "Traka za navlačenje" : "Alkica"}`,
                        o.attachment_type === "strap" && o.slot_width_mm
                          ? `Širina ogrlice: ${o.slot_width_mm}mm`
                          : null,
                        ringSize(o) ? `Veličina: ${ringSize(o)}` : null,
                        `Prikaz: ${o.show_name_on_tag === false ? "Samo QR" : "Sa imenom"}`,
                        `Cena: ${o.price} din`,
                      ].filter(Boolean).join("\n")}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
