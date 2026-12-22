import QRCode from "qrcode";

// QR za štampu kao čist SVG (jedan <path>). Koriste ga /api/qr/[slug] i stampa/napravi-stl.command,
// pa je odštampan kod uvek isti kao onaj iz panela.
export function qrSvg(link) {
  // Bez "https://" — kraći tekst znači manje kockica.
  let text = link.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  // VELIKA SLOVA: QR tada koristi "alphanumeric" režim koji je gušći od običnog teksta,
  // pa 6-slovni slug staje u mali QR (25x25, verzija 2) i sa jakom ispravkom grešaka. Stranica /p/[slug]
  // zato slug poredi malim slovima. Domen je neosetljiv na velika slova.
  const upper = text.toUpperCase();
  if (/^[0-9A-Z $%*+\-./:]+$/.test(upper)) text = upper;

  // Nivo ispravke grešaka "Q" (~25%): privezak se grebe i prlja, a mora i tada da se čita.
  const qr = QRCode.create(text, { errorCorrectionLevel: "Q" });
  const size = qr.modules.size;
  const get = (row, col) => qr.modules.get(row, col);

  let d = "";
  for (let row = 0; row < size; row++) {
    let col = 0;
    while (col < size) {
      if (get(row, col)) {
        const runStart = col;
        while (col < size && get(row, col)) col++;
        const runLen = col - runStart;
        d += `M${runStart} ${row}h${runLen}v1h${-runLen}z`;
      } else {
        col++;
      }
    }
  }

  // Bez <rect>, bez <image>, bez teksta.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><path d="${d}"/></svg>`;
}
