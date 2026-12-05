/* NAQAA by LEADERS: page logic */
(function () {
  const $ = (id) => document.getElementById(id);
  const STATUS_TEXT = { yes: "Recyclable locally", limited: "Limited local recycling", no: "Not recyclable locally" };
  const STATUS_ICON = { yes: "i-check", limited: "i-alert", no: "i-stop" };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };

  const state = { country: store.get("naqaa.country", "QA"), preset: null, input: null, result: null, rows: store.get("naqaa.rows4", null) };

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
      template: tpl, material: TEMPLATE_DEFAULTS[tpl].material,
      art: { bg: col, bg2: shade(col, -0.3), brand: ($("pname").value || "My product").toUpperCase(), brandFont: "800", ink: lum < 150 ? "#ffffff" : "#13241d", sub: "", deco: "wave", cap: shade(col, -0.35) },
    });
  }

  function formatOptions(sel, tpl, keep) {
    const keys = Object.keys(FORMATS).filter((k) => !FORMATS[k].rigidOnly || ROUND[tpl]).filter((k) => k !== "display" || tpl === "wrapper" || tpl === "carton");
    fillSelect(sel, keys.map((k) => [k, FORMATS[k].name]));
    sel.value = keys.includes(keep) ? keep : keys[0];
  }

  function syncRound(tpl) {
    const round = !!ROUND[tpl];
    $("lL").textContent = round ? "Diameter" : "Length";
    $("wrapW").style.display = round ? "none" : "";
    $("closeBtn").style.display = $("format").value === "display" || state.mode === "today" && $("todayFormat").value === "display" ? "" : "none";
  }

  function loadPreset(id) {
    const p = PRESETS.find((x) => x.id === id);
    state.preset = p;
    document.querySelectorAll(".pick").forEach((b) => b.classList.toggle("on", b.dataset.id === id));
    $("customBox").classList.toggle("on", id === "custom");
    $("pname").value = id === "custom" ? "My product" : p.name;
    $("template").value = p.template;
    $("L").value = p.L; $("W").value = p.W; $("H").value = p.H; $("ug").value = p.g;
    $("todayN").value = p.today.n; $("n").value = p.naqaa.n;
    formatOptions($("todayFormat"), p.template, p.today.format);
    formatOptions($("format"), p.template, p.naqaa.format);
    $("gap").value = 5;
    $("gapv").textContent = nf(5, 1) + " mm";
    syncRound(p.template);
  }

  function readInput() {
    const p = productObj();
    const tpl = p.template, round = !!ROUND[tpl];
    const L = Math.max(5, +$("L").value || 5);
    return {
      name: $("pname").value.trim() || "My product",
      unitText: state.preset.id === "kitkat4" ? "41.5 g" : state.preset.id === "purelife" ? "330 ml" : `${Math.round(+$("ug").value || 0)} g`,
      template: tpl, material: p.material,
      L, W: round ? L : Math.max(5, +$("W").value || 5), H: Math.max(1, +$("H").value || 1),
      g: Math.max(1, +$("ug").value || 1),
      todayN: Math.max(1, Math.min(200, Math.round(+$("todayN").value || 24))),
      todayFormat: $("todayFormat").value,
      gap: +$("gap").value,
      n: Math.max(1, Math.min(200, Math.round(+$("n").value || 24))),
      format: $("format").value,
    };
  }

  /* ---------- viewers ---------- */
  let viewer = null, heroViewer = null;
  function initViewers() {
    try {
      viewer = createViewer($("viewer"));
      heroViewer = createViewer($("heroViewer"), { hero: true });
      const list = PRESETS.filter((p) => p.id !== "custom").map((p) => {
        const input = { name: p.name, unitText: p.id === "kitkat4" ? "41.5 g" : "330 ml", template: p.template, material: p.material, L: p.L, W: p.W, H: p.H, g: p.g, todayN: 24, todayFormat: p.naqaa.format, gap: 1, n: p.id === "kitkat4" ? 24 : 12, format: p.id === "kitkat4" ? "display" : "shrinktray" };
        return { p, input, pack: optimiseCase(input).naqaa };
      });
      heroViewer.showcase(list);
    } catch (e) {
      console.error(e);
      $("viewer").insertAdjacentHTML("beforeend", '<p class="hint">3D needs WebGL, which this browser has turned off.</p>');
    }
  }

  const dims = (o) => o.map((v) => Math.round(v)).join(" × ") + " mm";
  const gridText = (r) => r.grid.join(" × ");
  const FLAG_TEXT = {
    heavy: `heavier than ${LIFT_LIMIT_KG} kg, too heavy to lift by hand`,
    long: `longer than ${MAX_SIDE} mm, awkward to handle`,
    shelf: `bigger than one shelf facing (${SHELF.W} × ${SHELF.D} × ${SHELF.H} mm)`,
  };

  /* ---------- optimise ---------- */
  let rebuildTimer = null;
  function renderOptimise(animate = true) {
    const input = readInput();
    const res = optimiseCase(input);
    state.input = input; state.result = res;
    const T = res.today, N = res.naqaa;
    if (!T || !N) {
      $("levers").innerHTML = `<div class="lever none">This pack type does not suit this unit. Bottles, cans, jars and tins can go in film only; bars and cartons need a tray or a box.</div>`;
      return;
    }
    const savedU = T.perUnit - N.perUnit, pct = (savedU / T.perUnit) * 100;
    $("r-cur-l").textContent = `Today · ${T.n} per pack`;
    $("r-opt-l").textContent = `NAQAA · ${N.n} per pack`;
    $("r-cur").textContent = grams(T.perUnit) + " / unit";
    $("r-opt").textContent = grams(N.perUnit) + " / unit";
    $("r-cur-d").textContent = `${grams(T.g)} per pack · ${FORMATS[T.format].short}`;
    $("r-opt-d").textContent = `${grams(N.g)} per pack · ${FORMATS[N.format].short}`;
    $("r-saved-pct").textContent = (pct >= 0 ? "−" : "+") + nf(Math.abs(pct), 0) + "%";
    $("r-saved-pct").classList.toggle("worse", pct < 0);
    $("r-saved-g").innerHTML = pct >= 0 ? `<b>${grams(savedU)}</b> less packaging per unit` : `<b>${grams(-savedU)}</b> more packaging per unit`;

    const spec = (r) => `<div class="spec"><b>${r === N ? "NAQAA" : "Today"}</b>
      <span>Layout <i>${gridText(r)}</i></span><span>Outside <i>${dims(r.outer)}</i></span>
      <span>${r.format.startsWith("shrink") ? "Film" : "Board"} <i>${esc(r.grade.name)}</i></span>
      <span>Pack weight <i>${nf(r.grossKg, 1)} kg</i></span><span>Per pallet <i>${r.pallet.cases} packs · ${fmtInt(r.pallet.cases * r.n)} units</i></span></div>`;
    $("specs").innerHTML = spec(T) + spec(N);
    $("levers").innerHTML = res.steps.length
      ? res.steps.map((l, i) => `<div class="lever${l.saved < 0 ? " neg" : ""}"><div class="n">${i + 1}</div><div><b>${esc(l.label)}</b><span>${esc(l.detail)}</span></div><div class="v">${l.saved >= 0 ? "−" : "+"}${grams(Math.abs(l.saved))}<small> / unit</small></div></div>`).join("")
      : `<div class="lever none">Same as today. Change the count or the pack type to compare.</div>`;
    const flags = N.flags.map((f) => FLAG_TEXT[f]);
    $("fitnote").className = "fit" + (flags.length ? " warn" : "");
    $("fitnote").innerHTML = flags.length
      ? `${icon("i-alert")}<span>Check: a pack of ${N.n} is ${flags.join(" and ")}. Try a smaller count.</span>`
      : `${icon("i-check")}<span>Fit check passed: ${N.n} units (${input.L} × ${input.W} × ${input.H} mm each) fit as ${gridText(N)} with ${MIN_CASE_GAP} mm space per side. The pack weighs ${nf(N.grossKg, 1)} kg, under the ${LIFT_LIMIT_KG} kg lifting limit, and the ${esc(N.grade.name)} carries up to ${N.grade.maxKg} kg.</span>`;

    $("legend3").innerHTML = `<span><i class="solid"></i>${state.mode === "today" ? "Today" : "NAQAA"} · ${state.mode === "today" ? T.n : N.n}</span><span><i class="dash"></i>${state.mode === "today" ? "NAQAA" : "Today"} outline</span>`;
    syncRound(input.template);
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => { if (viewer) viewer.update(productObj(), input, res, animate); }, animate ? 60 : 150);

    renderCounts(input, res);
    renderRecy(input, N);
    Assistant.onChange([state.preset.id, input.format, input.n, state.country].join("|"));
  }

  function fmtInt(v) { return Math.round(v).toLocaleString("en-US"); }

  function renderCounts(input, res) {
    const rows = compareCounts(input, [input.n, input.todayN]);
    state.countRows = rows;
    const best = bestCount(rows);
    const max = Math.max(...rows.map((x) => x.r.perUnit));
    const todayU = res.today.perUnit;
    $("countsNote").textContent = `${FORMATS[input.format].name}, packaging per unit`;
    $("cbars").innerHTML = rows.map(({ n, r }) => {
      const cls = [n === input.n ? "sel" : "", n === input.todayN ? "today" : "", best && n === best.n ? "best" : "", r.ok ? "" : "bad"].join(" ");
      const tag = best && n === best.n ? "Least waste" : n === input.todayN ? "Today" : !r.ok ? (r.flags.includes("heavy") ? "Too heavy" : "Too big") : "";
      return `<button type="button" class="cbar ${cls}" data-n="${n}" title="${n} per pack: ${grams(r.perUnit)} per unit, ${nf(r.grossKg, 1)} kg, ${esc(r.grade.name)}">
        <span class="cv">${nf(r.perUnit, r.perUnit < 10 ? 2 : 1)} g</span>
        <span class="ct"><i style="height:${(r.perUnit / max) * 100}%"></i></span>
        <span class="cn">${n}</span><span class="cg">${tag}</span></button>`;
    }).join("");
    $("cbars").querySelectorAll(".cbar").forEach((b) => b.addEventListener("click", () => { $("n").value = b.dataset.n; renderOptimise(); }));
    const ch = best ? ((todayU - best.r.perUnit) / todayU) * 100 : 0;
    $("countsFoot").innerHTML = best
      ? `Least packaging per unit within the limits: <b>${best.n} per pack</b> at ${grams(best.r.perUnit)} per unit (${ch >= 0 ? "−" : "+"}${nf(Math.abs(ch), 0)}% vs today). Click a bar to try it. Counts above 60 are not shown, because one shelf facing rarely sells more before restocking. Steps in the curve are where the weight needs a stronger board or film.`
      : "";
    const w24 = bestPack(res.unit, 24, input.format, MIN_CASE_GAP);
    if (w24) $("why-weight").textContent = `24 of this product weigh about ${nf(w24.grossKg, 1)} kg, under the ${LIFT_LIMIT_KG} kg lifting limit${w24.grade ? ` and carried by ${w24.grade.name.toLowerCase()}` : ""}.`;
  }

  function renderRecy(input, N) {
    const c = country();
    const m = N.mainMat, rec = RECYCLING[c.code][m], mat = MATERIALS[m];
    const um = RECYCLING[c.code][input.material], umat = MATERIALS[input.material];
    const card = $("recy");
    card.className = "panel-card recy in " + rec.s;
    const srcLinks = rec.src.map((k) => `<a href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].title)}</a>`).join(" · ");
    const alt = m === "ldpe" ? "corrugated" : null;
    let msg;
    if (rec.s === "yes") msg = `The ${esc(FORMATS[N.format].short.toLowerCase())} is mostly ${esc(mat.short.toLowerCase())}, which has a local recycling route in ${esc(c.name)}. It goes in the <b>${esc(mat.bin)}</b> stream.`;
    else if (rec.s === "limited") msg = `The ${esc(FORMATS[N.format].short.toLowerCase())} is mostly ${esc(mat.short.toLowerCase())}, which is only partly recycled in ${esc(c.name)}. Keep film clean and baled at the store so it can be collected.`;
    else msg = `<b>${esc(c.name)} has no local factory that recycles ${esc(mat.short.toLowerCase())}.</b> Consider another pack type.`;
    card.innerHTML = `<div class="ri">${icon(STATUS_ICON[rec.s])}</div><div>
      <h3>${STATUS_TEXT[rec.s]} in ${esc(c.name)}</h3><p>${msg}</p><p class="small muted">${esc(rec.note)}</p>
      <p class="small"><b>Each unit</b> (${esc(umat.short.toLowerCase())}): ${STATUS_TEXT[um.s].toLowerCase()}. ${esc(um.note)}</p>
      ${rec.s !== "yes" && alt ? `<div class="alts"><button type="button" class="alt" data-fmt="carton"><b>Corrugated case</b><span>${STATUS_TEXT[RECYCLING[c.code].corrugated.s]}</span></button></div>` : ""}
      <div class="src" style="margin-top:10px">Source: ${srcLinks}</div></div>`;
    card.querySelectorAll(".alt").forEach((b) => b.addEventListener("click", () => setFormat(b.dataset.fmt)));
  }

  function setFormat(k) {
    if (![...$("format").options].some((o) => o.value === k)) { toast(`${FORMATS[k].short} does not suit this product`); return; }
    $("format").value = k;
    renderOptimise(); renderPassportSelect();
    toast(`Switched to ${FORMATS[k].short.toLowerCase()}`);
  }
  function setCount(n) {
    $("n").value = n;
    renderOptimise(); renderPassportSelect();
    toast(`${n} per pack`);
  }

  /* ---------- assistant ---------- */
  Assistant.init({
    log: $("aiLog"), chips: $("aiChips"), form: $("aiForm"), input: $("aiText"),
    fmt: { g: grams, n: nf, kg: mass, co2, money },
    ctx: () => ({ input: state.input, res: state.result, country: country(), counts: state.countRows || [], volume: state.preset.volume || 100000 }),
    apply: (a) => {
      if (a.type === "count") setCount(a.n);
      else if (a.type === "format") setFormat(a.key);
      else if (a.type === "addCalc") addCurrentToCalc();
    },
  });

  /* ---------- calculator ---------- */
  function rowFor(p, input, r) {
    return { id: uid(), name: `${input.name}, ${r.naqaa.n} per pack`, material: r.naqaa.mainMat, savedG: +(r.today.perUnit - r.naqaa.perUnit).toFixed(3), optG: +r.naqaa.g.toFixed(1), volume: p.volume, dims: dims(r.naqaa.outer) };
  }
  function defaultRows() {
    return PRESETS.filter((p) => p.id !== "custom").map((p) => {
      const input = { name: p.name, template: p.template, material: p.material, L: p.L, W: p.W, H: p.H, g: p.g, todayN: p.today.n, todayFormat: p.today.format, gap: 5, n: p.naqaa.n, format: p.naqaa.format };
      return rowFor(p, input, optimiseCase(input));
    });
  }
  if (!state.rows) state.rows = defaultRows();
  const saveRows = () => store.set("naqaa.rows4", state.rows);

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
          <td class="num"><input type="number" step="0.01" data-f="savedG" value="${r.savedG}"/></td>
          <td class="num"><input type="number" min="0" step="1000" data-f="volume" value="${r.volume}"/></td>
          <td class="num">${mass(s.perMonth.kg)}<br><span class="small muted">${money(s.perMonth.money)}</span></td>
          <td class="num"><b>${mass(s.perYear.kg)}</b><br><span class="small muted">${co2(s.perYear.co2)}</span></td>
          <td><button type="button" class="icon-btn" data-del="${r.id}" aria-label="Remove">${icon("i-x")}</button></td></tr>`;
      }).join("");
    $("ctable").querySelectorAll("input, select").forEach((el) => el.addEventListener("change", () => {
      const row = state.rows.find((r) => r.id === el.closest("tr").dataset.id);
      const f = el.dataset.f;
      row[f] = f === "name" || f === "material" ? el.value : f === "savedG" ? +el.value || 0 : Math.max(0, +el.value || 0);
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
    if (!state.result || !state.result.naqaa) return;
    state.rows.push(rowFor(state.preset, state.input, state.result));
    saveRows(); renderCalc();
    toast("Added to the savings calculator");
    $("savings").scrollIntoView({ behavior: "smooth" });
  }

  /* ---------- passport ---------- */
  function passportItems() {
    const items = [];
    if (state.result && state.result.naqaa) { const N = state.result.naqaa; items.push({ key: "current", name: `${state.input.name}, ${N.n} per pack`, material: N.mainMat, g: N.g, dims: N.outer.map(Math.round).join("×") }); }
    state.rows.forEach((r) => items.push({ key: r.id, name: r.name, material: r.material, g: r.optG || 0, dims: r.dims ? r.dims.replace(/ /g, "").replace("mm", "") : null }));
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
      const sub = p.id === "custom" ? "Any unit, any count" : `Today ${p.today.n} per ${FORMATS[p.today.format].short.toLowerCase()}`;
      return `<button type="button" class="pick" data-id="${p.id}">${img}<span><b>${esc(p.name)}</b><small>${esc(sub)}</small></span></button>`;
    }).join("");
    document.querySelectorAll(".pick").forEach((b) => b.classList.toggle("on", state.preset && b.dataset.id === state.preset.id));
    $("qcount").innerHTML = `<span>Try</span>` + [6, 12, 20, 24, 30, 40, 48].map((n) => `<button type="button" class="chip" data-n="${n}">${n}</button>`).join("");
    $("qcount").querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", () => { $("n").value = b.dataset.n; renderOptimise(); }));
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
    renderOptimise(true);
    renderPassportSelect();
  });
  $("template").addEventListener("change", () => {
    const tpl = $("template").value, d = TEMPLATE_DEFAULTS[tpl];
    $("L").value = d.L; $("W").value = d.W; $("H").value = d.H; $("ug").value = d.g;
    formatOptions($("todayFormat"), tpl, ROUND[tpl] ? "shrinktray" : "carton");
    formatOptions($("format"), tpl, ROUND[tpl] ? "shrinktray" : "carton");
    syncRound(tpl);
    renderOptimise();
  });
  $("inputs").addEventListener("input", (e) => {
    if (e.target.id === "template") return;
    $("gapv").textContent = nf(+$("gap").value, 1) + " mm";
    clearTimeout(state.inT);
    const anim = ["n", "todayN", "format", "todayFormat", "L", "W", "H"].includes(e.target.id);
    state.inT = setTimeout(() => renderOptimise(anim), e.target.type === "number" ? 350 : 0);
  });
  $("inputs").addEventListener("submit", (e) => e.preventDefault());
  state.mode = "naqaa";
  document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-mode]").forEach((x) => x.classList.toggle("on", x === b));
    state.mode = b.dataset.mode;
    if (viewer) viewer.setMode(state.mode);
    renderOptimise(true);
  }));
  document.querySelectorAll("[data-show]").forEach((b) => b.addEventListener("click", () => {
    b.classList.toggle("on");
    if (!viewer) return;
    viewer.toggle(b.dataset.show, b.classList.contains("on"));
    if (b.dataset.show === "closed") viewer.update(productObj(), state.input, state.result, false);
  }));
  $("replay").addEventListener("click", () => { if (viewer) viewer.update(productObj(), state.input, state.result, true); });
  $("addCalc").addEventListener("click", addCurrentToCalc);
  $("makePassport").addEventListener("click", () => { renderPassportSelect("current"); $("passport").scrollIntoView({ behavior: "smooth" }); });
  $("addRow").addEventListener("click", () => { state.rows.push({ id: uid(), name: "New product", material: "corrugated", savedG: 1, optG: 200, volume: 100000 }); saveRows(); renderCalc(); });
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
    document.querySelectorAll(".cname").forEach((e) => (e.textContent = country().name));
    renderOptimise(true);
    renderCalc();
  }
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.all([document.fonts.load('800 40px "Poppins"'), document.fonts.load('italic 800 40px "Poppins"'), document.fonts.load('900 40px "Poppins"')]).catch(() => null)
    : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(start);
})();
