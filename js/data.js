/* NAQAA data tables.
 * Every number here is an indicative public-data estimate for a hackathon demo.
 * Recyclability statuses come from the public sources listed in SOURCES and should
 * be re-checked with local recyclers before any commercial decision.
 */

const SOURCES = {
  qdb: {
    title: "Qatar Development Bank, Qatar Recycling Sector report (2024)",
    url: "https://www.qdb.qa/-/media/qdbapp/publications-pdf/qatar-recycling-sector/recycling-detailed-report---eng.pdf",
  },
  randomGlass: {
    title: "Waste & Recycling ME, Random Global glass recycling plant, Dubai",
    url: "https://www.wasterecyclingmag.com/news/business-leader/a-look-at-random-global-s-glass-recycling-operations",
  },
  moiatRpet: {
    title: "UAE MoIAT, food-grade rPET recycling plant MoU (2023)",
    url: "https://moiat.gov.ae/en/media-center/news/2023/01/23/rpet-recycling-plant-mou",
  },
  egaAlu: {
    title: "Khaleej Times, EGA inaugurates UAE's largest aluminium recycling plant",
    url: "https://www.khaleejtimes.com/business/ega-inaugurates-uaes-largest-aluminium-recycling-plant",
  },
  dulsco: {
    title: "Gulf Business, Dulsco opens material recovery facility in Dubai",
    url: "https://gulfbusiness.com/en/2022/dubai/dulsco-opens-new-material-recovery-facility-in-dubai",
  },
  sircPet: {
    title: "Asharq Al-Awsat, Saudi Arabia plans to recycle and export PET flakes (SIRC)",
    url: "https://english.aawsat.com/business/5051524-saudi-arabia-plans-recycle-export-pet-flakes",
  },
  sirc: {
    title: "PIF, Saudi Investment Recycling Company (SIRC)",
    url: "https://pif.gov.sa/en/our-investments/our-portfolio/saudi-investment-recycling-company",
  },
  tetraKsa: {
    title: "Tetra Pak, Tetra Pak teams with Saudi firms to increase carton recycling",
    url: "https://www.tetrapak.com/en-lv/insights/cases-articles/tetra-pak-teams-with-saudi-firms",
  },
  zoujaj: {
    title: "Argaam, Zoujaj signs MoU with SIRC for a glass waste recycling venture",
    url: "https://argaam.com/en/article/articledetail/id/1529775",
  },
  kuwaitEpa: {
    title: "Kuwait EPA, Waste recycling factories in Kuwait",
    url: "https://epa.gov.kw/en-us/RecycleFactory",
  },
  bahrainMajid: {
    title: "Zawya, 21,000 t of plastic and paper recycled in Bahrain by Al Majid (2021)",
    url: "https://www.zawya.com/en/press-release/21-000-tonnes-of-plastic-and-paper-waste-recycled-in-bahrain-in-2021-by-al-majid-recycling-factory-e1csx94n",
  },
  alumicor: {
    title: "Waste & Recycling ME, Tamkeen supports Alumicor aluminium recycling factory, Bahrain",
    url: "https://www.wasterecyclingmag.com/news/metal-recycling/tamkeen-supports-alumicor-to-launch-an-advanced-aluminium-recycling-factory-in-bahrain",
  },
  beahRvm: {
    title: "Oman Observer, be'ah rolls out recycling machines for PET bottles",
    url: "https://www.omanobserver.om/ampArticle/10216",
  },
  omanGlass: {
    title: "Recycling Today, Oman's first glass recycling plant to open",
    url: "https://www.recyclingtoday.com/news/state-of-the-art-glass-recycling-facility-to-open-in-oman",
  },
  omanSector: {
    title: "Oman Observer, Waste recycling sector moves into higher gear in Oman",
    url: "https://www.omanobserver.om/article/1156255/business/economy/waste-recycling-sector-moves-into-higher-gear-in-oman",
  },
  desnz: {
    title: "UK DESNZ, Greenhouse gas conversion factors methodology (2025), material use",
    url: "https://assets.publishing.service.gov.uk/media/6846b0870392ed9b784c0187/2025-GHG-CF-methodology-paper.pdf",
  },
};

const COUNTRIES = [
  { code: "QA", name: "Qatar", flag: "🇶🇦", currency: "QAR", perUsd: 3.64 },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", currency: "AED", perUsd: 3.6725 },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", currency: "SAR", perUsd: 3.75 },
  { code: "KW", name: "Kuwait", flag: "🇰🇼", currency: "KWD", perUsd: 0.307 },
  { code: "BH", name: "Bahrain", flag: "🇧🇭", currency: "BHD", perUsd: 0.376 },
  { code: "OM", name: "Oman", flag: "🇴🇲", currency: "OMR", perUsd: 0.3845 },
];

/* areal weight in g/m2: std = typical today, light = lightweighted grade
 * price in USD/kg (indicative converter prices), co2 in kg CO2e per kg material (cradle to gate, indicative) */
const MATERIALS = {
  paperboard: {
    name: "Paperboard (carton)", short: "Paperboard", icon: "📦", color: "#b08550",
    shapes: ["box", "tube"], std: 350, light: 315, t: 0.5, price: 1.1, co2: 0.9,
    alts: ["pp", "liquidcarton"], bin: "Paper & cardboard",
  },
  pet: {
    name: "PET plastic", short: "PET", icon: "🧴", color: "#4aa3df",
    shapes: ["bottle", "box"], std: 300, light: 265, t: 0.22, price: 1.4, co2: 2.2,
    alts: ["aluminium", "glass", "pp"], bin: "Plastic bottles",
  },
  pp: {
    name: "PP / HDPE rigid plastic", short: "PP / HDPE", icon: "🥡", color: "#7c8cf2",
    shapes: ["box", "bottle"], std: 552, light: 500, t: 0.6, price: 1.3, co2: 1.7,
    alts: ["pet", "paperboard"], bin: "Plastics",
  },
  glass: {
    name: "Glass", short: "Glass", icon: "🫙", color: "#38b2ac",
    shapes: ["bottle"], std: 5400, light: 4700, t: 2.2, price: 0.7, co2: 1.0,
    alts: ["pet", "aluminium", "tinplate"], bin: "Glass",
  },
  aluminium: {
    name: "Aluminium", short: "Aluminium", icon: "🥫", color: "#a0aec0",
    shapes: ["bottle"], std: 270, light: 255, t: 0.1, price: 3.6, co2: 9.0,
    alts: ["pet", "tinplate"], bin: "Metal cans",
  },
  tinplate: {
    name: "Tinplate steel", short: "Tinplate", icon: "🥫", color: "#718096",
    shapes: ["bottle"], std: 1570, light: 1450, t: 0.2, price: 1.4, co2: 2.4,
    alts: ["aluminium", "pp"], bin: "Metal cans",
  },
  liquidcarton: {
    name: "Liquid carton (paper/PE/alu)", short: "Liquid carton", icon: "🧃", color: "#d69e2e",
    shapes: ["box"], std: 430, light: 410, t: 0.4, price: 2.2, co2: 1.3,
    alts: ["pet", "paperboard"], bin: "Cartons",
  },
  laminate: {
    name: "Multilayer flexible film", short: "Multilayer film", icon: "🍫", color: "#e53e3e",
    shapes: ["pouch"], std: 60, light: 54, t: 0.06, price: 4.0, co2: 3.0,
    alts: ["monopp", "paperboard"], bin: "General waste",
  },
  monopp: {
    name: "Mono-material PP film", short: "Mono-PP film", icon: "🛍️", color: "#805ad5",
    shapes: ["pouch"], std: 50, light: 45, t: 0.05, price: 2.6, co2: 1.8,
    alts: ["paperboard"], bin: "Soft plastics",
  },
};

const SHAPES = {
  box: { name: "Box / carton", icon: "▭" },
  tube: { name: "Tube / canister", icon: "◯" },
  bottle: { name: "Jar / bottle / can", icon: "⬭" },
  pouch: { name: "Flow-wrap / pouch", icon: "◇" },
};

const FILLINGS = {
  none: { name: "No filling", gap: 0, density: 0, co2: 0, price: 0, mat: null },
  pulp: { name: "Moulded pulp insert", gap: 6, density: 0, areal: 500, co2: 0.9, price: 1.0, mat: "Moulded pulp" },
  paper: { name: "Crumpled paper void fill", gap: 15, density: 25, co2: 0.9, price: 1.0, mat: "Paper" },
  air: { name: "Air pillows", gap: 20, density: 2, co2: 2.0, price: 2.0, mat: "LDPE film" },
};

const CLOSURES = {
  one: { name: "One part (integrated)" },
  lid: { name: "Base + lid" },
  multi: { name: "Multi-part (lid + insert)" },
};

/* status: yes = local recycler found in public sources, limited = collected / exported / planned, no = no local route found */
const RECYCLING = {
  QA: {
    paperboard: { s: "yes", note: "Two local mills recycle ~120,000 t/yr of paper, about half of local paper waste.", src: ["qdb"] },
    pet: { s: "yes", note: "Local plastic recyclers granulate PE, PET and PP. PET is ~20% of recovered plastic.", src: ["qdb"] },
    pp: { s: "yes", note: "PE and PP make up ~65% of plastic recovered and processed locally.", src: ["qdb"] },
    glass: { s: "no", note: "No local glass recycler identified. Glass waste is collected and exported, so it rarely becomes new glass in Qatar.", src: ["qdb"] },
    aluminium: { s: "limited", note: "Aluminium scrap is collected but mainly exported for remelting.", src: ["qdb"] },
    tinplate: { s: "limited", note: "Ferrous scrap is collected and mostly exported.", src: ["qdb"] },
    liquidcarton: { s: "no", note: "Multilayer packaging is classed as mixed waste that cannot be cleanly sorted.", src: ["qdb"] },
    laminate: { s: "no", note: "Multilayer films are not recyclable in any GCC system today.", src: ["qdb"] },
    monopp: { s: "limited", note: "Clean PP film can be granulated, but household film collection is very limited.", src: ["qdb"] },
  },
  AE: {
    paperboard: { s: "yes", note: "Large material recovery facilities sort cardboard for recycling.", src: ["dulsco"] },
    pet: { s: "yes", note: "Food-grade rPET recycling capacity is being built in the UAE.", src: ["moiatRpet"] },
    pp: { s: "yes", note: "Rigid plastics are sorted at material recovery facilities.", src: ["dulsco"] },
    glass: { s: "yes", note: "Dubai hosts an automated glass recycling plant, though only ~10% of bottles were recycled (2018).", src: ["randomGlass"] },
    aluminium: { s: "yes", note: "EGA operates the UAE's largest aluminium recycling plant.", src: ["egaAlu"] },
    tinplate: { s: "yes", note: "Ferrous scrap is sorted at material recovery facilities.", src: ["dulsco"] },
    liquidcarton: { s: "limited", note: "Cartons are collected in some schemes; no dedicated local carton mill identified.", src: ["dulsco"] },
    laminate: { s: "no", note: "Multilayer films are not recyclable in any GCC system today.", src: ["dulsco"] },
    monopp: { s: "limited", note: "Clean PP film can be recycled when separated, but collection is limited.", src: ["dulsco"] },
  },
  SA: {
    paperboard: { s: "yes", note: "Paper and cardboard are part of SIRC's national recycling programme.", src: ["sirc"] },
    pet: { s: "yes", note: "SIRC recycles PET into flakes, including for export.", src: ["sircPet"] },
    pp: { s: "yes", note: "Plastics are covered by SIRC's recycling programme.", src: ["sirc"] },
    glass: { s: "limited", note: "A glass waste recycling venture (Zoujaj and SIRC) was signed in 2022; capacity is still growing.", src: ["zoujaj"] },
    aluminium: { s: "yes", note: "Metals are covered by SIRC's recycling programme.", src: ["sirc"] },
    tinplate: { s: "yes", note: "Metals are covered by SIRC's recycling programme.", src: ["sirc"] },
    liquidcarton: { s: "yes", note: "Tetra Pak partners with Saudi firms to recycle beverage cartons.", src: ["tetraKsa"] },
    laminate: { s: "no", note: "Multilayer films are not recyclable in any GCC system today.", src: ["sirc"] },
    monopp: { s: "limited", note: "Clean PP film can be recycled when separated, but collection is limited.", src: ["sirc"] },
  },
  KW: {
    paperboard: { s: "yes", note: "Kuwait EPA lists licensed paper recycling factories.", src: ["kuwaitEpa"] },
    pet: { s: "yes", note: "Kuwait EPA lists licensed plastic recycling factories.", src: ["kuwaitEpa"] },
    pp: { s: "yes", note: "Kuwait EPA lists licensed plastic recycling factories.", src: ["kuwaitEpa"] },
    glass: { s: "limited", note: "No large container-glass recycler identified in public sources.", src: ["kuwaitEpa"] },
    aluminium: { s: "limited", note: "Metal scrap is collected; check the EPA list for an aluminium remelter.", src: ["kuwaitEpa"] },
    tinplate: { s: "limited", note: "Metal scrap is collected; check the EPA list for a ferrous recycler.", src: ["kuwaitEpa"] },
    liquidcarton: { s: "no", note: "No carton recycling route identified.", src: ["kuwaitEpa"] },
    laminate: { s: "no", note: "Multilayer films are not recyclable in any GCC system today.", src: ["kuwaitEpa"] },
    monopp: { s: "limited", note: "Clean PP film can be recycled when separated, but collection is limited.", src: ["kuwaitEpa"] },
  },
  BH: {
    paperboard: { s: "yes", note: "Al Majid recycled 21,000 t of plastic and paper in 2021.", src: ["bahrainMajid"] },
    pet: { s: "yes", note: "Al Majid recycled 21,000 t of plastic and paper in 2021.", src: ["bahrainMajid"] },
    pp: { s: "yes", note: "Al Majid recycled 21,000 t of plastic and paper in 2021.", src: ["bahrainMajid"] },
    glass: { s: "no", note: "No local glass recycler identified in public sources.", src: ["bahrainMajid"] },
    aluminium: { s: "yes", note: "Alumicor runs an aluminium recycling factory backed by Tamkeen.", src: ["alumicor"] },
    tinplate: { s: "limited", note: "Ferrous scrap is collected and mostly exported.", src: ["bahrainMajid"] },
    liquidcarton: { s: "no", note: "No carton recycling route identified.", src: ["bahrainMajid"] },
    laminate: { s: "no", note: "Multilayer films are not recyclable in any GCC system today.", src: ["bahrainMajid"] },
    monopp: { s: "limited", note: "Clean PP film can be recycled when separated, but collection is limited.", src: ["bahrainMajid"] },
  },
  OM: {
    paperboard: { s: "yes", note: "Oman's recycling sector, led by be'ah, is expanding paper recovery.", src: ["omanSector"] },
    pet: { s: "yes", note: "be'ah runs reverse vending machines for PET bottles.", src: ["beahRvm"] },
    pp: { s: "yes", note: "Plastics recovery is part of Oman's expanding recycling sector.", src: ["omanSector"] },
    glass: { s: "limited", note: "Oman's first glass recycling plant was announced; capacity is still new.", src: ["omanGlass"] },
    aluminium: { s: "limited", note: "Metal scrap is collected; local remelting capacity is limited.", src: ["omanSector"] },
    tinplate: { s: "limited", note: "Metal scrap is collected; local remelting capacity is limited.", src: ["omanSector"] },
    liquidcarton: { s: "no", note: "No carton recycling route identified.", src: ["omanSector"] },
    laminate: { s: "no", note: "Multilayer films are not recyclable in any GCC system today.", src: ["omanSector"] },
    monopp: { s: "limited", note: "Clean PP film can be recycled when separated, but collection is limited.", src: ["omanSector"] },
  },
};

/* Nestle-style presets. Dimensions are illustrative estimates of the contents of typical retail packs,
 * not Nestle data. curGap = clearance per side in today's pack (mm). */
const PRESETS = [
  { id: "kitkat4", name: "KitKat 4-Finger bar", icon: "🍫", L: 95, W: 42, H: 13, form: "solid", fragile: true, material: "laminate", shape: "pouch", closure: "one", filling: "none", curGap: 6, volume: 2000000, model: { type: "fingers", n: 4, color: "#6b3a1f" } },
  { id: "kitkatbox", name: "KitKat box of 9", icon: "📦", L: 150, W: 95, H: 55, form: "solid", fragile: true, material: "paperboard", shape: "box", closure: "one", filling: "none", curGap: 10, volume: 250000, model: { type: "grid", nx: 3, ny: 3, color: "#d6001c" } },
  { id: "nescafe", name: "Nescafé 200 g jar", icon: "☕", L: 82, W: 82, H: 118, form: "powder", fragile: false, material: "glass", shape: "bottle", closure: "lid", filling: "none", curGap: 5, volume: 300000, model: { type: "cyl", color: "#4a2c1a" } },
  { id: "nido", name: "Nido 900 g tin", icon: "🥛", L: 120, W: 120, H: 150, form: "powder", fragile: false, material: "tinplate", shape: "bottle", closure: "multi", filling: "none", curGap: 6, volume: 150000, model: { type: "cyl", color: "#f3ead2" } },
  { id: "purelife", name: "Pure Life 1.5 L", icon: "💧", L: 84, W: 84, H: 285, form: "liquid", fragile: false, material: "pet", shape: "bottle", closure: "lid", filling: "none", curGap: 3, volume: 1000000, model: { type: "bottle", color: "#7cc8f0" } },
  { id: "cerelac", name: "Cerelac 400 g box", icon: "🥣", L: 150, W: 55, H: 190, form: "powder", fragile: false, material: "paperboard", shape: "box", closure: "one", filling: "none", curGap: 12, volume: 200000, model: { type: "box", color: "#e8d9b0" } },
  { id: "custom", name: "Custom product", icon: "✏️", L: 100, W: 60, H: 40, form: "solid", fragile: false, material: "paperboard", shape: "box", closure: "one", filling: "paper", curGap: 10, volume: 100000, model: { type: "auto", color: "#8fa89b" } },
];
