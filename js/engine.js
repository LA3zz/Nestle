/* NAQAA optimisation engine: geometric pack model + lever-by-lever optimiser. */

const MIN_GAP = { box: 2, tube: 2, bottle: 2, pouch: 3 };

function isRound(L, W) {
  return Math.abs(L - W) < 1;
}

/* Mass model for one pack. Dimensions in mm, areal weight in g/m2. */
function packModel(p) {
  const fill = FILLINGS[p.filling] || FILLINGS.none;
  const g = p.gap + fill.gap;
  const a = p.L + 2 * g;
  const b = p.W + 2 * g;
  const c = p.H + 2 * g;
  let area = 0; // mm2
  let outer;

  if (p.shape === "box") {
    const top = a * b;
    const walls = 2 * c * (a + b);
    if (p.closure === "one") {
      // tuck-end carton: body + top/bottom + ~half-panel flaps + glue flap
      area = 2 * top + walls + top + 15 * c;
    } else if (p.closure === "lid") {
      area = top + walls + top + 0.4 * walls; // base + telescoping lid
    } else {
      area = top + walls + top + 0.4 * walls + top + 0.25 * walls; // + insert tray
    }
    outer = { kind: "box", a, b, c };
  } else if (p.shape === "tube" || p.shape === "bottle") {
    const d = isRound(p.L, p.W) ? Math.max(a, b) : Math.sqrt(a * a + b * b);
    const end = (Math.PI * d * d) / 4;
    const side = Math.PI * d * c;
    if (p.closure === "one") area = side + 2 * end;
    else if (p.closure === "lid") area = side + end + end + Math.PI * d * 15;
    else area = side + end + end + Math.PI * d * 15 + end; // + inner seal / insert
    if (p.shape === "bottle") area *= 1.08; // shoulder and neck
    outer = { kind: "round", d, c };
  } else {
    // flow-wrap / pouch: fin seal 8 mm each side, end seals 12 mm
    const circ = 2 * (b + c) + 16;
    const len = a + 24;
    area = circ * len;
    outer = { kind: "pouch", a: len, b: b + 8, c };
  }

  const packG = (area / 1e6) * p.areal;

  // filling mass
  let fillG = 0;
  if (fill.density) {
    const outerVol = outer.kind === "round" ? (Math.PI * outer.d * outer.d * outer.c) / 4 : a * b * c;
    const voidVol = Math.max(0, outerVol - p.L * p.W * p.H) / 1e9; // m3
    fillG = voidVol * fill.density * 1000;
  } else if (fill.areal) {
    fillG = ((2 * a * b) / 1e6) * fill.areal;
  }

  return { area, packG, fillG, totalG: packG + fillG, outer, gap: g };
}

function feasibleShapes(materialKey, form) {
  const m = MATERIALS[materialKey];
  return m.shapes.filter((s) => {
    if (form === "liquid") return s === "bottle" || s === "pouch" || (s === "box" && materialKey === "liquidcarton");
    if (form === "powder") return s !== "pouch" || materialKey === "laminate" || materialKey === "monopp";
    return true;
  });
}

function simplerClosure(shape, closure) {
  if (shape === "pouch") return "one";
  if (closure === "multi") return "lid"; // drop the insert
  if (closure === "lid" && shape === "box") return "one"; // tuck-end carton instead of telescoping lid
  return closure;
}

/* Builds current + optimised packs and a lever-by-lever waterfall. */
function optimise(input) {
  const m = MATERIALS[input.material];
  const base = {
    L: input.L, W: input.W, H: input.H,
    shape: input.shape, closure: input.closure, filling: input.filling,
    gap: input.curGap, areal: m.std,
  };
  const current = packModel(base);
  const levers = [];
  let spec = { ...base };
  let last = current;

  const step = (label, detail, change) => {
    const next = { ...spec, ...change };
    const res = packModel(next);
    if (res.totalG < last.totalG - 0.005) {
      levers.push({ label, detail, saved: last.totalG - res.totalG });
      spec = next;
      last = res;
    }
  };

  // 1. filling
  if (input.filling !== "none") {
    const target = input.fragile ? "pulp" : "none";
    if (target !== input.filling) {
      step("Remove void fill", input.fragile ? "Swap loose fill for a thin moulded-pulp insert" : "A tight-fit pack needs no filling", { filling: target });
    }
  }
  // 2. tight fit
  step("Right-size the pack", `Cut clearance to ${MIN_GAP[spec.shape]} mm per side`, { gap: MIN_GAP[spec.shape] });
  // 3. closure
  if (input.allowClosure) {
    const c = simplerClosure(spec.shape, spec.closure);
    if (c !== spec.closure) step("Simplify the closure", `${CLOSURES[spec.closure].name} → ${CLOSURES[c].name}`, { closure: c });
  }
  // 4. shape
  if (input.allowShape) {
    let best = null;
    for (const s of feasibleShapes(input.material, input.form)) {
      if (s === spec.shape) continue;
      const trial = { ...spec, shape: s, gap: MIN_GAP[s], closure: s === "pouch" ? "one" : spec.closure };
      const r = packModel(trial);
      if (!best || r.totalG < best.r.totalG) best = { s, trial, r };
    }
    if (best && best.r.totalG < last.totalG) {
      step("Change the shape", `${SHAPES[spec.shape].name} → ${SHAPES[best.s].name}`, best.trial);
    }
  }
  // 5. lightweight grade
  const pct = Math.round((1 - m.light / m.std) * 100);
  step("Lightweight the material", `Thinner ${m.short} grade (−${pct}% g/m², ${m.std} → ${m.light} g/m²)`, { areal: m.light });

  return { current, optimised: last, levers, specCurrent: base, specOpt: spec };
}

/* Compare every material that can hold this product, each fully optimised. */
function compareMaterials(input, country) {
  const rows = [];
  for (const key of Object.keys(MATERIALS)) {
    const shapes = feasibleShapes(key, input.form);
    if (!shapes.length) continue;
    let best = null;
    for (const s of shapes) {
      const r = optimise({ ...input, material: key, shape: s, closure: s === "pouch" ? "one" : input.closure, allowShape: false });
      if (!best || r.optimised.totalG < best.totalG) best = { ...r.optimised, shape: r.specOpt.shape };
    }
    const m = MATERIALS[key];
    rows.push({
      key, shape: best.shape, grams: best.totalG,
      co2: (best.packG * m.co2) / 1000, // kg per pack
      cost: (best.packG * m.price) / 1000, // USD per pack
      status: RECYCLING[country][key].s,
    });
  }
  return rows;
}

function bestAlternatives(materialKey, country, rows) {
  const order = { yes: 0, limited: 1, no: 2 };
  return rows
    .filter((r) => r.key !== materialKey && r.status === "yes")
    .sort((x, y) => order[x.status] - order[y.status] || x.co2 - y.co2)
    .slice(0, 3);
}

/* Savings for one calculator row. savedG is grams of pack material saved per unit. */
function rowSavings(row, country) {
  const m = MATERIALS[row.material];
  const cur = COUNTRIES.find((c) => c.code === country);
  const kgUnit = row.savedG / 1000;
  const perUnit = {
    kg: kgUnit,
    money: kgUnit * m.price * cur.perUsd,
    co2: kgUnit * m.co2,
  };
  const mul = (k) => ({ kg: perUnit.kg * k, money: perUnit.money * k, co2: perUnit.co2 * k });
  return { perUnit, perMonth: mul(row.volume), perYear: mul(row.volume * 12) };
}
