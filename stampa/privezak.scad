// Vrati Me Kući: privezak sa QR kodom. Sve mere su u milimetrima.
// Štampa se LICEM NAGORE, bez potpore: žuto telo + crni QR u ravni sa površinom (AMS).

/* ===== 1. MENJAŠ ZA SVAKU NARUDŽBINU ===== */
naziv_fajla  = "awe3li-Crni.svg"; // SVG iz admin panela, u istom folderu kao skripta
tip_priveska = 1;                 // 1 = klizač na ogrlicu, 2 = alkica
slot_sirina  = 25;                // širina ogrlice iz narudžbine (samo za klizač)
prikazi_ime  = true;              // true = sa imenom, false = samo QR kod
ime_psa      = "Žuća";
velicina     = "auto";            // "auto", "mala" (mačke i mali psi) ili "standardna"

deo          = 0;                 // 0 = pregled, 1 = žuti STL, 2 = crni STL

/* ===== 2. MENJAŠ SAMO AKO PROBA POKAŽE DA TREBA ===== */
// Debljina trake se procenjuje iz širine: 10 mm -> 1.7, 25 mm -> 2.75, 40 mm -> 3.8.
// Ako znaš tačnu debljinu, upiši je umesto formule.
debljina_trake = min(4.5, 1 + slot_sirina * 0.07);
razrez         = debljina_trake + 0.3;  // kosi otvor: teško ulazi = povećaj, ispada = smanji
font_teksta    = "Arial:style=Bold";
$fn            = 24;                   // veće samo usporava, razlika je ispod 0.04 mm

/* ===== 3. RAČUNA SE SAMO ===== */
klizac = tip_priveska == 1;
mala   = velicina == "mala" || (velicina == "auto" && klizac && slot_sirina <= 15);

qr        = mala ? 25  : 31.5;    // manje od 25 se slabije čita
rub       = mala ? 2.5 : 3;       // prazno oko QR koda
debljina  = mala ? 2.4 : 3;
slova     = mala ? 4.2 : 5;
rupa      = mala ? 4   : 4.5;     // rupa za alkicu
zid_rupe  = mala ? 3   : 3.5;
sloj      = 0.2;                  // visina sloja u Bambu Studiju
zakosenje = 0.6;                  // oborene ivice; tolika je i dubina crnog

lice   = qr + 2 * rub;
slot_v = slot_sirina + 1;                       // prorez, po širini trake
slot_d = debljina_trake + 1.2;                  // prorez, po debljini trake
zid    = min(6, 2.6 + slot_sirina * 0.075);     // šira ogrlica = jači zid

// Širina slova je procenjena (0.9 visine), pa se dugačka imena smanjuju da stanu.
tekst   = min(slova, (lice - 4) / (max(1, len(ime_psa)) * 0.9));
// 1.6 = kvačica iznad slova (Ž) + rep ispod slova (g, j)
sadrzaj = lice + (prikazi_ime ? tekst * 1.6 + 2 : 0);
sirina  = lice + (klizac ? 2 * (slot_d + zid) : 0);
visina  = klizac ? max(sadrzaj, slot_v + 2 * zid) : sadrzaj;
qr_y    = sadrzaj / 2 - rub - qr / 2;
tekst_y = -sadrzaj / 2 + 2 + tekst * 0.3;       // linija na kojoj stoje slova

echo(str(mala ? "MALA " : "STANDARDNA ", sirina, " x ", visina + (klizac ? 0 : rupa + zid_rupe), " mm"));
if (prikazi_ime && tekst < 3) echo("PAŽNJA: ime je dugačko, slova su sitna za štampu.");

/* ===== 4. OBLIK ===== */
module ploca(s, v, r) { offset(r = r) square([s - 2 * r, v - 2 * r], center = true); }

module prorez() {
    translate([sirina/2 - zid - slot_d/2, 0]) ploca(slot_d, slot_v, 1);
    // Kos je da traka, koja u prorezu stoji uspravno, ne može sama da izađe.
    translate([sirina/2 - zid/2, 0]) rotate(45)
        square([(zid + razrez) * 1.42, razrez], center = true);
}

module oblik() {
    if (klizac)
        // Par offset-a zaobljuje oštre vrhove kod kosog otvora.
        offset(r = 0.6) offset(delta = -0.6) difference() {
            ploca(sirina, visina, 4);
            prorez();
            mirror([1, 0]) prorez();
        }
    else difference() {
        // Krov kućice: nema uglova za zapinjanje, a rupa ima jak zid.
        hull() {
            ploca(sirina, visina, 4);
            translate([0, visina/2 + rupa/2]) circle(d = rupa + 2 * zid_rupe);
        }
        translate([0, visina/2 + rupa/2]) circle(d = rupa);
    }
}

// Ogledalo je namerno: model se crta licem nadole, pa se na kraju fajla okreće licem nagore.
module crno_2d() {
    mirror([1, 0]) {
        // Offset razdvaja kockice koje se dodiruju samo uglom (inače STL ima grešku).
        translate([0, qr_y]) offset(delta = -0.02)
            resize([qr, qr]) import(naziv_fajla, center = true);
        if (prikazi_ime) translate([0, tekst_y])
            text(ime_psa, size = tekst, halign = "center", font = font_teksta, $fn = 16);
    }
}

module crno() { linear_extrude(height = zakosenje) crno_2d(); }

module uvucen(koliko) { offset(delta = -koliko) oblik(); }

module zuto() {
    // Lice sa urezanim crnim, pa stepenice po ivici. Crno se seče samo jednom, inače F6 traje minutima.
    linear_extrude(height = zakosenje) difference() { uvucen(zakosenje); crno_2d(); }
    for (z = [sloj : sloj : zakosenje - sloj/2])
        translate([0, 0, z]) linear_extrude(height = zakosenje - z)
            difference() { uvucen(zakosenje - z); uvucen(zakosenje - z + sloj); }
    translate([0, 0, zakosenje]) linear_extrude(height = debljina - 2 * zakosenje) oblik();
    for (z = [0 : sloj : zakosenje - sloj/2])
        translate([0, 0, debljina - zakosenje + z]) linear_extrude(height = sloj) uvucen(z + sloj);
}

// Licem nagore: proba 23.12.2026. je pokazala da je QR tako oštriji nego uz glatku ploču.
translate([0, 0, debljina]) rotate([0, 180, 0]) {
    if (deo != 2) color("gold") zuto();
    if (deo != 1) color([0.1, 0.1, 0.1]) crno();
}
