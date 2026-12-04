# NAQAA نقاء

**Less packaging. Truly recyclable. Built for the GCC.**

NAQAA ("purity" in Arabic) is a web app for food and beverage companies in the GCC. It was built for the NextGen Founders hackathon (Nestlé, QSTP, Earthna), Track 2: Circular Materials.

## What it does

1. **Pack optimiser with 3D view.** Pick an example (KitKat, Nescafé, Nido, Pure Life, Cerelac) or enter a custom size. A 3D model shows the product inside today's pack and the NAQAA pack; drag to rotate, scroll to zoom. NAQAA right-sizes the pack to the product plus a minimum clearance and wall thickness, removes void fill, simplifies the closure and uses a realistically lighter grade, then shows the grams saved by each step. The product always still fits.
2. **Country recyclability check.** Pick one of the six GCC countries. NAQAA says whether the pack material has a local recycler there, warns you when it does not (for example glass in Qatar), and suggests locally recyclable alternatives ranked by carbon footprint.
3. **Bulk savings calculator.** Add several products and their monthly volumes. NAQAA totals the material, money (in local currency) and CO₂e saved per unit, per month and per year.
4. **Pack Passport.** Every pack gets a QR code. Scanning it opens a mobile page with the material, weight and recyclability in the chosen country, plus the status across the GCC.

## Run it

It is a static site with no build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

The workflow in `.github/workflows/pages.yml` deploys the site to GitHub Pages.

## How the optimiser works

`js/engine.js` models each pack as geometry (box, tube, jar/bottle/can, or flow-wrap) around the product, adds closure and filling, and multiplies the surface area by the material's areal weight (g/m²). It then applies levers one by one and keeps each one that saves material. Calculator savings use indicative material prices (USD/kg, converted with the fixed GCC currency pegs) and cradle-to-gate carbon factors (kg CO₂e/kg).

## Data and sources

All data is from open, public sources, listed in `js/data.js` and in the app's "GCC recycling data" tab. Recyclability statuses are indicative and should be confirmed with local recyclers. Nestlé product names are illustrative examples only, and their dimensions are estimates, not Nestlé data.

## Credits

- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT licence (`vendor/qrcode.js`).
- 3D view: [three.js](https://threejs.org) r160, MIT licence (`vendor/three.min.js`).
- Built with help from Claude (Anthropic), an AI assistant.
