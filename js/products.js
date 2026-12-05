/* NAQAA product catalogue.
 * Nestlé product names are illustrative examples for a hackathon demo. Pack artwork is drawn by NAQAA
 * (simplified colours and product names), not Nestlé artwork. Dimensions are estimates of the contents
 * of typical retail packs, not Nestlé data. L = length, W = depth, H = height (mm).
 * template: wrapper | carton | jar | tin | bottle | can | tube
 */
const TEMPLATE_SHAPE = { wrapper: "pouch", carton: "box", jar: "bottle", tin: "bottle", bottle: "bottle", can: "bottle", tube: "tube" };
const TEMPLATE_NAMES = { wrapper: "Wrapper (flow-wrap)", carton: "Carton box", jar: "Jar with lid", tin: "Tin", bottle: "Bottle", can: "Can" };
const TEMPLATE_DEFAULTS = {
  wrapper: { material: "laminate", form: "solid", closure: "one", L: 100, W: 40, H: 15 },
  carton: { material: "paperboard", form: "solid", closure: "one", L: 120, W: 60, H: 160 },
  jar: { material: "glass", form: "powder", closure: "lid", L: 80, W: 80, H: 110 },
  tin: { material: "tinplate", form: "powder", closure: "lid", L: 100, W: 100, H: 130 },
  bottle: { material: "pet", form: "liquid", closure: "lid", L: 70, W: 70, H: 220 },
  can: { material: "aluminium", form: "liquid", closure: "one", L: 66, W: 66, H: 115 },
};

const PRESETS = [
  { id: "kitkat4", name: "KitKat 4-Finger", group: "Confectionery", template: "wrapper", L: 95, W: 42, H: 13, form: "solid", fragile: true, material: "laminate", closure: "one", filling: "none", curGap: 4, volume: 2000000,
    art: { bg: "#d6001c", bg2: "#a30014", brand: "KitKat", brandFont: "italic 800", ink: "#ffffff", sub: "4 FINGER · 41.5 g", deco: "wafer", badge: true }, inner: { type: "fingers", n: 4, color: "#5a2e17" } },
  { id: "nescafe", name: "Nescafé Classic jar", group: "Coffee", template: "jar", L: 82, W: 82, H: 118, form: "powder", fragile: false, material: "glass", closure: "lid", filling: "none", curGap: 4.5, volume: 300000,
    art: { bg: "#c8102e", bg2: "#8c0b20", brand: "NESCAFÉ", brandFont: "800", ink: "#ffffff", sub: "CLASSIC · 200 g", deco: "beans", cap: "#c8102e" }, inner: { type: "cyl", color: "#3b2314" } },
  { id: "custom", name: "Custom product", group: "Custom", template: "carton", L: 100, W: 60, H: 40, form: "solid", fragile: false, material: "paperboard", closure: "one", filling: "none", curGap: 5, volume: 100000,
    art: { bg: "#1f8a5b", bg2: "#11603e", brand: "MY PRODUCT", brandFont: "900", ink: "#ffffff", sub: "", deco: "wave", cap: "#11603e" }, inner: { type: "auto", color: "#c9b79c" } },
];
