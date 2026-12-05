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

  function family(rows, ctx) {
    return rows.filter((r) => r.key !== ctx.input.material);
  }

  /* ---------- answers ---------- */
  function overview(ctx) {
    const { input, res, country } = ctx;
    const saved = res.current.totalG - res.optimised.totalG;
    const pct = (saved / res.current.totalG) * 100;
    const top = res.levers.slice().sort((a, b) => b.saved - a.saved)[0];
    const rec = RECYCLING[country.code][input.material];
    let html = `<b>${esc(input.name)}</b>: today ${fmt.g(res.current.totalG)}, NAQAA ${fmt.g(res.optimised.totalG)}, so <b>${fmt.n(pct, 0)}% less material</b>.`;
    if (top) html += ` The biggest win is <b>${esc(top.label.toLowerCase())}</b> (−${fmt.g(top.saved)}).`;
    html += ` In ${esc(country.name)} this ${esc(MATERIALS[input.material].short.toLowerCase())} pack is <b>${STATUS[rec.s]}</b>.`;
    const actions = [];
    if (rec.s !== "yes") {
      const best = bestSwap(ctx);
      if (best) { html += ` Switching to <b>${esc(MATERIALS[best.key].short)}</b> would make it recyclable here.`; actions.push({ type: "material", key: best.key, label: `Switch to ${MATERIALS[best.key].short}` }); }
    }
    add(html, "bot", actions);
  }

  function bestSwap(ctx) {
    const rows = family(ctx.rows, ctx).filter((r) => r.status === "yes");
    rows.sort((a, b) => a.co2 - b.co2);
    return rows[0];
  }

  function moreSavings(ctx) {
    const { input, res } = ctx;
    const tips = [], actions = [];
    if (input.filling !== "none" && !input.fragile) { tips.push(`Drop the ${FILLINGS[input.filling].name.toLowerCase()}: a tight pack does not need it.`); actions.push({ type: "filling", value: "none", label: "Remove filling" }); }
    if (!input.allowClosure && input.closure !== "one") { tips.push("Allow a simpler closure, for example a one-piece pack instead of base and lid."); actions.push({ type: "allowClosure", label: "Allow simpler closure" }); }
    const lighter = family(ctx.rows, ctx).filter((r) => r.grams < res.optimised.totalG * 0.9 && r.status !== "no").sort((a, b) => a.grams - b.grams)[0];
    if (lighter) { tips.push(`Use <b>${esc(MATERIALS[lighter.key].short)}</b>: ${fmt.g(lighter.grams)} per pack instead of ${fmt.g(res.optimised.totalG)}, and ${STATUS[lighter.status]}.`); actions.push({ type: "material", key: lighter.key, label: `Try ${MATERIALS[lighter.key].short}` }); }
    if (input.material === "laminate") tips.push("Move from multilayer film to a mono-material PP film. It weighs about the same but can be recycled where film is collected.");
    if (input.material === "glass") tips.push("Ask your supplier for lightweight glass. NAQAA already assumes a 13% lighter grade; some jars go further with narrow-neck press-and-blow forming.");
    tips.push(`Space around the product is already cut to ${res.optimised.gap} mm, the safe minimum for this pack type on a filling line.`);
    add(`Here is what else you can do:<ul>${tips.map((t) => `<li>${t}</li>`).join("")}</ul>`, "bot", actions.slice(0, 2));
  }

  function bestMaterial(ctx) {
    const { country } = ctx;
    const rows = ctx.rows.slice().sort((a, b) => ({ yes: 0, limited: 1, no: 2 }[a.status] - { yes: 0, limited: 1, no: 2 }[b.status]) || a.co2 - b.co2).slice(0, 4);
    const best = rows.find((r) => r.status === "yes");
    add(`Best options for this product in ${esc(country.name)}, ranked by local recycling then CO₂:<ul>${rows.map((r) => `<li><b>${esc(MATERIALS[r.key].short)}</b>: ${fmt.g(r.grams)}, ${fmt.co2(r.co2)} per pack, ${STATUS[r.status]}</li>`).join("")}</ul>`, "bot",
      best && best.key !== ctx.input.material ? [{ type: "material", key: best.key, label: `Use ${MATERIALS[best.key].short}` }] : []);
  }

  function strength(ctx) {
    const { input, res } = ctx;
    const m = MATERIALS[input.material];
    let html = `NAQAA never shrinks the pack below the product. It keeps <b>${res.optimised.gap} mm</b> of space on each side plus a ${m.t} mm wall, and the lighter ${esc(m.short)} grade (${m.light} g/m²) is a standard grade already used in the market. Validate with a drop and compression test before switching.`;
    const actions = [];
    if (input.fragile && input.filling === "none") { html += " Because the product is fragile, a thin moulded-pulp insert adds protection for about 1 g."; actions.push({ type: "filling", value: "pulp", label: "Add pulp insert" }); }
    add(html, "bot", actions);
  }

  function money(ctx) {
    const { input, res, country, volume } = ctx;
    const s = rowSavings({ material: input.material, savedG: res.current.totalG - res.optimised.totalG, volume }, country.code);
    add(`At ${fmt.n(volume, 0)} units a month, this change saves <b>${fmt.kg(s.perYear.kg)}</b> of ${esc(MATERIALS[input.material].short.toLowerCase())}, <b>${fmt.money(s.perYear.money)}</b> and <b>${fmt.co2(s.perYear.co2)}</b> every year in ${esc(country.name)}. Add it to the savings calculator to change the volume.`, "bot", [{ type: "addCalc", label: "Add to savings" }]);
  }

  function gcc(ctx) {
    const k = ctx.input.material;
    add(`${esc(MATERIALS[k].name)} across the GCC:<ul>${COUNTRIES.map((c) => `<li>${esc(c.name)}: ${STATUS[RECYCLING[c.code][k].s]}</li>`).join("")}</ul>`);
  }

  function how() {
    add("I take the product size, add the smallest safe gap and the wall thickness, then try each saving lever in turn: right-sizing, removing loose fill, a simpler closure and a lighter grade. I keep only the changes that save material, then check the local recycling route in your market from public sources.");
  }

  const INTENTS = [
    [/(more|reduce|cut|less|save more|lighter|improve|optimi[sz]e)/i, moreSavings],
    [/(best|which|alternative|material|switch|recycl)/i, bestMaterial],
    [/(strong|safe|fragile|break|protect|fit)/i, strength],
    [/(money|cost|co2|carbon|year|month|saving)/i, money],
    [/(gcc|countr|qatar|uae|emirates|saudi|ksa|kuwait|bahrain|oman)/i, gcc],
    [/(how|why|explain|method|work)/i, how],
  ];

  function ask(text) {
    const ctx = ctxFn();
    add(esc(text), "me");
    const hit = INTENTS.find(([re]) => re.test(text));
    think(() => (hit ? hit[1](ctx) : add("I can help with: cutting more material, the best material for your market, pack strength, yearly savings and GCC recycling. Try one of the suggestions below.")));
  }

  function chips() {
    const list = ["How can I cut more material?", "Best material for my market?", "Is the pack still strong?", "What do I save per year?", "Recyclable in other GCC countries?"];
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
