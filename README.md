# NAQAA نقاء

**Less packaging. Truly recyclable. Built for the GCC.**

NAQAA ("purity" in Arabic) is a web app for food and beverage companies in the GCC, made by team **LEADERS**. It was built for the NextGen Founders hackathon (Nestlé, QSTP, Earthna), Track 2: Circular Materials.

## What it does

1. **Multipack optimiser with realistic 3D view.** A single bar wrapper or water bottle is already lightweighted close to the limit, so NAQAA works on the pack around many units: the case, display box, tray and shrink film. Pick an example (KitKat 4-Finger display box, Pure Life 330 ml shrink pack) or a custom unit, type how many units go in one pack (6, 24, 40 or any number) and compare it with today's pack. NAQAA tries every grid and orientation that holds exactly that count, picks the lightest board or film grade that carries the weight, and checks lifting weight (23 kg), shelf size and pallet fit. A chart compares packaging per unit from 6 to 60 per pack, and a short explainer covers why most cases hold 24. The 3D view drops the units into the pack and lets you rotate, see inside, or close the display box.
2. **Country recyclability check.** Pick one of the six GCC countries. NAQAA says whether the pack material has a local recycler there, warns you when it does not (for example glass in Qatar), and suggests locally recyclable alternatives ranked by carbon footprint.
3. **Bulk savings calculator.** Add several products and their monthly volumes. NAQAA totals the material, money (in local currency) and CO₂e saved per unit, per month and per year.
4. **NAQAA Assistant.** A built-in, rule-based assistant reads the current pack and market and answers the best count per pack, why 24, film or box, weight and strength, yearly savings and GCC recycling. Suggestions can be applied with one click. It runs in the browser, with no external AI service or API key.
5. **Pack Passport.** Every pack gets a QR code. Scanning it opens a mobile page with the material, weight and recyclability in the chosen country, plus the status across the GCC.

## Run it

It is a static site with no build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

The workflow in `.github/workflows/pages.yml` deploys the site to GitHub Pages.

## How the optimiser works

`js/engine.js` lays the units out in every grid (nx × ny × nz = count) and orientation, adds the space and wall thickness, and computes the board or film area: a regular slotted case blank for boxes, a sleeve with open ends for shrink film, plus a low tray. Board grades (E, B, C and BC flute) and film gauges (40 to 80 µm) are chosen by the load they must carry. Towers and long sticks are ruled out, and packs over 23 kg, over 600 mm, or (for display boxes) bigger than one shelf facing are flagged. Calculator savings use indicative material prices (USD/kg, converted with the fixed GCC currency pegs) and cradle-to-gate carbon factors (kg CO₂e/kg).

## Data and sources

All data is from open, public sources, listed in `js/data.js` and in the app's "GCC recycling data" tab. Recyclability statuses are indicative and should be confirmed with local recyclers. Nestlé product names are illustrative examples only. Their pack artwork is a simplified drawing made in code, not Nestlé artwork, and their dimensions are estimates, not Nestlé data.

## Credits

- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT licence (`vendor/qrcode.js`).
- 3D view: [three.js](https://threejs.org) r160, MIT licence (`vendor/three.min.js`).
- Font: Plus Jakarta Sans and Poppins (Google Fonts, SIL Open Font Licence).
- Built with help from Claude (Anthropic), an AI assistant.
