/* NAQAA product catalogue (multipacks and cases).
 * Nestlé product names are illustrative examples for a hackathon demo. Pack artwork is drawn by NAQAA
 * in code (colours, layout and product name), not Nestlé artwork. Unit sizes and weights are estimates
 * of typical retail packs, not Nestlé data. Sizes in mm: L = length, W = depth, H = height.
 * template: how one unit looks (wrapper | carton | jar | tin | bottle | can).
 */
const TEMPLATE_NAMES = { wrapper: "Bar in a wrapper", carton: "Small carton", jar: "Jar", tin: "Tin", bottle: "Bottle", can: "Can" };
const ROUND = { jar: true, tin: true, bottle: true, can: true };
const TEMPLATE_DEFAULTS = {
  wrapper: { material: "laminate", L: 100, W: 40, H: 15, g: 40 },
  carton: { material: "paperboard", L: 120, W: 60, H: 160, g: 250 },
  jar: { material: "glass", L: 80, W: 80, H: 110, g: 420 },
  tin: { material: "tinplate", L: 100, W: 100, H: 130, g: 450 },
  bottle: { material: "pet", L: 65, W: 65, H: 205, g: 510 },
  can: { material: "aluminium", L: 66, W: 66, H: 115, g: 345 },
};

const PRESETS = [
  { id: "kitkat4", name: "KitKat 4-Finger", unit: "bar", template: "wrapper", L: 108, W: 46, H: 17, g: 43.5, material: "laminate",
    today: { n: 24, format: "display" }, naqaa: { n: 40, format: "display" }, volume: 2000000,
    art: { kind: "kitkat", bg: "#d6001c", bg2: "#a60016", brand: "KitKat", brandFont: "italic 800", ink: "#ffffff", sub: "4 FINGER", deco: "wafer", badge: true, cap: "#a60016" },
    inner: { type: "fingers", n: 4, color: "#5a2e17" } },
  { id: "purelife", name: "Pure Life water 330 ml", unit: "bottle", template: "bottle", L: 60, W: 60, H: 186, g: 342, material: "pet",
    today: { n: 12, format: "shrinktray" }, naqaa: { n: 24, format: "shrinktray" }, volume: 3000000,
    art: { kind: "water", bg: "#0a6fc2", bg2: "#06488a", brand: "PURE LIFE", top: "Nestlé", brandFont: "800", ink: "#ffffff", sub: "330 ml", deco: "wave", cap: "#2f8fe0", glass: "#dbeefb" },
    inner: { type: "water", color: "#cfe9ff" } },
  { id: "custom", name: "Custom product", unit: "unit", template: "carton", L: 120, W: 60, H: 160, g: 250, material: "paperboard",
    today: { n: 24, format: "carton" }, naqaa: { n: 24, format: "carton" }, volume: 100000,
    art: { bg: "#1f8a5b", bg2: "#11603e", brand: "MY PRODUCT", brandFont: "900", ink: "#ffffff", sub: "", deco: "wave", cap: "#11603e" },
    inner: { type: "auto", color: "#c9b79c" } },
];

/* Secondary pack formats. rigidOnly: the units must stand on their own (bottles, cans, jars, tins). */
const FORMATS = {
  display: { name: "Shelf-ready display box", short: "Display box", main: "corrugated" },
  carton: { name: "Corrugated shipping case", short: "Corrugated case", main: "corrugated" },
  shrinktray: { name: "Shrink film + corrugated tray", short: "Film + tray", main: "ldpe" },
  shrink: { name: "Shrink film only", short: "Film only", main: "ldpe", rigidOnly: true },
};
