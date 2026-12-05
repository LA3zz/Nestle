/* NAQAA case engine: finds the lightest case or shrink pack for N units, checks weight and pallet fit,
 * and compares pack counts. Sizes in mm, masses in g unless named kg. */

/* Corrugated board grades: areal weight = liners + 1.3 x fluting (105 g/m2; 1.45 for C flute).
 * maxKg = contents the case can carry (GWP board grade guide, "B or E 125: 4-6 kg", "BC 125: 10-15 kg",
 * "BC 300: 40-45 kg"; the 200 grades are interpolated). */
const BOARD = [
  { id: "E125", name: "E flute, 125 g liners", gsm: 387, t: 1.5, maxKg: 4 },
  { id: "B150", name: "B flute, 150 g liners", gsm: 437, t: 3, maxKg: 6 },
  { id: "C200", name: "C flute, 200 g liners", gsm: 552, t: 4, maxKg: 10 },
  { id: "BC125", name: "BC double wall, 125 g liners", gsm: 664, t: 6.5, maxKg: 15 },
  { id: "BC200", name: "BC double wall, 200 g liners", gsm: 889, t: 6.5, maxKg: 25 },
  { id: "BC300", name: "BC double wall, 300 g liners", gsm: 1189, t: 7, maxKg: 45 },
];
/* LDPE shrink film: g/m2 = microns x 0.92 (density). Load limits are indicative. */
const FILM = [
  { id: "F40", name: "40 µm shrink film", gsm: 37, t: 0.04, maxKg: 6 },
  { id: "F50", name: "50 µm shrink film", gsm: 46, t: 0.05, maxKg: 10 },
  { id: "F60", name: "60 µm shrink film", gsm: 55, t: 0.06, maxKg: 15 },
  { id: "F80", name: "80 µm shrink film", gsm: 74, t: 0.08, maxKg: 25 },
];
const LIFT_LIMIT_KG = 23; // OSHA example: 50 lb suggested limit for manual lifting
const MAX_SIDE = 600; // longest case side a shelf filler can handle (NAQAA rule of thumb)
const SHELF = { W: 400, D: 450, H: 300 }; // display box must fit one shelf facing (NAQAA rule of thumb)
const PALLET = { L: 1200, W: 1000, H: 1350 }; // ISO 1200 x 1000 pallet, 1.5 m total height
const MIN_CASE_GAP = 1; // mm per side
const COMPARE_COUNTS = [6, 10, 12, 16, 20, 24, 30, 36, 40, 48, 60];

const pickGrade = (list, kg) => list.find((g) => g.maxKg >= kg) || null;

function factorTriples(n) {
  const out = [];
  for (let a = 1; a <= n; a++) if (n % a === 0) for (let b = 1; b <= n / a; b++) if ((n / a) % b === 0) out.push([a, b, n / a / b]);
  return out;
}

/* Unit footprints in each allowed orientation: [x, y(up), z] plus a perm code for the 3D view. */
function orientations(unit) {
  if (unit.round) return [{ d: [unit.L, unit.H, unit.W], perm: "LHW" }];
  const { L, W, H } = unit;
  const all = [
    { d: [L, H, W], perm: "LHW" }, { d: [L, W, H], perm: "LWH" }, { d: [H, L, W], perm: "HLW" },
    { d: [W, H, L], perm: "WHL" }, { d: [W, L, H], perm: "WLH" }, { d: [H, W, L], perm: "HWL" },
  ];
  const seen = new Set();
  return all.filter((o) => { const k = o.d.join("x"); if (seen.has(k)) return false; seen.add(k); return true; });
}

/* Mass of one pack for a given grid. */
function packFor(unit, n, format, gap, o, grid) {
  const [nx, ny, nz] = grid;
  const kg = (unit.g * n) / 1000;
  const inner = [nx * o.d[0] + 2 * gap, ny * o.d[1] + 2 * gap, nz * o.d[2] + 2 * gap];
  const res = { n, format, grid, perm: o.perm, unitD: o.d, contentsKg: kg, parts: [] };
  if (format === "display" || format === "carton") {
    const grade = pickGrade(BOARD, kg);
    if (!grade) return null;
    const t = grade.t;
    const [x, y, z] = inner.map((v) => v + 2 * t);
    const Lc = Math.max(x, z), Wc = Math.min(x, z);
    let area = (2 * (Lc + Wc) + 35) * (y + Wc); // regular slotted case blank
    if (format === "display") area *= 1.06; // tear-off front and perforations
    res.parts.push({ mat: "corrugated", name: grade.name, g: (area / 1e6) * grade.gsm, area });
    res.grade = grade;
    res.outer = [x, y, z];
  } else {
    const film = pickGrade(FILM, kg);
    if (!film) return null;
    const [x, y, z] = inner;
    const Lf = Math.max(x, z), Wf = Math.min(x, z);
    const filmArea = (2 * (Wf + y) + 60) * (Lf + 0.7 * Math.min(Wf, y));
    res.parts.push({ mat: "ldpe", name: film.name, g: (filmArea / 1e6) * film.gsm, area: filmArea });
    res.grade = film;
    let trayH = 0;
    if (format === "shrinktray") {
      const tb = kg > 10 ? BOARD[1] : BOARD[0];
      trayH = Math.min(50, 0.3 * y);
      const trayArea = (x + 2 * trayH) * (z + 2 * trayH);
      res.parts.push({ mat: "corrugated", name: "Tray, " + tb.name, g: (trayArea / 1e6) * tb.gsm, area: trayArea });
      res.tray = { h: trayH, grade: tb };
    }
    res.outer = [x, y, z];
  }
  res.g = res.parts.reduce((s, p) => s + p.g, 0);
  res.perUnit = res.g / n;
  res.grossKg = kg + res.g / 1000;
  res.mainMat = res.parts.slice().sort((a, b) => b.g - a.g)[0].mat;
  res.flags = [];
  if (res.grossKg > LIFT_LIMIT_KG) res.flags.push("heavy");
  if (Math.max(...res.outer) > MAX_SIDE) res.flags.push("long");
  if (format === "display" && (Math.max(res.outer[0], res.outer[2]) > SHELF.W || Math.min(res.outer[0], res.outer[2]) > SHELF.D || res.outer[1] > SHELF.H)) res.flags.push("shelf");
  res.ok = res.flags.length === 0;
  res.pallet = palletFit(res.outer);
  return res;
}

function palletFit(outer) {
  const [x, y, z] = outer;
  const a = Math.floor(PALLET.L / x) * Math.floor(PALLET.W / z);
  const b = Math.floor(PALLET.L / z) * Math.floor(PALLET.W / x);
  const perLayer = Math.max(a, b), layers = Math.floor(PALLET.H / y);
  const cases = perLayer * layers;
  return { perLayer, layers, cases, fill: (cases * x * y * z) / (PALLET.L * PALLET.W * PALLET.H) };
}

/* Best (lightest) pack for n units in a format. Bottles stay upright, at most 2 layers in a case and 1 in film. */
function bestPack(unit, n, format, gap) {
  n = Math.max(1, Math.round(n));
  if (FORMATS[format].rigidOnly && !unit.round) return null;
  let best = null;
  for (const o of orientations(unit)) {
    for (const grid of factorTriples(n)) {
      if (unit.round && grid[1] > 1) continue; // bottles stand in one layer
      if (format === "display" && grid[1] > 4) continue; // shoppers take from the front
      const r = packFor(unit, n, format, gap, o, grid);
      if (!r) continue;
      const [x, y, z] = r.outer, foot = Math.max(x, z);
      if (y > 1.3 * foot || foot > 4 * Math.min(x, z)) continue; // no towers or sticks: they topple on a pallet
      const score = r.g * (r.ok ? 1 : 1.5);
      if (!best || score < best._score) { best = r; best._score = score; }
    }
  }
  return best;
}

/* Today vs NAQAA, with a lever-by-lever change in packaging per unit. */
function optimiseCase(input) {
  const unit = { L: input.L, W: input.W, H: input.H, g: input.g, round: !!ROUND[input.template] };
  const today = bestPack(unit, input.todayN, input.todayFormat, input.gap);
  const steps = [];
  let last = today;
  const step = (label, detail, r) => {
    if (!r || !last) return;
    const d = last.perUnit - r.perUnit;
    if (Math.abs(d) > 0.005) steps.push({ label, detail, saved: d });
    last = r;
  };
  const tight = bestPack(unit, input.todayN, input.todayFormat, MIN_CASE_GAP);
  if (input.gap > MIN_CASE_GAP) step("Right-size the case", `Cut the space around the units from ${input.gap} mm to ${MIN_CASE_GAP} mm per side`, tight);
  else last = tight;
  if (input.format !== input.todayFormat) step(`Switch to ${FORMATS[input.format].short.toLowerCase()}`, `${FORMATS[input.todayFormat].name} → ${FORMATS[input.format].name}`, bestPack(unit, input.todayN, input.format, MIN_CASE_GAP));
  const naqaa = bestPack(unit, input.n, input.format, MIN_CASE_GAP);
  if (input.n !== input.todayN) step(`${input.n} per pack instead of ${input.todayN}`, input.n > input.todayN ? "One pack's board or film is shared by more units" : "Fewer units share each pack, so each unit carries more packaging", naqaa);
  return { unit, today, naqaa, steps };
}

/* Packaging per unit for a range of counts, so the user can see where the minimum is. */
function compareCounts(input, extra = []) {
  const unit = { L: input.L, W: input.W, H: input.H, g: input.g, round: !!ROUND[input.template] };
  const counts = [...new Set([...COMPARE_COUNTS, ...extra])].filter((n) => n > 0 && n <= 200).sort((a, b) => a - b);
  return counts.map((n) => ({ n, r: bestPack(unit, n, input.format, MIN_CASE_GAP) })).filter((x) => x.r);
}

function bestCount(rows) {
  const ok = rows.filter((x) => x.r.ok);
  return (ok.length ? ok : rows).slice().sort((a, b) => a.r.perUnit - b.r.perUnit)[0];
}

/* Savings for one calculator row. savedG is grams of pack material saved per unit. */
function rowSavings(row, country) {
  const m = MATERIALS[row.material];
  const cur = COUNTRIES.find((c) => c.code === country);
  const kgUnit = row.savedG / 1000;
  const perUnit = { kg: kgUnit, money: kgUnit * m.price * cur.perUsd, co2: kgUnit * m.co2 };
  const mul = (k) => ({ kg: perUnit.kg * k, money: perUnit.money * k, co2: perUnit.co2 * k });
  return { perUnit, perMonth: mul(row.volume), perYear: mul(row.volume * 12) };
}
