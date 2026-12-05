/* NAQAA Assistant: a built-in, rule-based advisor. It reads the optimiser's live numbers and the
 * GCC recycling table, answers questions and offers one-click changes. No external AI service. */
const Assistant = (function () {
  let log, chipsEl, ctxFn, applyFn, fmt;
  const STATUS = { yes: "recyclable locally", limited: "only partly recycled locally", no: "not recyclable locally" };

  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function add(html, who = "bot", actions = []) {
    const d = document.createElement("div");
    d.className = "msg " + who;
    d.innerHTML = html;
    actions.forEach((a) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "apply";
      b.innerHTML = `<svg class="ic"><use href="#i-check"/></svg>${esc(a.label)}`;
      b.addEventListener("click", () => { applyFn(a); b.disabled = true; b.textContent = "Applied"; });
      d.appendChild(document.createElement("br"));
      d.appendChild(b);
    });
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  }

  function think(fn) {
    const t = document.createElement("div");
    t.className = "msg bot typing";
    t.innerHTML = "<span></span><span></span><span></span>";
    log.appendChild(t);
    log.scrollTop = log.scrollHeight;
    setTimeout(() => { t.remove(); fn(); }, 550 + Math.random() * 400);
  }

  const unitOf = (ctx) => ({ L: ctx.input.L, W: ctx.input.W, H: ctx.input.H, g: ctx.input.g, round: !!ROUND[ctx.input.template] });
  const pct = (a, b) => ((a - b) / a) * 100;

  function formatsAt(ctx, n) {
    return Object.keys(FORMATS).map((k) => ({ k, r: bestPack(unitOf(ctx), n, k, MIN_CASE_GAP) })).filter((x) => x.r && (x.k !== "display" || !ROUND[ctx.input.template]));
  }

  /* ---------- answers ---------- */
  function overview(ctx) {
    const { input, res, country } = ctx;
    if (!res || !res.naqaa || !res.today) return;
    const T = res.today, N = res.naqaa, d = pct(T.perUnit, N.perUnit);
    let html = `<b>${esc(input.name)}</b>, ${N.n} per ${esc(FORMATS[N.format].short.toLowerCase())}: <b>${fmt.g(N.perUnit)}</b> of packaging per unit, against ${fmt.g(T.perUnit)} today with ${T.n} per pack (${d >= 0 ? "−" : "+"}${fmt.n(Math.abs(d), 0)}%).`;
    const actions = [];
    const best = bestCount(ctx.counts);
    if (best && best.n !== N.n && best.r.perUnit < N.perUnit * 0.97) {
      html += ` The least packaging per unit within the weight and size limits is <b>${best.n} per pack</b> (${fmt.g(best.r.perUnit)}).`;
      actions.push({ type: "count", n: best.n, label: `Try ${best.n} per pack` });
    }
    const rec = RECYCLING[country.code][N.mainMat];
    html += ` In ${esc(country.name)} the ${esc(MATERIALS[N.mainMat].short.toLowerCase())} is <b>${STATUS[rec.s]}</b>.`;
    add(html, "bot", actions);
  }

  function bestCountAns(ctx) {
    const ok = ctx.counts.filter((x) => x.r.ok).sort((a, b) => a.r.perUnit - b.r.perUnit).slice(0, 3);
    const bad = ctx.counts.filter((x) => !x.r.ok).map((x) => x.n);
    if (!ok.length) { add("None of the counts I tried passes the weight and size checks. Try a smaller count or lighter units."); return; }
    add(`Lowest packaging per unit for a ${esc(FORMATS[ctx.input.format].short.toLowerCase())}:<ul>${ok.map((x) => `<li><b>${x.n} per pack</b>: ${fmt.g(x.r.perUnit)} per unit, pack weighs ${fmt.n(x.r.grossKg, 1)} kg, ${esc(x.r.grade.name.toLowerCase())}</li>`).join("")}</ul>${bad.length ? `Ruled out (too heavy or too big): ${bad.join(", ")}.` : ""} Bigger counts share one box between more units, but past a point the box needs a stronger board, gets too heavy to lift, or stops fitting the shelf.`, "bot",
      ok[0].n !== ctx.input.n ? [{ type: "count", n: ok[0].n, label: `Use ${ok[0].n} per pack` }] : []);
  }

  function why24(ctx) {
    const r24 = bestPack(unitOf(ctx), 24, ctx.input.format, MIN_CASE_GAP);
    add(`24 is popular because it divides many ways (2×12, 3×8, 4×6, 2×3×4), so it fits most box shapes and pallet patterns, and trade habits count in dozens. Packaging World notes case counts are "often arbitrarily a dozen or multiple thereof".${r24 ? ` For this product, 24 per pack weighs ${fmt.n(r24.grossKg, 1)} kg and uses ${fmt.g(r24.perUnit)} of packaging per unit.` : ""} So 24 is a habit, not a rule: the count chart shows whether another number does better.`);
  }

  function formatAns(ctx) {
    const rows = formatsAt(ctx, ctx.input.n).sort((a, b) => a.r.perUnit - b.r.perUnit);
    const c = ctx.country;
    add(`Pack types for ${ctx.input.n} units:<ul>${rows.map((x) => `<li><b>${esc(FORMATS[x.k].name)}</b>: ${fmt.g(x.r.perUnit)} per unit, ${STATUS[RECYCLING[c.code][x.r.mainMat].s]} in ${esc(c.name)}</li>`).join("")}</ul>Film with a tray uses far less material than a full box, but film is harder to recycle than cardboard in most GCC markets.`, "bot",
      rows[0] && rows[0].k !== ctx.input.format ? [{ type: "format", key: rows[0].k, label: `Use ${FORMATS[rows[0].k].short.toLowerCase()}` }] : []);
  }

  function strength(ctx) {
    const N = ctx.res.naqaa;
    add(`A pack of ${N.n} weighs <b>${fmt.n(N.grossKg, 1)} kg</b>. NAQAA picks the lightest ${N.format.startsWith("shrink") ? "film" : "board"} rated for that load: <b>${esc(N.grade.name)}</b>, up to ${N.grade.maxKg} kg. It keeps ${MIN_CASE_GAP} mm of space per side, never squeezes the units, and flags packs over ${LIFT_LIMIT_KG} kg (OSHA's suggested lifting limit). ${N.pallet.cases} packs fit on one 1200 × 1000 pallet. Run a drop and compression test before switching.`);
  }

  function money(ctx) {
    const { input, res, country, volume } = ctx;
    const s = rowSavings({ material: res.naqaa.mainMat, savedG: res.today.perUnit - res.naqaa.perUnit, volume }, country.code);
    if (s.perYear.kg < 0) { add(`At ${fmt.n(volume, 0)} units a month this pack would use <b>${fmt.kg(-s.perYear.kg)} more</b> material a year than today. Try a bigger count or a lighter pack type.`); return; }
    add(`At ${fmt.n(volume, 0)} units a month, this pack saves <b>${fmt.kg(s.perYear.kg)}</b> of packaging, <b>${fmt.money(s.perYear.money)}</b> and <b>${fmt.co2(s.perYear.co2)}</b> a year in ${esc(country.name)}.`, "bot", [{ type: "addCalc", label: "Add to savings" }]);
  }

  function gcc(ctx) {
    const k = ctx.res.naqaa.mainMat;
    add(`${esc(MATERIALS[k].name)} across the GCC:<ul>${COUNTRIES.map((c) => `<li>${esc(c.name)}: ${STATUS[RECYCLING[c.code][k].s]}</li>`).join("")}</ul>`);
  }

  function how() {
    add("I stack the units in every grid that holds exactly your count, in every orientation, add the space and wall, and pick the board or film grade that carries the weight. I keep the lightest layout that is not a tower, then check weight, size and pallet fit, and compare it with today's pack per unit.");
  }

  const INTENTS = [
    [/(24|dozen|why)/i, why24],
    [/(best|which|how many|count|number|optimal)/i, bestCountAns],
    [/(film|shrink|tray|box|carton|type|format|plastic|recycl)/i, formatAns],
    [/(strong|safe|heavy|weight|lift|pallet|break)/i, strength],
    [/(money|cost|co2|carbon|year|month|saving|save)/i, money],
    [/(gcc|countr|qatar|uae|emirates|saudi|ksa|kuwait|bahrain|oman)/i, gcc],
    [/(how|explain|method|work)/i, how],
  ];

  function ask(text) {
    const ctx = ctxFn();
    add(esc(text), "me");
    const hit = INTENTS.find(([re]) => re.test(text));
    think(() => (hit ? hit[1](ctx) : add("I can help with: the best count per pack, why cases hold 24, film or box, pack weight and strength, yearly savings and GCC recycling. Try one of the suggestions below.")));
  }

  function chips() {
    const list = ["Best number per pack?", "Why 24 per case?", "Film or box?", "Is it too heavy?", "What do I save per year?"];
    chipsEl.innerHTML = "";
    list.forEach((q) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = q;
      b.addEventListener("click", () => ask(q));
      chipsEl.appendChild(b);
    });
  }

  function init(o) {
    log = o.log; chipsEl = o.chips; ctxFn = o.ctx; applyFn = o.apply; fmt = o.fmt;
    chips();
    o.form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = o.input.value.trim();
      if (!v) return;
      o.input.value = "";
      ask(v);
    });
  }

  let lastKey = "";
  function onChange(key) {
    if (key === lastKey) return;
    lastKey = key;
    think(() => overview(ctxFn()));
  }

  return { init, onChange, ask };
})();
