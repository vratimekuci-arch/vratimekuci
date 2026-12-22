import Link from "next/link";
import { MapPin, Phone, ScanLine } from "lucide-react";
import { ORDER_STATUSES } from "@/lib/config";
import { mapsLink } from "@/lib/maps";
import StatusSelect from "./StatusSelect";
import CopyButton from "./CopyButton";

// Isti domen koji koriste sitemap.js/robots.js — postavi NEXT_PUBLIC_SITE_URL u Vercelu
// kad dobiješ pravi domen, pa će i ovaj link automatski biti tačan.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://vratimekuci.com";

// Isti nazivi kao promenljiva "velicina" u stampa/privezak.scad; starije narudžbine je nemaju.
const ringSize = (o) => (o.attachment_type === "strap" ? null : { S: "mala", M: "standardna" }[o.slot_size]);

// Vercel radi po UTC vremenu, pa se zona navodi izričito.
const when = (d) => new Date(d).toLocaleString("sr-RS", { timeZone: "Europe/Belgrade", dateStyle: "medium", timeStyle: "short" });

const fullAddress = (a) => `${a.street}, ${a.postal_code} ${a.city}${a.municipality ? `, ${a.municipality}` : ""}, ${a.country}`;

// Sabijamo skeniranja u obično mapiranje: pet_id -> { count, last, locations, lastLoc }
function scanStats(scans) {
  const stats = {};
  for (const s of scans) {
    const stat = (stats[s.pet_id] ||= { count: 0, last: null, locations: 0, lastLoc: null });
    stat.count += 1;
    if (!stat.last || s.created_at > stat.last) stat.last = s.created_at;
    if (s.lat != null) {
      stat.locations += 1;
      if (!stat.lastLoc || s.location_at > stat.lastLoc.location_at) stat.lastLoc = s;
    }
  }
  return stats;
}

// Ove redove čita i stampa/napravi-stl.command, pa nazive menjaj na oba mesta.
function copyText(o, pet, addr) {
  return [
    `Link: ${SITE_URL}/p/${pet?.slug}`,
    `Ljubimac: ${pet?.pet_name}`,
    pet?.notify_scan ? `Obaveštenja o skeniranju: ${pet.notify_email}` : null,
    pet?.owner_name ? `Vlasnik: ${pet.owner_name}` : null,
    `Telefon: ${pet?.phone1_country} ${pet?.phone1}`,
    pet?.phone2 ? `Telefon 2: ${pet.phone2_country} ${pet.phone2}` : null,
    addr ? `Adresa: ${fullAddress(addr)}` : null,
    addr?.contact_phone ? `Telefon za kurira: ${addr.contact_phone}` : null,
    addr?.contact_email ? `Email: ${addr.contact_email}` : null,
    pet?.notes ? `Napomene: ${pet.notes}` : null,
    `Pričvršćivanje: ${o.attachment_type === "strap" ? "Traka za navlačenje" : "Alkica"}`,
    o.attachment_type === "strap" && o.slot_width_mm ? `Širina ogrlice: ${o.slot_width_mm}mm` : null,
    ringSize(o) ? `Veličina: ${ringSize(o)}` : null,
    `Prikaz: ${o.show_name_on_tag === false ? "Samo QR" : "Sa imenom"}`,
    `Cena: ${o.price} din`,
  ].filter(Boolean).join("\n");
}

function OrderCard({ order: o, stat }) {
  const pet = o.pets;
  const addr = pet?.owner_addresses?.[0];
  const phone = `${pet?.phone1_country}${pet?.phone1}`;

  return (
    <article className="orderCard">
      <header className="orderCardHead">
        <div>
          <h2>{pet?.pet_name}</h2>
          <p className="orderMeta">{when(o.created_at)}</p>
        </div>
        <strong className="orderPrice">{o.price} din</strong>
      </header>

      <ul className="orderTags" aria-label="Privezak">
        <li>{o.attachment_type === "strap" ? "Traka za navlačenje" : "Alkica"}</li>
        {ringSize(o) && <li>Veličina: {ringSize(o)}</li>}
        {o.attachment_type === "strap" && o.slot_width_mm && <li>Ogrlica {o.slot_width_mm} mm</li>}
        <li>{o.show_name_on_tag === false ? "Samo QR" : "Sa imenom"}</li>
      </ul>

      <dl className="orderInfo">
        <div>
          <dt>Kupac</dt>
          <dd>
            {pet?.owner_name && <div>{pet.owner_name}</div>}
            <a href={`tel:${phone}`}><Phone size={15} aria-hidden="true" /> {pet?.phone1_country} {pet?.phone1}</a>
            {pet?.phone2 && <a href={`tel:${pet.phone2_country}${pet.phone2}`}><Phone size={15} aria-hidden="true" /> {pet.phone2_country} {pet.phone2}</a>}
            {addr?.contact_email && <div>{addr.contact_email}</div>}
          </dd>
        </div>
        <div>
          <dt>Dostava</dt>
          <dd>
            {addr ? (
              <>
                <div>{fullAddress(addr)}</div>
                {addr.contact_phone && addr.contact_phone !== phone && (
                  <a href={`tel:${addr.contact_phone}`}><Phone size={15} aria-hidden="true" /> {addr.contact_phone} (kurir)</a>
                )}
              </>
            ) : "—"}
          </dd>
        </div>
        {pet?.notes && <div><dt>Napomena</dt><dd>{pet.notes}</dd></div>}
        <div>
          <dt>Stranica</dt>
          <dd>
            {/* Običan tekst, ne link: otvaranje stranice bi se upisalo kao skeniranje. */}
            <div>/p/{pet?.slug}{pet?.page_mode === "roaming" && " · slobodno šeta"}</div>
            <div className="orderScan">
              <ScanLine size={15} aria-hidden="true" /> {stat ? `${stat.count}×, poslednje ${when(stat.last)}` : "još nije skenirano"}
            </div>
            {stat?.lastLoc && (
              <a href={mapsLink(stat.lastLoc.lat, stat.lastLoc.lng)} target="_blank" rel="noreferrer">
                <MapPin size={15} aria-hidden="true" /> lokacija ({stat.locations}×){stat.lastLoc.accuracy_m != null ? ` ±${stat.lastLoc.accuracy_m} m` : ""}
              </a>
            )}
            {pet?.notify_scan && <div>Obaveštenja: {pet.notify_email}</div>}
          </dd>
        </div>
      </dl>

      <div className="orderTools">
        <CopyButton text={copyText(o, pet, addr)} />
        <CopyButton text={`${SITE_URL}/p/${pet?.slug}`} label="Kopiraj link" copiedLabel="Link kopiran ✓" />
        <a className="orderTool" href={`/api/qr/${pet?.slug}`} target="_blank" rel="noreferrer">Preuzmi QR</a>
      </div>

      <StatusSelect orderId={o.id} current={o.status} />
    </article>
  );
}

export default function OrdersView({ orders, scans, failed, filter }) {
  const stats = scanStats(scans);
  const shown = filter === "sve" ? orders : orders.filter((o) => o.status === filter);
  const tabs = [
    ...ORDER_STATUSES.map((s) => ({ key: s, label: s, count: orders.filter((o) => o.status === s).length })),
    { key: "sve", label: "Sve", count: orders.length },
  ];

  return (
    <div>
      <div className="nav">
        <a className="brand" href="/"><img src="/logo.png" alt="Vrati Me Kući" className="brandlogo" /> Admin</a>
        <form action="/admin/logout" method="post"><button className="ghost adminLogout">Odjava</button></form>
      </div>

      <main className="adminMain">
        <h1>Narudžbine</h1>
        <nav className="adminTabs" aria-label="Status narudžbina">
          {tabs.map((x) => (
            <Link key={x.key} href={`/admin?status=${encodeURIComponent(x.key)}`} className="adminTab" aria-current={x.key === filter ? "page" : undefined}>
              {x.label} <span>{x.count}</span>
            </Link>
          ))}
        </nav>

        {failed && <div className="error" role="alert">Narudžbine nisu učitane. Osveži stranicu.</div>}
        {!failed && shown.length === 0 && <p className="adminEmpty">Ovde trenutno nema narudžbina.</p>}
        <div className="orderGrid">
          {shown.map((o) => <OrderCard key={o.id} order={o} stat={stats[o.pets?.id]} />)}
        </div>
      </main>
    </div>
  );
}
