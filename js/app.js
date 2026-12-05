/* NAQAA by LEADERS: page logic */
(function () {
  const $ = (id) => document.getElementById(id);
  const STATUS_TEXT = { yes: "Recyclable locally", limited: "Limited local recycling", no: "Not recyclable locally" };
  const STATUS_ICON = { yes: "i-check", limited: "i-alert", no: "i-stop" };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };

  const state = { country: store.get("naqaa.country", "QA"), preset: null, input: null, result: null, rows: store.get("naqaa.rows3", null) };

  /* ---------- formatting ---------- */
  const nf = (v, d = 1) => Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const grams = (g) => (g >= 1000 ? nf(g / 1000, 2) + " kg" : nf(g, g < 10 ? 2 : 1) + " g");
  const mass = (kg) => (kg >= 1000 ? nf(kg / 1000, kg >= 100000 ? 0 : 1) + " t" : kg >= 1 ? nf(kg, kg >= 100 ? 0 : 1) + " kg" : nf(kg * 1000, 1) + " g");
  const co2 = (kg) => (kg >= 1000 ? nf(kg / 1000, kg >= 100000 ? 0 : 1) + " t CO₂e" : kg >= 1 ? nf(kg, kg >= 100 ? 0 : 1) + " kg CO₂e" : nf(kg * 1000, 1) + " g CO₂e");
  const country = () => COUNTRIES.find((c) => c.code === state.country);
  const money = (v) => { const d = Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 1 ? 2 : 4; return country().currency + " " + nf(v, d); };
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const icon = (id) => `<svg class="ic"><use href="#${id}"/></svg>`;
  const uid = () => Math.random().toString(36).slice(2, 8);

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }
  function fillSelect(sel, entries) { sel.innerHTML = entries.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join(""); }

  /* ---------- static content ---------- */
  fillSelect($("country"), COUNTRIES.map((c) => [c.code, c.name]));
  $("country").value = state.country;
  fillSelect($("filling"), Object.entries(FILLINGS).map(([k, f]) => [k, f.name]));
  fillSelect($("template"), Object.entries(TEMPLATE_NAMES));
  const tick = ["Paperboard", "PET", "Glass", "Aluminium", "Tinplate", "Mono-PP film", "Qatar", "United Arab Emirates", "Saudi Arabia", "Kuwait", "Bahrain", "Oman", "Pack less", "Recycle right"];
  $("ticker").innerHTML = [...tick, ...tick].map((t) => `<span>${t}</span>`).join("");

  /* ---------- product state ---------- */
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + k))));
    return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("");
  }

  function productObj() {
    const p = state.preset;
    if (p.id !== "custom") return p;
    const tpl = $("template").value, col = $("color").value;
    const lum = parseInt(col.slice(1, 3), 16) * 0.3 + parseInt(col.slice(3, 5), 16) * 0.59 + parseInt(col.slice(5, 7), 16) * 0.11;
    return Object.assign({}, p, {
      template: tpl,
      art: { bg: col, bg2: shade(col, -0.3), brand: ($("pname").value || "My product").toUpperCase(), brandFont: "800", ink: lum < 150 ? "#ffffff" : "#13241d", sub: "", deco: "wave", cap: shade(col, -0.35) },
    });
  }

  function materialOptions(tpl, keep) {
    const shape = TEMPLATE_SHAPE[tpl];
    const keys = Object.keys(MATERIALS).filter((k) => MATERIALS[k].shapes.includes(shape));
    fillSelect($("material"), keys.map((k) => [k, MATERIALS[k].name]));
    $("material").value = keys.includes(keep) ? keep : keys[0];
  }

  function loadPreset(id) {
    const p = PRESETS.find((x) => x.id === id);
    state.preset = p;
    document.querySelectorAll(".pick").forEach((b) => b.classList.toggle("on", b.dataset.id === id));
    $("customBox").classList.toggle("on", id === "custom");
    $("pname").value = id === "custom" ? "My product" : p.name;
    $("template").value = p.template;
    $("L").value = p.L; $("W").value = p.W; $("H").value = p.H;
    $("form").value = p.form;
    $("fragile").value = p.fragile ? "1" : "0";
    materialOptions(p.template, p.material);
    $("closure").value = p.closure;
    $("filling").value = p.filling;
    $("gap").value = p.curGap;
    $("gapv").textContent = nf(p.curGap, 1) + " mm";
  }

  function readInput() {
    const tpl = state.preset.id === "custom" ? $("template").value : state.preset.template;
    const shape = TEMPLATE_SHAPE[tpl];
    return {
      name: $("pname").value.trim() || "My product",
      template: tpl,
      L: Math.max(5, +$("L").value || 5),
      W: Math.max(5, +$("W").value || 5),
      H: Math.max(1, +$("H").value || 1),
      form: $("form").value,
      fragile: $("fragile").value === "1",
      material: $("material").value,
      shape,
      closure: shape === "pouch" ? "one" : $("closure").value,
      filling: $("filling").value,
      curGap: +$("gap").value,
      allowShape: false,
      allowClosure: $("allowClosure").checked,
    };
  }

  /* ---------- viewers ---------- */
  let viewer = null, heroViewer = null;
  function initViewers() {
    try {
      viewer = createViewer($("viewer"));
      heroViewer = createViewer($("heroViewer"), { hero: true });
      const list = PRESETS.filter((p) => p.id !== "custom").map((p) => {
        const r = optimise({ ...p, shape: TEMPLATE_SHAPE[p.template], allowShape: false, allowClosure: false });
        return { p, outer: r.current.outer };
      });
      heroViewer.showcase(list);
    } catch (e) {
      console.error(e);
      $("viewer").insertAdjacentHTML("beforeend", '<p class="hint">3D needs WebGL, which this browser has turned off.</p>');
    }
  }

  function dimText(o) {
    if (o.kind === "round") return `Ø${Math.round(o.d)} × ${Math.round(o.c)} mm`;
    if (o.kind === "pouch") return `${Math.round(o.a)} × ${Math.round(o.b)} mm film`;
    return `${Math.round(o.a)} × ${Math.round(o.b)} × ${Math.round(o.c)} mm`;
  }

  /* ---------- optimise ---------- */
  let rebuildTimer = null;
  function renderOptimise(animate = true) {
    const input = readInput();
    const res = optimise(input);
    state.input = input;
    state.result = res;
    const saved = res.current.totalG - res.optimised.totalG;
    const pct = res.current.totalG > 0 ? (saved / res.current.totalG) * 100 : 0;
    $("r-cur").textContent = grams(res.current.totalG);
    $("r-opt").textContent = grams(res.optimised.totalG);
    $("r-cur-d").textContent = dimText(res.current.outer);
    $("r-opt-d").textContent = dimText(res.optimised.outer);
    $("r-saved-pct").textContent = "−" + nf(pct, 0) + "%";
    $("r-saved-g").textContent = grams(saved);
    $("fitnote").innerHTML = `${icon("i-check")}<span>Fit check passed: the product (${input.L} × ${input.W} × ${input.H} mm) still fits with ${res.optimised.gap} mm of space per side and a ${MATERIALS[input.material].t} mm wall.</span>`;
    $("levers").innerHTML = res.levers.length
      ? res.levers.map((l, i) => `<div class="lever"><div class="n">${i + 1}</div><div><b>${esc(l.label)}</b><span>${esc(l.detail)}</span></div><div class="v">−${grams(l.saved)}</div></div>`).join("")
      : `<div class="lever none">This pack is already close to the minimum. Ask the assistant for other options.</div>`;

    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => { if (viewer) viewer.update(productObj(), res, input, animate); }, 120);

    const c = country();
    const rec = RECYCLING[c.code][input.material];
    const mat = MATERIALS[input.material];
    const rows = compareMaterials(input, c.code);
    state.rows3 = rows;
    const alts = bestAlternatives(input.material, c.code, rows);
    const card = $("recy");
    card.className = "panel-card recy in " + rec.s;
    const srcLinks = rec.src.map((k) => `<a href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].title)}</a>`).join(" · ");
    let msg;
    if (rec.s === "yes") msg = `${esc(mat.name)} has a local recycling route in ${esc(c.name)}. It goes in the <b>${esc(mat.bin)}</b> stream.`;
    else if (rec.s === "limited") msg = `${esc(mat.name)} is only partly recycled in ${esc(c.name)}. Much of it is exported or not collected.`;
    else msg = `<b>${esc(c.name)} has no local factory that recycles ${esc(mat.short.toLowerCase())} packaging.</b> This pack will likely go to landfill, so consider changing the material.`;
    card.innerHTML = `<div class="ri">${icon(STATUS_ICON[rec.s])}</div><div>
      <h3>${STATUS_TEXT[rec.s]} in ${esc(c.name)}</h3><p>${msg}</p><p class="small muted">${esc(rec.note)}</p>
      ${rec.s !== "yes" && alts.length ? `<div class="small" style="font-weight:700">Try instead, same kind of pack:</div><div class="alts">${alts.map((a) => `<button type="button" class="alt" data-mat="${a.key}"><b>${esc(MATERIALS[a.key].short)}</b><span>${a.status === "yes" ? "Recyclable here" : "Limited here"} · ${grams(a.grams)} per pack</span></button>`).join("")}</div>` : ""}
      <div class="src" style="margin-top:10px">Source: ${srcLinks}</div></div>`;
    card.querySelectorAll(".alt").forEach((b) => b.addEventListener("click", () => setMaterial(b.dataset.mat)));

    Assistant.onChange([state.preset.id, input.material, c.code, input.template].join("|"));
  }

  function setMaterial(k) {
    if (![...$("material").options].some((o) => o.value === k)) {
      toast(`${MATERIALS[k].short} does not suit this pack type`);
      return;
    }
    $("material").value = k;
    renderOptimise();
    renderPassportSelect();
    toast(`Switched to ${MATERIALS[k].short}`);
  }

  /* ---------- assistant ---------- */
  Assistant.init({
    log: $("aiLog"), chips: $("aiChips"), form: $("aiForm"), input: $("aiText"),
    fmt: { g: grams, n: nf, kg: mass, co2, money },
    ctx: () => ({ input: state.input, res: state.result, country: country(), rows: state.rows3 || [], volume: state.preset.volume || 100000 }),
    apply: (a) => {
      if (a.type === "material") setMaterial(a.key);
      else if (a.type === "filling") { $("filling").value = a.value; renderOptimise(); toast("Filling updated"); }
      else if (a.type === "allowClosure") { $("allowClosure").checked = true; renderOptimise(); toast("Simpler closure allowed"); }
      else if (a.type === "addCalc") addCurrentToCalc();
    },
  });

  /* ---------- calculator ---------- */
  function defaultRows() {
    return PRESETS.filter((p) => p.id !== "custom").map((p) => {
      const r = optimise({ ...p, shape: TEMPLATE_SHAPE[p.template], allowShape: false, allowClosure: true });
      return { id: uid(), name: p.name, material: p.material, savedG: +(r.current.totalG - r.optimised.totalG).toFixed(2), optG: +r.optimised.totalG.toFixed(2), volume: p.volume };
    });
  }
  if (!state.rows) state.rows = defaultRows();
  const saveRows = () => store.set("naqaa.rows3", state.rows);

  function countUp(el, to, fmtFn) {
    const from = el._v || 0, t0 = performance.now(), dur = 900;
    el._v = to;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmtFn(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  let revealer = null;
  function renderCalc() {
    const c = country();
    $("ctable").innerHTML =
      `<tr><th>Product</th><th>Pack material</th><th class="num">Saved per unit (g)</th><th class="num">Units per month</th><th class="num">Saved per month</th><th class="num">Saved per year</th><th></th></tr>` +
      state.rows.map((r) => {
        const s = rowSavings(r, c.code);
        return `<tr data-id="${r.id}">
          <td><input type="text" data-f="name" value="${esc(r.name)}"/></td>
          <td><select data-f="material">${Object.entries(MATERIALS).map(([k, m]) => `<option value="${k}" ${k === r.material ? "selected" : ""}>${esc(m.short)}</option>`).join("")}</select></td>
          <td class="num"><input type="number" min="0" step="0.1" data-f="savedG" value="${r.savedG}"/></td>
          <td class="num"><input type="number" min="0" step="1000" data-f="volume" value="${r.volume}"/></td>
          <td class="num">${mass(s.perMonth.kg)}<br><span class="small muted">${money(s.perMonth.money)}</span></td>
          <td class="num"><b>${mass(s.perYear.kg)}</b><br><span class="small muted">${co2(s.perYear.co2)}</span></td>
          <td><button type="button" class="icon-btn" data-del="${r.id}" aria-label="Remove">${icon("i-x")}</button></td></tr>`;
      }).join("");
    $("ctable").querySelectorAll("input, select").forEach((el) => el.addEventListener("change", () => {
      const row = state.rows.find((r) => r.id === el.closest("tr").dataset.id);
      const f = el.dataset.f;
      row[f] = f === "name" || f === "material" ? el.value : Math.max(0, +el.value || 0);
      saveRows(); renderCalc();
    }));
    $("ctable").querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
      state.rows = state.rows.filter((r) => r.id !== b.dataset.del);
      saveRows(); renderCalc();
    }));

    const tot = { month: { kg: 0, money: 0, co2: 0 }, year: { kg: 0, money: 0, co2: 0 }, units: 0 };
    state.rows.forEach((r) => {
      const s = rowSavings(r, c.code);
      for (const k of ["kg", "money", "co2"]) { tot.month[k] += s.perMonth[k]; tot.year[k] += s.perYear[k]; }
      tot.units += r.volume;
    });
    const avg = (k) => (tot.units ? tot.month[k] / tot.units : 0);
    if (!$("kpis").children.length) {
      $("kpis").innerHTML = ["Packaging material saved", "Money saved", "CO₂ avoided"].map((l) => `<div class="kpi"><div class="label">${l}</div><div class="val"><span class="kv"></span> <small>/ year</small></div><div class="rows"><div><span>Per unit (average)</span><b class="ku"></b></div><div><span>Per month</span><b class="km"></b></div></div></div>`).join("");
    }
    const fmts = [mass, money, co2], keys = ["kg", "money", "co2"];
    [...$("kpis").children].forEach((k, i) => {
      countUp(k.querySelector(".kv"), tot.year[keys[i]], fmts[i]);
      k.querySelector(".ku").textContent = fmts[i](avg(keys[i]));
      k.querySelector(".km").textContent = fmts[i](tot.month[keys[i]]);
    });
    const max = Math.max(1e-9, ...state.rows.map((r) => rowSavings(r, c.code).perYear.kg));
    $("bars").innerHTML = state.rows.length
      ? state.rows.map((r) => { const y = rowSavings(r, c.code).perYear.kg; return `<div class="bar"><div>${esc(r.name)}</div><div class="track"><div class="fill" style="width:${(y / max) * 100}%"></div></div><div class="v">${mass(y)}</div></div>`; }).join("")
      : `<p class="muted">Add a product to see savings.</p>`;
    renderPassportSelect();
  }

  function addCurrentToCalc() {
    const r = state.result, i = state.input;
    state.rows.push({ id: uid(), name: i.name, material: i.material, savedG: +(r.current.totalG - r.optimised.totalG).toFixed(2), optG: +r.optimised.totalG.toFixed(2), volume: state.preset.volume || 100000 });
    saveRows(); renderCalc();
    toast("Added to the savings calculator");
    $("savings").scrollIntoView({ behavior: "smooth" });
  }

  /* ---------- passport ---------- */
  function passportItems() {
    const items = [];
    if (state.result) items.push({ key: "current", name: state.input.name, material: state.input.material, g: state.result.optimised.totalG, dims: `${state.input.L}×${state.input.W}×${state.input.H}` });
    state.rows.forEach((r) => items.push({ key: r.id, name: r.name, material: r.material, g: r.optG || 0, dims: null }));
    return items;
  }
  function renderPassportSelect(selectKey) {
    const sel = $("ppSelect"), prev = selectKey || sel.value, items = passportItems();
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
    const payload = { v: 1, id: passportId(it), n: it.name, m: it.material, g: +it.g.toFixed(1), c: state.country, d: it.dims };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return new URL("passport.html#" + b64, location.href).href;
  }
  function qrCanvas(text, size) {
    const qr = qrcode(0, "M");
    qr.addData(text); qr.make();
    const n = qr.getModuleCount(), cell = Math.max(2, Math.floor(size / (n + 8)));
    const cv = document.createElement("canvas");
    cv.width = cv.height = cell * (n + 8);
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#062a1f";
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) ctx.fillRect((col + 4) * cell, (r + 4) * cell, cell, cell);
    return cv;
  }
  function renderPassport() {
    const items = passportItems();
    const it = items.find((i) => i.key === $("ppSelect").value) || items[0];
    if (!it) { $("ppCard").innerHTML = "<p>Add a product first.</p>"; return; }
    const c = country(), m = MATERIALS[it.material], rec = RECYCLING[c.code][it.material];
    const url = passportUrl(it);
    $("ppOpen").href = url;
    $("ppCard").innerHTML = `<div>
        <div class="pp-t">NAQAA PACK PASSPORT</div>
        <div class="pp-n">${esc(it.name)}</div>
        <div class="pp-facts">
          <div class="pp-f"><span>Material</span><b>${esc(m.name)}</b></div>
          <div class="pp-f"><span>Pack weight</span><b>${grams(it.g)}</b></div>
          <div class="pp-f"><span>Market</span><b>${esc(c.name)}</b></div>
          <div class="pp-f"><span>Bin</span><b>${esc(rec.s === "no" ? "General waste" : m.bin)}</b></div>
        </div>
        <div class="pp-status"><span class="pill ${rec.s}">${STATUS_TEXT[rec.s]}</span><div style="margin-top:8px">${esc(rec.note)}</div></div>
      </div>
      <div class="pp-qr" id="ppQr"><div class="id">${passportId(it)}</div></div>`;
    const cv = qrCanvas(url, 400);
    $("ppQr").prepend(cv);
    state.ppCanvas = cv; state.ppId = passportId(it);
  }

  /* ---------- data ---------- */
  function renderData() {
    $("dtable").innerHTML = `<tr><th>Material</th>${COUNTRIES.map((c) => `<th title="${esc(c.name)}">${c.code}</th>`).join("")}</tr>` +
      Object.entries(MATERIALS).map(([k, m]) => `<tr><td>${esc(m.name)}</td>${COUNTRIES.map((c) => { const r = RECYCLING[c.code][k]; return `<td><span class="pill ${r.s}" title="${esc(c.name)}: ${esc(r.note)}">${r.s === "yes" ? "Yes" : r.s === "limited" ? "Limited" : "No"}</span></td>`; }).join("")}</tr>`).join("");
    $("atable").innerHTML = `<tr><th>Material</th><th class="num">Today g/m²</th><th class="num">Light g/m²</th><th class="num">Wall mm</th><th class="num">USD/kg</th><th class="num">kg CO₂e/kg</th></tr>` +
      Object.values(MATERIALS).map((m) => `<tr><td>${esc(m.short)}</td><td class="num">${m.std}</td><td class="num">${m.light}</td><td class="num">${m.t}</td><td class="num">${m.price.toFixed(2)}</td><td class="num">${m.co2.toFixed(1)}</td></tr>`).join("");
    $("sources").innerHTML = Object.values(SOURCES).map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join("");
  }

  /* ---------- presets ---------- */
  function renderPickers() {
    $("presets").innerHTML = PRESETS.map((p) => {
      const img = p.id === "custom" ? `<span class="pi">${icon("i-pen")}</span>` : `<img alt="" src="${Labels.thumb(p, 160)}" />`;
      const sub = p.id === "custom" ? "Any size, any pack" : `${MATERIALS[p.material].short} · ${TEMPLATE_NAMES[p.template]}`;
      return `<button type="button" class="pick" data-id="${p.id}">${img}<span><b>${esc(p.name)}</b><small>${esc(sub)}</small></span></button>`;
    }).join("");
    document.querySelectorAll(".pick").forEach((b) => b.classList.toggle("on", state.preset && b.dataset.id === state.preset.id));
  }

  /* ---------- events ---------- */
  function renderAll() {
    document.querySelectorAll(".cname").forEach((e) => (e.textContent = country().name));
    renderOptimise(false);
    renderCalc();
  }
  $("country").addEventListener("change", (e) => {
    state.country = e.target.value;
    store.set("naqaa.country", state.country);
    renderAll();
    toast(`Market set to ${country().name}`);
  });
  $("presets").addEventListener("click", (e) => {
    const b = e.target.closest(".pick");
    if (!b) return;
    loadPreset(b.dataset.id);
    if (viewer) viewer.reset();
    renderOptimise();
    renderPassportSelect();
  });
  $("template").addEventListener("change", () => {
    const d = TEMPLATE_DEFAULTS[$("template").value];
    $("L").value = d.L; $("W").value = d.W; $("H").value = d.H;
    $("form").value = d.form; $("closure").value = d.closure;
    $("filling").value = "none";
    materialOptions($("template").value, d.material);
    renderOptimise();
  });
  $("inputs").addEventListener("input", (e) => {
    if (e.target.id === "template") return;
    $("gapv").textContent = nf(+$("gap").value, 1) + " mm";
    renderOptimise(!["gap", "color", "pname"].includes(e.target.id));
  });
  $("inputs").addEventListener("submit", (e) => e.preventDefault());
  document.querySelectorAll("[data-show]").forEach((b) => b.addEventListener("click", () => {
    b.classList.toggle("on");
    if (viewer) viewer.toggle(b.dataset.show, b.classList.contains("on"));
  }));
  $("replay").addEventListener("click", () => { if (viewer) viewer.update(productObj(), state.result, state.input, true); });
  $("addCalc").addEventListener("click", addCurrentToCalc);
  $("makePassport").addEventListener("click", () => { renderPassportSelect("current"); $("passport").scrollIntoView({ behavior: "smooth" }); });
  $("addRow").addEventListener("click", () => { state.rows.push({ id: uid(), name: "New product", material: "paperboard", savedG: 5, optG: 20, volume: 100000 }); saveRows(); renderCalc(); });
  $("ppSelect").addEventListener("change", renderPassport);
  $("ppDownload").addEventListener("click", () => {
    if (!state.ppCanvas) return;
    const a = document.createElement("a");
    a.download = `${state.ppId}.png`;
    a.href = state.ppCanvas.toDataURL("image/png");
    a.click();
  });

  /* ---------- page motion ---------- */
  const nav = $("nav");
  const onScroll = () => nav.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  revealer = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revealer.unobserve(e.target); } }), { threshold: 0.1 }) : null;
  document.querySelectorAll(".reveal").forEach((el) => (revealer ? revealer.observe(el) : el.classList.add("in")));

  const linkObs = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) document.querySelectorAll("#links a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" }) : null;
  ["optimiser", "savings", "passport", "data", "team"].forEach((id) => linkObs && linkObs.observe($(id)));

  document.querySelectorAll("[data-count]").forEach((el) => {
    const to = +el.dataset.count, suf = el.dataset.suffix || "";
    setTimeout(() => countUp(el, to, (v) => Math.round(v) + suf), 500);
  });

  /* ---------- init ---------- */
  function start() {
    loadPreset("kitkat4");
    renderPickers();
    renderData();
    initViewers();
    renderAll();
    if (viewer) viewer.update(productObj(), state.result, state.input, true);
  }
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.all([document.fonts.load('800 40px "Poppins"'), document.fonts.load('italic 800 40px "Poppins"'), document.fonts.load('900 40px "Poppins"')]).catch(() => null)
    : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(start);
})();
