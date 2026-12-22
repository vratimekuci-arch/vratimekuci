#!/usr/bin/env node
// U admin panelu klikni "Kopiraj podatke", pa dvaput klikni ovaj fajl.
// Iz kopiranih podataka pravi QR i oba STL-a u stampa/gotovo/<kod>-<ime>/.
const { execFileSync, spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const OPENSCAD = [os.homedir() + "/Desktop", "/Applications", os.homedir() + "/Applications"]
  .flatMap((dir) => ["OpenSCAD-2021.01.app", "OpenSCAD.app"].map((app) => `${dir}/${app}/Contents/MacOS/OpenSCAD`))
  .find((p) => fs.existsSync(p));

async function main() {
  if (!OPENSCAD) throw new Error("Ne nalazim OpenSCAD na Desktopu ni u Applications.");

  const data = execFileSync("pbpaste", { encoding: "utf8", env: { ...process.env, LC_ALL: "en_US.UTF-8" } });
  const field = (name) => data.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1].trim();

  const link = field("Link");
  const slug = link?.match(/^https?:\/\/[^/]+\/p\/([a-z0-9]+)$/)?.[1];
  const ime = field("Ljubimac");
  const tip = { "Traka za navlačenje": 1, Alkica: 2 }[field("Pričvršćivanje")];
  if (!slug || !ime || !tip) throw new Error('Prvo u admin panelu klikni "Kopiraj podatke" kod narudžbine.');

  const sirina = parseFloat(field("Širina ogrlice"));
  if (tip === 1 && !(sirina >= 5 && sirina <= 100)) throw new Error("U podacima fali širina ogrlice.");

  const safeName = ime.replace(/[^\p{L}\p{N}]/gu, "") || "privezak";
  const dir = path.join(__dirname, "gotovo", `${slug}-${safeName}`);
  fs.mkdirSync(dir, { recursive: true });
  const svg = path.join(dir, `${slug}.svg`);
  const { qrSvg } = await import("../lib/qr-svg.mjs");
  fs.writeFileSync(svg, qrSvg(link));

  const vars = {
    naziv_fajla: svg,
    tip_priveska: tip,
    ...(tip === 1 && { slot_sirina: sirina }),
    prikazi_ime: field("Prikaz") !== "Samo QR",
    ime_psa: ime,
    velicina: field("Veličina") || "auto",
  };
  const build = (deo, boja) => new Promise((resolve, reject) => {
    const args = Object.entries({ ...vars, deo }).flatMap(([k, v]) => ["-D", `${k}=${JSON.stringify(v)}`]);
    const p = spawn(OPENSCAD, [...args, "-o", path.join(dir, `${safeName}-${boja}.stl`), path.join(__dirname, "privezak.scad")]);
    let log = "";
    p.stderr.on("data", (x) => (log += x));
    p.on("error", reject);
    p.on("close", (code) => (code || /WARNING|ERROR/.test(log) ? reject(new Error(`OpenSCAD (${boja}):\n${log}`)) : resolve(log)));
  });

  console.log(`Pravim STL za: ${ime} (${slug})...`);
  const [log] = await Promise.all([build(1, "zuti"), build(2, "crni")]);
  for (const [, line] of log.matchAll(/^ECHO: "(.+)"$/gm)) console.log(line);
  console.log(`Gotovo: ${dir}`);
  execFileSync("open", [dir]);
}

main().catch((e) => { console.error(`\nGREŠKA: ${e.message}`); process.exitCode = 1; });
