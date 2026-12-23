#!/usr/bin/env node
// U admin panelu klikni "Kopiraj podatke", pa dvaput klikni ovaj fajl.
// Iz kopiranih podataka pravi JEDAN dvobojni fajl stampa/gotovo/<kod>-<ime>.3mf i otvara ga u Bambu Studiju.
// (STL ne pamti boje, zato 3MF: žuto telo i crni QR su već obojeni, a profil izabran.)
const { execFileSync, spawn, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const OPENSCAD = [os.homedir() + "/Desktop", "/Applications", os.homedir() + "/Applications"]
  .flatMap((dir) => ["OpenSCAD-2021.01.app", "OpenSCAD.app"].map((app) => `${dir}/${app}/Contents/MacOS/OpenSCAD`))
  .find((p) => fs.existsSync(p));

const BAMBU = "/Applications/BambuStudio.app/Contents";
const PROFIL = "Vrati Me Kuci - privezak";
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

// Komandna linija Bambu Studija ne čita nasleđene ("inherits") profile, pa ih ovde spajamo u jedan.
function flatten(kind, profile) {
  const parents = [profile.inherits, ...(profile.include || [])].filter(Boolean)
    .map((name) => flatten(kind, readJson(`${BAMBU}/Resources/profiles/BBL/${kind}/${name}.json`)));
  const { include, ...own } = profile;
  return Object.assign({}, ...parents, own);
}

// Spaja oba dela u jedan objekat sa dve boje i odmah ga probno seče, da se greška vidi pre štampe.
function make3mf(tmp, parts, out) {
  const users = os.homedir() + "/Library/Application Support/BambuStudio/user";
  const profile = fs.readdirSync(users).map((u) => `${users}/${u}/process/${PROFIL}.json`).find((p) => fs.existsSync(p));
  if (!profile) throw new Error(`Ne nalazim profil "${PROFIL}" u Bambu Studiju.`);

  const save = (name, value) => {
    const p = path.join(tmp, name);
    fs.writeFileSync(p, JSON.stringify(value));
    return p;
  };
  const machine = save("machine.json", flatten("machine", { inherits: "Bambu Lab X1 Carbon 0.4 nozzle", name: "Bambu Lab X1 Carbon 0.4 nozzle", type: "machine", from: "system" }));
  // Ploča ista kao u podešavanjima Bambu Studija; bez ovoga uzima Cool Plate (35°C umesto 55°C).
  const process_ = save("process.json", { ...flatten("process", readJson(profile)), type: "process", curr_bed_type: "High Temp Plate" });
  const pla = flatten("filament", { inherits: "Bambu PLA Basic @BBL X1C", name: "Bambu PLA Basic @BBL X1C", type: "filament", from: "system" });
  const filaments = parts.map((x, i) => save(`filament${i}.json`, { ...pla, filament_colour: [x.color] }));
  const list = save("list.json", {
    plates: [{
      plate_name: "", need_arrange: true,
      objects: parts.map((x, i) => ({ path: x.stl, count: 1, filaments: [i + 1], assemble_index: [1], pos_x: [0], pos_y: [0], pos_z: [0] })),
    }],
  });

  const run = spawnSync(`${BAMBU}/MacOS/BambuStudio`, [
    "--load-settings", `${machine};${process_}`, "--load-filaments", filaments.join(";"),
    "--load-assemble-list", list, "--slice", "0", "--outputdir", tmp, "--export-3mf", "privezak.3mf",
  ], { encoding: "utf8", cwd: tmp }); // Bambu ostavlja pomoćni fajl u tekućem folderu
  const resultFile = path.join(tmp, "result.json");
  const result = fs.existsSync(resultFile) ? readJson(resultFile) : null;
  if (run.status !== 0 || result?.return_code !== 0) throw new Error(`Bambu Studio: ${result?.error_string || run.error?.message || run.stderr}`);
  fs.copyFileSync(path.join(tmp, "privezak.3mf"), out);

  const plate = result.sliced_plates[0];
  const grams = plate.filaments.reduce((sum, f) => sum + f.total_used_g, 0);
  console.log(`Štampa: oko ${Math.round(plate.total_predication / 60)} min, ${grams.toFixed(0)} g`);
}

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
  const out = path.join(__dirname, "gotovo", `${slug}-${safeName}.3mf`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "privezak-"));
  const svg = path.join(tmp, "qr.svg");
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
    const stl = path.join(tmp, `${boja}.stl`);
    const p = spawn(OPENSCAD, [...args, "-o", stl, path.join(__dirname, "privezak.scad")]);
    let log = "";
    p.stderr.on("data", (x) => (log += x));
    p.on("error", reject);
    p.on("close", (code) => (code || /WARNING|ERROR/.test(log) ? reject(new Error(`OpenSCAD (${boja}):\n${log}`)) : resolve({ stl, log })));
  });

  console.log(`Pravim privezak za: ${ime} (${slug})...`);
  const [zuti, crni] = await Promise.all([build(1, "zuto"), build(2, "crno")]);
  for (const [, line] of zuti.log.matchAll(/^ECHO: "(.+)"$/gm)) console.log(line);
  make3mf(tmp, [{ stl: zuti.stl, color: "#FFD21F" }, { stl: crni.stl, color: "#000000" }], out);
  fs.rmSync(tmp, { recursive: true });
  console.log(`Gotovo: ${out}`);
  execFileSync("open", ["-a", "BambuStudio", out]);
}

main().catch((e) => { console.error(`\nGREŠKA: ${e.message}`); process.exitCode = 1; });
