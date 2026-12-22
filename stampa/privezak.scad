// Vrati Me Kući: privezak sa QR kodom. Sve mere su u milimetrima.
// Štampa: licem nagore, promena boje na visini "debljina_priveska".

/* ===== 1. MENJAŠ ZA SVAKU NARUDŽBINU ===== */
naziv_fajla  = "awe3li-Crni.svg"; // SVG iz admin panela, u istom folderu kao skripta
tip_priveska = 1;                 // 1 = klizač na ogrlicu, 2 = klasičan sa alkicom
prikazi_ime  = false;             // true = sa imenom, false = samo QR kod
ime_psa      = "Žuća";
slot_sirina  = 25;                // širina ogrlice iz narudžbine (samo za tip 1)
razrez       = 3.0;               // kosi otvor za ubacivanje: debljina trake + oko 0.5

/* ===== 2. MENJAŠ RETKO ===== */
debljina_priveska = 3.0;
visina_reljefa    = 0.6;
slot_debljina     = 4.0;          // koliko debela traka staje u prorez
zazor             = 0.5;          // da traka lakše klizi
qr                = 31.5;         // 25 kockica x 1.26 mm = po 3 linije dizne 0.4
visina_slova      = 5.0;          // dugačka imena se sama smanjuju
tiha_zona         = 3.0;          // prazno oko QR koda, ne smanjuj
zid               = 4.0;          // materijal oko proreza
ivica_imena       = 2.0;          // od imena do donje ivice
zakosenje         = 0.4;          // oborene ivice, u koracima od 0.2 (visina sloja)
font_teksta       = "Arial:style=Bold";
$fn               = 60;

/* ===== 3. RAČUNA SE SAMO ===== */
klizac = tip_priveska == 1;
slot_v = slot_sirina + zazor;
slot_d = slot_debljina + zazor;

// Širina slova je procenjena (0.9 visine), pa se dugačka imena smanjuju da stanu.
tekst = min(visina_slova, (qr + 2 * tiha_zona - 2) / (max(1, len(ime_psa)) * 0.9));
// 1.6 = kvačica iznad slova (Ž) + rep ispod slova (g, j)
donji_deo = prikazi_ime ? tiha_zona + tekst * 1.6 + ivica_imena : tiha_zona;

sadrzaj = tiha_zona + qr + donji_deo;
sirina  = qr + 2 * tiha_zona + (klizac ? 2 * (slot_d + zid) : 0);
duzina  = klizac ? max(sadrzaj, slot_v + 2 * zid) : sadrzaj;

qr_y    = sadrzaj / 2 - tiha_zona - qr / 2;
tekst_y = -sadrzaj / 2 + ivica_imena + tekst * 0.3; // linija na kojoj stoje slova

echo(str("Pločica: ", sirina, " x ", duzina, " mm"));
if (prikazi_ime && tekst < 3) echo("PAŽNJA: ime je dugačko, slova su sitna za štampu.");

/* ===== 4. OBLIK ===== */
module prorez() {
    hull() for (s = [-1, 1])
        translate([sirina/2 - zid - slot_d/2, s * (slot_v - slot_d)/2]) circle(d = slot_d);
    // Kos je da traka, koja u prorezu stoji uspravno, ne može sama da izađe.
    translate([sirina/2 - zid/2, 0]) rotate(45)
        square([(zid + razrez) * 1.42, razrez], center = true);
}

module oblik() {
    // Ovaj par offset-a zaobljuje oštre uglove kod kosog otvora.
    offset(r = 0.8) offset(delta = -0.8) difference() {
        union() {
            offset(r = 2.5) square([sirina - 5, duzina - 5], center = true);
            if (!klizac) hull() {
                translate([0, duzina/2 + 3]) circle(r = 5.25);
                translate([0, duzina/2 - 1]) square([14, 2], center = true);
            }
        }
        if (klizac) { prorez(); mirror([1, 0]) prorez(); }
        else translate([0, duzina/2 + 3]) circle(r = 2.25);
    }
}

module plocica() {
    for (i = [0 : round(zakosenje / 0.2)])
        translate([0, 0, i * 0.2])
            linear_extrude(height = debljina_priveska - i * 0.4)
                offset(delta = i * 0.2 - zakosenje) oblik();
}

module reljef() {
    // Ulazi 0.01 u pločicu da STL bude jedno telo.
    translate([0, 0, debljina_priveska - 0.01])
    linear_extrude(height = visina_reljefa + 0.01) {
        // Offset razdvaja kockice koje se dodiruju samo uglom (inače STL ima grešku).
        translate([0, qr_y]) offset(r = 0.1) offset(delta = -0.1)
            resize([qr, qr]) import(naziv_fajla, center = true);
        if (prikazi_ime) translate([0, tekst_y])
            text(ime_psa, size = tekst, halign = "center", font = font_teksta);
    }
}

color("white") plocica();
color("black") reljef();
