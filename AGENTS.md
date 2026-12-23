# Vrati Me Kući — vodič za AI agenta (Antigravity / bilo koji kodni asistent)

Čitaj ovo pre bilo kakve izmene. Vlasnik projekta (Đorđe) komunicira na **srpskom** — odgovaraj na srpskom, ali kod i imena promenljivih ostaju na engleskom/postojećem stilu. Komentari u kodu su na srpskom, drži taj stil.

## Šta je projekat
Web sajt koji prodaje **3D štampane privesak sa QR kodom za ljubimce**. Kupac popuni formu (podaci o ljubimcu + adresa za dostavu), vlasnik sajta (admin) vidi narudžbinu, preuzme QR kod, odštampa privezak i pošalje ga. Kad neko pronađe ljubimca i skenira QR, otvara se javna stranica `/p/[slug]` sa kontaktom vlasnika. Plaćanje je **isključivo pouzećem** (nema online plaćanja, nema kartica).

## Stack
- **Next.js 14** (App Router, JavaScript — NE TypeScript), React 18
- **Supabase** (Postgres + Auth), paketi `@supabase/supabase-js` i `@supabase/ssr`
- **Vercel** hosting, **GitHub** repo (deploy je automatski na svaki commit)
- `qrcode` (generisanje SVG QR-a), `lucide-react` (ikone)
- **Resend** (mejl obaveštenja, preko običnog `fetch`, bez paketa)
- Bez Tailwind-a: stilovi su u `app/globals.css`. Alias `@/` = koren projekta (`jsconfig.json`).
- Nema testova ni lint konfiguracije. Provera: `npm run build`.

## Pokretanje lokalno
```
npm install
cp .env.local.example .env.local   # upiši prave vrednosti
npm run dev                         # http://localhost:3000
```

## Environment promenljive (Vercel → Settings → Environment Variables; lokalno `.env.local`)
| Ime | Namena |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon/publishable ključ (sme u browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | **tajni** ključ, pun pristup bazi, SAMO na serveru |
| `ADMIN_EMAILS` | mejlovi (odvojeni zarezom) kojima je dozvoljen `/admin` |
| `NEXT_PUBLIC_SITE_URL` | `https://vratimekuci.com` (sitemap, QR, meta) |
| `RESEND_API_KEY`, `NOTIFY_FROM` | opciono: mejl obaveštenja o skeniranju |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | opciono: Telegram poruka adminu za svaku novu narudžbinu (token je **tajni**) |
| `ADMIN_NOTIFY_EMAIL` | opciono: skrivena kopija svakog obaveštenja adminu |

Nakon promene env promenljive u Vercelu obavezan je **Redeploy**. Bez Supabase promenljivih narudžbina puca sa 500.

## Struktura
```
app/
  layout.js                 root layout (LanguageProvider)
  (site)/                   marketinške stranice, dele <Nav/> + <Footer/>
    page.js + HomeClient.js   početna
    naruci/OrderClient.js     FORMA ZA NARUDŽBINU (najvažnija stranica, veliki client component)
    kako-radi, galerija, faq, kontakt, privacy, terms
  admin/                    panel: page.js (čita bazu), OrdersView.js (tabovi po statusu + kartice), login/, logout/, StatusSelect, CopyButton
  p/[slug]/page.js          JAVNA stranica koja se otvara skeniranjem QR-a (slug "demo" je trajni demo, ne ide u bazu)
  api/
    create-order/route.js   POST: validira, upisuje pets + owner_addresses + orders, šalje Telegram adminu
    orders/[id]/status/     PATCH: admin menja status narudžbine
    qr/[slug]/route.js      GET: SVG QR (samo admin)
    scan/ping/route.js      POST: beleži skeniranje (scan_events) + mejl vlasniku (max 1 na 10 min)
    scan/location/route.js  POST: nalazač dobrovoljno šalje GPS → upis + mejl sa Google Maps linkom
components/                 UI komponente (ShareLocation.js = dugme za slanje lokacije nalazača)
lib/
  config.js                 CENE (REGULAR_PRICE, PROMO_PRICE, SHIPPING), CONTACT_EMAIL — menjaj ovde
  i18n.js                   SVI tekstovi, 5 jezika (sr, en, ru, zh, de) + LanguageProvider/useT
  validators.js             lettersOnly/digitsOnly/decimalOnly, isValidEmail, suggestEmail
  countries.js              pozivni brojevi
  notify.js                 sendEmail (Resend), sendTelegram (nova narudžbina), belgradeTime
  maps.js                   mapsLink (Google Maps link, server i klijent)
  qr-svg.mjs                SVG QR-a za štampu (koriste ga /api/qr i stampa/napravi-stl.command)
  slug.js                   generisanje slug-a za /p/[slug]
  supabase-admin.js         service-role klijent + isAdminEmail()
  supabase-server.js / supabase-browser.js   klijenti sa cookie sesijom
middleware.js               štiti /admin* (osim /admin/login): mora prijava + email u ADMIN_EMAILS;
                            i preusmerava /P/ABC123 (QR je velikim slovima) na /p/abc123 — bez toga stranac posle skeniranja vidi srpski umesto svog jezika
supabase_schema.sql         kompletna šema, idempotentna
fix-schema-cache.sql        samo "notify pgrst, 'reload schema';" + kolone, za grešku "schema cache"
stampa/privezak.scad       OpenSCAD skripta za STL priveska (nije deo sajta): lice nagore, žuto telo + crni QR (AMS), dve veličine
stampa/napravi-stl.command  dupli klik na Macu: čita "Kopiraj podatke" iz panela, pravi jedan dvobojni 3MF u stampa/gotovo/ (nije u gitu) i otvara ga u Bambu Studiju
```

## Tok podataka
1. **Narudžbina:** `OrderClient` → `POST /api/create-order` → server (service role) upisuje `pets` (javni profil, `slug`), `owner_addresses` (privatna adresa), `orders` (status, cena; `total` je generisana kolona = price + shipping).
2. **Admin:** `/admin` čita `orders → pets → owner_addresses` + `scan_events`, menja status, preuzima QR (`/api/qr/[slug]`).
3. **Skeniranje:** `/p/[slug]` (server komponenta, javna) prikazuje samo ono što vlasnik dozvoljava (`show_phone1`, `show_phone2`, `show_notes`, `show_address_public`, `page_mode`). Nalazač dugmetom uzima GPS i dobija gotovu SMS poruku sa mapom za vlasnika. Kad je `NOTIFY_ENABLED = true` (`lib/config.js`; tek kad Resend radi) i vlasnik uključi `notify_scan`, umesto toga ide mejl: `/api/scan/ping` i `/api/scan/location`.

## Baza (Supabase)
Tabele: `pets`, `owner_addresses`, `orders`, `scan_events`. RLS je uključen na svima:
- **Nijedna tabela nema javne policy-je** (ni `pets`: tu su i sakriveni telefoni i mejlovi) — pristup ISKLJUČIVO preko service role na serveru. Nikad ih ne čitaj iz browsera i nikad ne izlaži service role ključ.
- Pravilo za šemu: **svaka izmena = novi `alter table ... add column if not exists` na kraj `supabase_schema.sql`** (idempotentno, sme se pokretati više puta), pa `notify pgrst, 'reload schema';`. Vlasnik pokreće ceo fajl u Supabase SQL Editor-u.

## Konvencije (poštuj)
- **Svaki novi tekst vidljiv korisniku ide u `lib/i18n.js` za SVIH 5 jezika** (sr, en, ru, zh, de). Nikad hardkodovan tekst u JSX-u.
- Sajt je podrazumevano na srpskom; samo `/p/[slug]` prati jezik telefona. Ručno izabran jezik ima prednost (`LanguageProvider`).
- Cene i kontakt email se menjaju samo u `lib/config.js`.
- Validacija je **dvostruka**: u `OrderClient.js` (UX) i u `app/api/create-order/route.js` (bezbednost). Menjaš jedno → promeni i drugo.
- Telefoni: država (`+381`) i broj se čuvaju odvojeno u formi; samo cifre (`digitsOnly`).
- Privatni podaci (adresa kupca, `owner_addresses`) se nikad ne prikazuju na javnoj stranici osim ako `show_address_public`.
- Admin rute moraju da provere prijavu (middleware + `isAdminEmail`); API rute za admina ponovo proveravaju sesiju.
- Greške API ruta vraćaju JSON `{ error: "..." }` (create-order ima try/catch koji garantuje JSON).
- Ne dodavati nove zavisnosti bez potrebe; vlasnik ubacuje kod preko GitHub upload-a u browseru, pa projekat mora da ostane jednostavan i da prolazi `npm run build`.

## Deploy
Vlasnik otpremi fajlove na GitHub (Add file → Upload files, unutar foldera `vrati-me-kuci`) → Vercel sam pravi deploy. Posle izmene SQL-a ručno pokrenuti `supabase_schema.sql`. Posle izmene env promenljivih: Redeploy.

## Dizajn (v5+, decembar 2026) — poštuj pri svakoj izmeni frontenda
- **Telefon je prioritet.** Svaku izmenu prvo proveri na 375 px, pa tek onda na računaru.
- Svetla tema: krem podloga `--bg`, crni obrisi (2px `--ink`), žuta boja priveska `--yellow` (privezak je žut, pa ide na tamnu ili svetlu podlogu, ne na žutu), zeleno `--green` za "Pozovi", "tvrda" senka `--shadow` / `--shadow-lg`. Sve boje su promenljive u vrhu `app/globals.css`. Stara imena (`--brass`, `--panel`...) postoje samo radi kompatibilnosti.
- Fontovi idu preko `next/font` u `app/layout.js` (Inter + Bricolage Grotesque), ne preko CSS @import. Slike idu preko `next/image` (Vercel šalje WebP).
- CSS je u slojevima na kraju `globals.css` (v6 prodajni elementi, v7 telefon). Novi stilovi za telefon idu u `@media(max-width:640px)` ili `820px`.
- Početna (`HomeClient.js`) ide ovim redom: hero sa mini telefonom "Ovo vidi nalazač" → traka → LostSection (bez/sa priveskom) → StepsSection → cena sa "Uštedi" → GuaranteeSection → Kako radi → Galerija → Pitanja → crni završni poziv.
- Forma: na računaru `.orderlayout` (forma + žuti `.orderaside` sa strane); na telefonu kompaktan aside i lepljivo dugme "Poruči".
- Forma ima tri celine: 1 Privezak, 2 Kontakt za nalazača, 3 Adresa za dostavu, pa pregled narudžbine sa cenom.
- Veličina priveska: klizač je dobija iz širine ogrlice, a za alkicu kupac bira veličinu ljubimca (`orders.slot_size`: S = mala, M = standardna).
- `owner_name` je puno ime za kurira; `/p/[slug]` prikazuje samo prvo ime. Početna nula u telefonu se skida (`withoutTrunkZero`).
- Na telefonu je meni ☰ u `components/Nav.js`.
- **Bez izmišljenih recenzija, brojača kupaca i lažne hitnosti.** Tvrdnje na sajtu moraju da odgovaraju stvarnim uslovima (pouzeće, besplatna zamena QR-a, bez pretplate).
- QR se pravi lokalno (`components/QrImg.js`, paket `qrcode`), nikad preko spoljnog servisa.
- Skenirana stranica `/p/[slug]`: tekst se prikazuje na jeziku telefona (`components/ScanCard.js`). Server klijentu šalje SAMO polja koja je vlasnik dozvolio.
- Pre `npm run build` zaustavi `npm run dev`, jer dele `.next` folder.

## Poznato / ideje za dalje
- Dodati prave fotografije u `public/images/gallery/` (1.jpg, 2.jpg, 3.jpg) i prave utiske kupaca kad postoje.
- Dostavu naplaćuje kurir pri uručenju i iznos zavisi od službe. Na sajtu se NE piše iznos; samo „+ dostava” uz cenu na kraju forme.
- Mejl obaveštenje sa lokacijom nema ograničenje učestalosti (ping ima 1 na 10 min) — može se dodati.
- Mejl pri narudžbini se ne potvrđuje probnim mejlom (samo stroga provera formata + predlog za greške u kucanju).
- SMS/Viber obaveštenja su namerno odbačena (plaća se po poruci); ostaje samo mejl.
- Resend traži potvrđen domen `vratimekuci.com` (DNS zapisi) da bi mejlovi stizali.
- GPS nalazača se ne može uzeti automatski: pregledač traži dozvolu i nalazač mora sam da pritisne dugme.
