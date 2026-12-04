/* NAQAA UI */
(function () {
  const $ = (id) => document.getElementById(id);
  const STATUS_TEXT = { yes: "Recyclable locally", limited: "Limited local recycling", no: "Not recyclable locally" };
  const STATUS_ICON = { yes: "✅", limited: "⚠️", no: "⛔" };

  const state = {
    country: localStorage.getItem("naqaa.country") || "QA",
    result: null,
    input: null,
    rows: JSON.parse(localStorage.getItem("naqaa.rows") || "null"),
  };

  /* ---------- formatting ---------- */
  const nf = (v, d = 1) => Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const grams = (g) => (g >= 1000 ? nf(g / 1000, 2) + " kg" : nf(g, g < 10 ? 2 : 1) + " g");
  const mass = (kg) => (kg >= 1000 ? nf(kg / 1000, kg >= 100000 ? 0 : 1) + " t" : kg >= 1 ? nf(kg, kg >= 100 ? 0 : 1) + " kg" : nf(kg * 1000, 1) + " g");
  const co2 = (kg) => (kg >= 1000 ? nf(kg / 1000, kg >= 100000 ? 0 : 1) + " t CO₂e" : kg >= 1 ? nf(kg, kg >= 100 ? 0 : 1) + " kg CO₂e" : nf(kg * 1000, 1) + " g CO₂e");
  const country = () => COUNTRIES.find((c) => c.code === state.country);
  const money = (v) => {
    const c = country();
    const d = Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 1 ? 2 : 4;
    return c.currency + " " + nf(v, d);
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- setup ---------- */
  function fillSelect(sel, entries) {
    sel.innerHTML = entries.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join("");
  }

  fillSelect($("country"), COUNTRIES.map((c) => [c.code, `${c.flag}  ${c.name}`]));
  $("country").value = state.country;
  fillSelect($("preset"), PRESETS.map((p) => [p.id, p.name]));
  fillSelect($("material"), Object.entries(MATERIALS).map(([k, m]) => [k, m.name]));
  fillSelect($("filling"), Object.entries(FILLINGS).map(([k, f]) => [k, f.name]));

  function refreshShapes(keep) {
    const shapes = feasibleShapes($("material").value, $("form").value);
    const list = shapes.length ? shapes : MATERIALS[$("material").value].shapes;
    fillSelect($("shape"), list.map((s) => [s, SHAPES[s].name]));
    if (keep && list.includes(keep)) $("shape").value = keep;
  }

  function loadPreset(id) {
    const p = PRESETS.find((x) => x.id === id);
    $("pname").value = p.id === "custom" ? "My product" : p.name;
    $("L").value = p.L; $("W").value = p.W; $("H").value = p.H;
    $("form").value = p.id === "purelife" ? "liquid" : p.id === "nescafe" || p.id === "nido" || p.id === "cerelac" ? "powder" : "solid";
    $("fragile").value = p.id === "kitkat4" || p.id === "kitkatbox" ? "1" : "0";
    $("material").value = p.material;
    refreshShapes(p.shape);
    $("closure").value = p.closure;
    $("filling").value = p.filling;
    $("gap").value = p.curGap;
    $("gapv").textContent = p.curGap;
    state.presetVolume = p.volume;
  }

  function readInput() {
    return {
      name: $("pname").value.trim() || "My product",
      L: Math.max(1, +$("L").value || 1),
      W: Math.max(1, +$("W").value || 1),
      H: Math.max(1, +$("H").value || 1),
      form: $("form").value,
      fragile: $("fragile").value === "1",
      material: $("material").value,
      shape: $("shape").value,
      closure: $("shape").value === "pouch" ? "one" : $("closure").value,
      filling: $("filling").value,
      curGap: +$("gap").value,
      allowShape: $("allowShape").checked,
      allowClosure: $("allowClosure").checked,
    };
  }

  /* ---------- visual ---------- */
  function drawPack(o, x0, base, scale, color, dashed, label, sub) {
    const dash = dashed ? 'stroke-dasharray="6 5"' : "";
    const fillOp = dashed ? 0.06 : 0.18;
    let svg = "";
    let w;
    if (o.kind === "round") {
      const w0 = o.d * scale, h = o.c * scale, ry = Math.max(6, w0 * 0.18);
      w = w0;
      svg += `<path d="M${x0} ${base - h} v${h} a${w0 / 2} ${ry} 0 0 0 ${w0} 0 v${-h}" fill="${color}" fill-opacity="${fillOp}" stroke="${color}" stroke-width="2" ${dash}/>`;
      svg += `<ellipse cx="${x0 + w0 / 2}" cy="${base - h}" rx="${w0 / 2}" ry="${ry}" fill="#fff" fill-opacity="0.7" stroke="${color}" stroke-width="2" ${dash}/>`;
    } else if (o.kind === "pouch") {
      const w0 = o.a * scale, h = Math.max(o.b, o.c * 2) * scale * 0.9;
      w = w0;
      svg += `<rect x="${x0}" y="${base - h}" width="${w0}" height="${h}" rx="10" fill="${color}" fill-opacity="${fillOp}" stroke="${color}" stroke-width="2" ${dash}/>`;
      for (const sx of [x0 + 12 * scale * 0.6, x0 + w0 - 12 * scale * 0.6]) {
        svg += `<line x1="${sx}" y1="${base - h + 4}" x2="${sx}" y2="${base - 4}" stroke="${color}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
      }
    } else {
      const w0 = o.a * scale, h = o.c * scale, dpx = o.b * scale * 0.45, dpy = o.b * scale * 0.3;
      w = w0 + dpx;
      svg += `<path d="M${x0} ${base - h} l${dpx} ${-dpy} h${w0} l${-dpx} ${dpy} z" fill="#fff" fill-opacity="0.7" stroke="${color}" stroke-width="2" ${dash}/>`;
      svg += `<path d="M${x0 + w0} ${base} l${dpx} ${-dpy} v${-h} l${-dpx} ${dpy} z" fill="${color}" fill-opacity="${fillOp * 1.6}" stroke="${color}" stroke-width="2" ${dash}/>`;
      svg += `<rect x="${x0}" y="${base - h}" width="${w0}" height="${h}" fill="${color}" fill-opacity="${fillOp}" stroke="${color}" stroke-width="2" ${dash}/>`;
    }
    svg += `<text x="${x0 + w / 2}" y="${base + 40}" text-anchor="middle" font-size="14" font-weight="700" fill="${dashed ? "#5d6f67" : "#11694a"}">${label}</text>`;
    svg += `<text x="${x0 + w / 2}" y="${base + 58}" text-anchor="middle" font-size="12" fill="#5d6f67">${sub}</text>`;
    return { svg, w };
  }

  function dimText(o) {
    if (o.kind === "round") return `Ø${Math.round(o.d)} × ${Math.round(o.c)} mm`;
    if (o.kind === "pouch") return `${Math.round(o.a)} × ${Math.round(o.b)} mm film`;
    return `${Math.round(o.a)} × ${Math.round(o.b)} × ${Math.round(o.c)} mm`;
  }

  function renderViz(res) {
    const W = 760, Hh = 240, base = 160;
    const ext = (o) => (o.kind === "round" ? [o.d, o.c] : o.kind === "pouch" ? [o.a, Math.max(o.b, o.c * 2)] : [o.a + o.b * 0.45, o.c + o.b * 0.3]);
    const [cw, ch] = ext(res.current.outer), [ow, oh] = ext(res.optimised.outer);
    const scale = Math.min(250 / Math.max(cw, ow), 130 / Math.max(ch, oh));
    const a = drawPack(res.current.outer, 0, base, scale, "#7a8c84", true, `Today · ${grams(res.current.totalG)}`, dimText(res.current.outer));
    const b = drawPack(res.optimised.outer, 0, base, scale, "#168a5f", false, `NAQAA · ${grams(res.optimised.totalG)}`, dimText(res.optimised.outer));
    const gap = 120;
    const total = a.w + gap + b.w;
    const x1 = (W - total) / 2, x2 = x1 + a.w + gap;
    const A = drawPack(res.current.outer, x1, base, scale, "#7a8c84", true, `Today · ${grams(res.current.totalG)}`, dimText(res.current.outer));
    const B = drawPack(res.optimised.outer, x2, base, scale, "#168a5f", false, `NAQAA · ${grams(res.optimised.totalG)}`, dimText(res.optimised.outer));
    const ax = x1 + a.w + 25;
    $("viz").innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="xMidYMid meet">${A.svg}${B.svg}
      <path d="M${ax} ${base - 50} h${gap - 50}" stroke="#1fa971" stroke-width="3" marker-end="url(#ah)"/>
      <defs><marker id="ah" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#1fa971"/></marker></defs></svg>`;
  }

  /* ---------- optimise tab ---------- */
  function renderOptimise() {
    const input = readInput();
    const res = optimise(input);
    state.input = input;
    state.result = res;
    const saved = res.current.totalG - res.optimised.totalG;
    const pct = res.current.totalG > 0 ? (saved / res.current.totalG) * 100 : 0;
    $("r-name").textContent = input.name;
    $("r-saved-pct").textContent = nf(pct, 0);
    $("r-saved-g").textContent = grams(saved);
    $("r-cur").textContent = grams(res.current.totalG);
    $("r-opt").textContent = grams(res.optimised.totalG);
    renderViz(res);

    $("levers").innerHTML = res.levers.length
      ? res.levers.map((l, i) => `<div class="lever"><div class="n">${i + 1}</div><div class="t"><b>${esc(l.label)}</b><span>${esc(l.detail)}</span></div><div class="v">−${grams(l.saved)}</div></div>`).join("")
      : `<div class="lever none">This pack is already close to the minimum for this material. Try a different material below.</div>`;

    // recyclability
    const c = country();
    const rec = RECYCLING[c.code][input.material];
    const mat = MATERIALS[input.material];
    const rows = compareMaterials(input, c.code);
    const alts = bestAlternatives(input.material, c.code, rows);
    const card = $("recy");
    card.className = "card recy " + rec.s;
    const srcLinks = rec.src.map((k) => `<a href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].title)}</a>`).join(" · ");
    let msg;
    if (rec.s === "yes") msg = `${mat.name} has a local recycling route in ${c.name}. Put it in the <b>${esc(mat.bin)}</b> stream.`;
    else if (rec.s === "limited") msg = `${mat.name} is only partly recycled in ${c.name}. Much of it is exported or not collected, so consider a material with a local recycler.`;
    else msg = `<b>${c.name} has no local factory that recycles ${mat.short.toLowerCase()} packaging.</b> This pack will likely end up in landfill. Try changing your material.`;
    card.innerHTML = `<div class="recy-head"><div class="recy-icon">${STATUS_ICON[rec.s]}</div><div>
        <h2>${STATUS_TEXT[rec.s]} in ${c.flag} ${c.name}</h2>
        <p>${msg}</p><p class="muted small">${esc(rec.note)}</p>
        ${rec.s !== "yes" && alts.length ? `<div class="eyebrow">Suggested alternatives, recyclable in ${c.name}:</div><div class="alts">${alts.map((a) => `<button class="alt" data-mat="${a.key}"><b>${MATERIALS[a.key].icon} ${MATERIALS[a.key].short}</b><span>${grams(a.grams)} · ${co2(a.co2)} per pack</span></button>`).join("")}</div>` : ""}
        <div class="src" style="margin-top:10px">Source: ${srcLinks}</div></div></div>`;
    card.querySelectorAll(".alt").forEach((b) =>
      b.addEventListener("click", () => {
        $("material").value = b.dataset.mat;
        refreshShapes();
        renderOptimise();
        toast(`Switched to ${MATERIALS[b.dataset.mat].short}`);
      })
    );

    // material comparison
    rows.sort((x, y) => x.co2 - y.co2);
    const bestKey = (rows.find((r) => r.status === "yes") || {}).key;
    $("mtable").innerHTML =
      `<tr><th>Material</th><th>Best shape</th><th class="num">Pack weight</th><th class="num">CO₂e / pack</th><th class="num">Cost / pack</th><th>In ${esc(c.name)}</th></tr>` +
      rows.map((r) => `<tr class="${r.key === input.material ? "current" : r.key === bestKey ? "best" : ""}">
        <td>${MATERIALS[r.key].icon} ${esc(MATERIALS[r.key].name)}${r.key === input.material ? '<span class="tag">yours</span>' : ""}${r.key === bestKey && r.key !== input.material ? '<span class="tag">recommended</span>' : ""}</td>
        <td>${SHAPES[r.shape].name}</td><td class="num">${grams(r.grams)}</td><td class="num">${co2(r.co2)}</td>
        <td class="num">${money(r.cost * c.perUsd)}</td><td><span class="pill ${r.status}">${STATUS_TEXT[r.status]}</span></td></tr>`).join("");
  }

  /* ---------- calculator ---------- */
  function defaultRows() {
    return ["kitkat4", "nescafe", "purelife"].map((id) => {
      const p = PRESETS.find((x) => x.id === id);
      const r = optimise({ ...p, form: id === "purelife" ? "liquid" : id === "nescafe" ? "powder" : "solid", fragile: id === "kitkat4", allowShape: true, allowClosure: true });
      return { id: Math.random().toString(36).slice(2, 8), name: p.name, material: p.material, savedG: +(r.current.totalG - r.optimised.totalG).toFixed(2), optG: +r.optimised.totalG.toFixed(2), volume: p.volume };
    });
  }
  if (!state.rows) state.rows = defaultRows();
  const saveRows = () => localStorage.setItem("naqaa.rows", JSON.stringify(state.rows));

  function renderCalc() {
    const c = country();
    const t = $("ctable");
    t.innerHTML =
      `<tr><th>Product</th><th>Pack material</th><th class="num">Saved per unit (g)</th><th class="num">Units per month</th><th class="num">Saved per month</th><th class="num">Saved per year</th><th></th></tr>` +
      state.rows.map((r) => {
        const s = rowSavings(r, c.code);
        return `<tr data-id="${r.id}">
          <td><input type="text" data-f="name" value="${esc(r.name)}"/></td>
          <td><select data-f="material">${Object.entries(MATERIALS).map(([k, m]) => `<option value="${k}" ${k === r.material ? "selected" : ""}>${esc(m.short)}</option>`).join("")}</select></td>
          <td class="num"><input type="number" min="0" step="0.1" data-f="savedG" value="${r.savedG}"/></td>
          <td class="num"><input type="number" min="0" step="1000" data-f="volume" value="${r.volume}"/></td>
          <td class="num">${mass(s.perMonth.kg)}<br><span class="muted small">${money(s.perMonth.money)}</span></td>
          <td class="num"><b>${mass(s.perYear.kg)}</b><br><span class="muted small">${co2(s.perYear.co2)}</span></td>
          <td><button class="icon-btn" data-del="${r.id}" title="Remove">✕</button></td></tr>`;
      }).join("");

    t.querySelectorAll("input, select").forEach((el) =>
      el.addEventListener("change", () => {
        const row = state.rows.find((r) => r.id === el.closest("tr").dataset.id);
        const f = el.dataset.f;
        row[f] = f === "name" || f === "material" ? el.value : Math.max(0, +el.value || 0);
        saveRows();
        renderCalc();
      })
    );
    t.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", () => {
        state.rows = state.rows.filter((r) => r.id !== b.dataset.del);
        saveRows();
        renderCalc();
      })
    );

    // totals
    const tot = { unit: { kg: 0, money: 0, co2: 0 }, month: { kg: 0, money: 0, co2: 0 }, year: { kg: 0, money: 0, co2: 0 }, units: 0 };
    state.rows.forEach((r) => {
      const s = rowSavings(r, c.code);
      for (const k of ["kg", "money", "co2"]) {
        tot.month[k] += s.perMonth[k];
        tot.year[k] += s.perYear[k];
      }
      tot.units += r.volume;
    });
    const avg = (k) => (tot.units ? tot.month[k] / tot.units : 0);
    const kpi = (label, val, fmt) => `<div class="kpi"><div class="label">${label}</div><div class="val">${fmt(tot.year[val])} <small>/ year</small></div>
      <div class="rows"><div><span>Per unit (average)</span><b>${fmt(avg(val))}</b></div><div><span>Per month</span><b>${fmt(tot.month[val])}</b></div><div><span>Per year</span><b>${fmt(tot.year[val])}</b></div></div></div>`;
    $("kpis").innerHTML = kpi("Packaging material saved", "kg", mass) + kpi("Money saved", "money", money) + kpi("CO₂ avoided", "co2", co2);

    const max = Math.max(1e-9, ...state.rows.map((r) => rowSavings(r, c.code).perYear.kg));
    $("bars").innerHTML = state.rows.length
      ? state.rows.map((r) => {
          const y = rowSavings(r, c.code).perYear.kg;
          return `<div class="bar"><div>${esc(r.name)}</div><div class="track"><div class="fill" style="width:${(y / max) * 100}%;background:${MATERIALS[r.material].color}"></div></div><div class="v">${mass(y)}</div></div>`;
        }).join("")
      : `<p class="muted">Add a product to see savings.</p>`;
    renderPassportSelect();
  }

  function addCurrentToCalc() {
    const r = state.result, i = state.input;
    state.rows.push({
      id: Math.random().toString(36).slice(2, 8),
      name: i.name,
      material: i.material,
      savedG: +(r.current.totalG - r.optimised.totalG).toFixed(2),
      optG: +r.optimised.totalG.toFixed(2),
      volume: state.presetVolume || 100000,
    });
    saveRows();
    renderCalc();
  }

  /* ---------- passport ---------- */
  function passportItems() {
    const items = [];
    if (state.result) {
      items.push({ key: "current", name: state.input.name, material: state.input.material, g: state.result.optimised.totalG, shape: state.result.specOpt.shape, dims: `${state.input.L}×${state.input.W}×${state.input.H}` });
    }
    state.rows.forEach((r) => items.push({ key: r.id, name: r.name, material: r.material, g: r.optG || 0, shape: null, dims: null }));
    return items;
  }

  function renderPassportSelect(selectKey) {
    const sel = $("ppSelect");
    const prev = selectKey || sel.value;
    const items = passportItems();
    fillSelect(sel, items.map((it) => [it.key, (it.key === "current" ? "Optimised: " : "") + it.name]));
    if (items.some((i) => i.key === prev)) sel.value = prev;
    renderPassport();
  }

  function passportId(it) {
    let h = 0;
    const s = it.name + it.material + state.country;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return "NQ-" + state.country + "-" + h.toString(36).toUpperCase().slice(0, 6);
  }

  function passportUrl(it) {
    const payload = { v: 1, id: passportId(it), n: it.name, m: it.material, g: +it.g.toFixed(1), c: state.country, s: it.shape, d: it.dims };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return new URL("passport.html#" + b64, location.href).href;
  }

  function qrCanvas(text, size) {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const cell = Math.max(2, Math.floor(size / (n + 8)));
    const cv = document.createElement("canvas");
    cv.width = cv.height = cell * (n + 8);
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#0b3d2e";
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) ctx.fillRect((col + 4) * cell, (r + 4) * cell, cell, cell);
    return cv;
  }

  function renderPassport() {
    const items = passportItems();
    const it = items.find((i) => i.key === $("ppSelect").value) || items[0];
    if (!it) {
      $("ppCard").innerHTML = `<p>Add a product first.</p>`;
      return;
    }
    const c = country(), m = MATERIALS[it.material], rec = RECYCLING[c.code][it.material];
    const url = passportUrl(it);
    $("ppOpen").href = url;
    $("ppCard").innerHTML = `<div>
        <div class="pp-title">NAQAA Pack Passport</div>
        <div class="pp-name">${esc(it.name)}</div>
        <div class="pp-facts">
          <div class="pp-fact"><span>Material</span><b>${m.icon} ${esc(m.name)}</b></div>
          <div class="pp-fact"><span>Pack weight</span><b>${grams(it.g)}</b></div>
          <div class="pp-fact"><span>Market</span><b>${c.flag} ${esc(c.name)}</b></div>
          <div class="pp-fact"><span>Bin</span><b>${esc(rec.s === "no" ? "General waste" : m.bin)}</b></div>
        </div>
        <div class="pp-status"><span class="pill ${rec.s}">${STATUS_ICON[rec.s]} ${STATUS_TEXT[rec.s]}</span><div class="small" style="margin-top:6px">${esc(rec.note)}</div></div>
      </div>
      <div class="pp-qr" id="ppQr"><div class="id">${passportId(it)}</div></div>`;
    const cv = qrCanvas(url, 400);
    $("ppQr").prepend(cv);
    state.ppCanvas = cv;
    state.ppId = passportId(it);
  }

  /* ---------- data tab ---------- */
  function renderData() {
    $("dtable").innerHTML =
      `<tr><th>Material</th>${COUNTRIES.map((c) => `<th>${c.flag} ${c.code}</th>`).join("")}</tr>` +
      Object.entries(MATERIALS).map(([k, m]) => `<tr><td>${m.icon} ${esc(m.name)}</td>${COUNTRIES.map((c) => {
        const r = RECYCLING[c.code][k];
        return `<td><span class="pill ${r.s}" title="${esc(c.name)}: ${esc(r.note)}">${r.s === "yes" ? "Yes" : r.s === "limited" ? "Limited" : "No"}</span></td>`;
      }).join("")}</tr>`).join("");
    $("atable").innerHTML =
      `<tr><th>Material</th><th class="num">Today g/m²</th><th class="num">Light g/m²</th><th class="num">USD/kg</th><th class="num">kg CO₂e/kg</th></tr>` +
      Object.values(MATERIALS).map((m) => `<tr><td>${esc(m.short)}</td><td class="num">${m.std}</td><td class="num">${m.light}</td><td class="num">${m.price.toFixed(2)}</td><td class="num">${m.co2.toFixed(1)}</td></tr>`).join("");
    $("sources").innerHTML = Object.values(SOURCES).map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join("");
  }

  /* ---------- events ---------- */
  function renderAll() {
    document.querySelectorAll(".cname").forEach((e) => (e.textContent = country().name));
    renderOptimise();
    renderCalc();
  }

  $("country").addEventListener("change", (e) => {
    state.country = e.target.value;
    localStorage.setItem("naqaa.country", state.country);
    renderAll();
    toast(`Market set to ${country().flag} ${country().name}`);
  });
  $("preset").addEventListener("change", (e) => {
    loadPreset(e.target.value);
    renderOptimise();
    renderPassportSelect();
  });
  $("material").addEventListener("change", () => { refreshShapes($("shape").value); renderOptimise(); renderPassportSelect(); });
  $("form").addEventListener("change", () => { refreshShapes($("shape").value); renderOptimise(); });
  $("inputs").addEventListener("input", (e) => {
    if (e.target.id === "material" || e.target.id === "form" || e.target.id === "preset") return;
    $("gapv").textContent = $("gap").value;
    renderOptimise();
  });
  $("inputs").addEventListener("submit", (e) => e.preventDefault());
  $("addCalc").addEventListener("click", () => {
    addCurrentToCalc();
    toast("Added to the savings calculator");
    switchTab("calc");
  });
  $("makePassport").addEventListener("click", () => {
    renderPassportSelect("current");
    switchTab("passport");
  });
  $("addRow").addEventListener("click", () => {
    state.rows.push({ id: Math.random().toString(36).slice(2, 8), name: "New product", material: "paperboard", savedG: 5, optG: 20, volume: 100000 });
    saveRows();
    renderCalc();
  });
  $("ppSelect").addEventListener("change", renderPassport);
  $("ppDownload").addEventListener("click", () => {
    if (!state.ppCanvas) return;
    const a = document.createElement("a");
    a.download = `${state.ppId}.png`;
    a.href = state.ppCanvas.toDataURL("image/png");
    a.click();
  });

  function switchTab(name) {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + name));
    if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));

  /* ---------- init ---------- */
  loadPreset("kitkatbox");
  $("preset").value = "kitkatbox";
  $("gapv").textContent = $("gap").value;
  renderData();
  renderAll();
  const h = location.hash.slice(1);
  if (["optimise", "calc", "passport", "data"].includes(h)) switchTab(h);
})();
