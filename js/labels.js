/* NAQAA label painter: draws pack artwork on a canvas for use as a 3D texture or a thumbnail.
 * All artwork is simplified and drawn in code (colours + product name), not brand artwork. */
const Labels = (function () {
  const FONT = '"Poppins", "Plus Jakarta Sans", system-ui, sans-serif';

  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }

  function fitText(ctx, text, maxW, size, weight) {
    let s = size;
    do {
      ctx.font = `${weight} ${s}px ${FONT}`;
      if (ctx.measureText(text).width <= maxW) break;
      s -= 2;
    } while (s > 10);
    return s;
  }

  function deco(ctx, a, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const light = "rgba(255,255,255,0.13)", dark = "rgba(0,0,0,0.12)";
    switch (a.deco) {
      case "wafer":
        ctx.fillStyle = dark;
        for (let i = 0; i < 4; i++) ctx.fillRect(x, y + h * (0.12 + i * 0.24), w, h * 0.02);
        break;
      case "beans":
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        for (let i = 0; i < 14; i++) {
          const bx = x + ((i * 97) % w), by = y + h * (0.72 + 0.18 * Math.sin(i * 1.7));
          ctx.beginPath(); ctx.ellipse(bx, by, h * 0.05, h * 0.075, i, 0, Math.PI * 2); ctx.fill();
        }
        break;
      case "dots": {
        const cols = ["#ff3b30", "#ffcc00", "#34c759", "#ff9500", "#af52de", "#ffffff"];
        for (let i = 0; i < 40; i++) {
          ctx.fillStyle = cols[i % cols.length];
          ctx.beginPath(); ctx.arc(x + ((i * 53) % w), y + ((i * 89) % h), h * 0.035, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case "wave":
        ctx.fillStyle = light;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath(); ctx.moveTo(x, y + h);
          for (let i = 0; i <= 40; i++) ctx.lineTo(x + (w * i) / 40, y + h * (0.72 + k * 0.08) + Math.sin(i / 3 + k) * h * 0.04);
          ctx.lineTo(x + w, y + h); ctx.fill();
        }
        break;
      case "bubbles":
        ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2;
        for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(x + ((i * 71) % w), y + ((i * 37) % h), 3 + (i % 5) * 2, 0, Math.PI * 2); ctx.stroke(); }
        break;
      case "burst": {
        ctx.fillStyle = light;
        const cx = x + w * 0.5, cy = y + h * 0.45;
        for (let i = 0; i < 24; i++) {
          const t = (i / 24) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, Math.max(w, h), t, t + Math.PI / 24); ctx.fill();
        }
        break;
      }
      case "milk":
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.beginPath(); ctx.moveTo(x, y + h * 0.78);
        for (let i = 0; i <= 30; i++) ctx.lineTo(x + (w * i) / 30, y + h * (0.76 + 0.05 * Math.sin(i * 1.3)));
        ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.fill();
        break;
      case "swirl":
        ctx.strokeStyle = "rgba(122,29,43,0.18)"; ctx.lineWidth = h * 0.05;
        ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 1.1, h * 0.6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        break;
      case "bowl": {
        const cx = x + w * 0.5, cy = y + h * 0.74, r = Math.min(w, h) * 0.22;
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.25, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = shade(a.ink, 0.1);
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(cx - r + (i * r) / 4, cy - r * 0.12 - (i % 3) * 4, r * 0.13, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = "#f0f0f0"; ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.25, r * 0.7, 0, 0, Math.PI); ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  /* Front artwork in the box x,y,w,h */
  function front(ctx, a, x, y, w, h, opts = {}) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, a.bg); g.addColorStop(1, a.bg2 || a.bg);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    deco(ctx, a, x, y, w, h);
    const cx = x + w / 2, cy = y + h * (opts.cy || 0.42);
    const brand = a.brand || "";
    const size = fitText(ctx, brand, w * 0.78, Math.min(h * 0.32, w * 0.3), a.brandFont || "800");
    if (a.badge) {
      ctx.font = `${a.brandFont || "800"} ${size}px ${FONT}`;
      const bw = ctx.measureText(brand).width + size * 0.9, bh = size * 1.25;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(cx, cy, bw / 2 + 6, bh / 2 + 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = a.bg;
      ctx.beginPath(); ctx.ellipse(cx, cy, bw / 2, bh / 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = `${a.brandFont || "800"} ${size}px ${FONT}`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillText(brand, cx + 2, cy + 3);
    ctx.fillStyle = a.ink; ctx.fillText(brand, cx, cy);
    if (a.sub) {
      const ss = fitText(ctx, a.sub, w * 0.8, Math.max(12, size * 0.32), "700");
      ctx.font = `700 ${ss}px ${FONT}`;
      ctx.fillStyle = a.subInk || a.ink;
      ctx.fillText(a.sub, cx, cy + size * 0.95);
    }
  }

  function back(ctx, a, x, y, w, h) {
    ctx.fillStyle = shade(a.bg, a.bg === "#ffffff" || a.bg === "#f6f1e7" ? -0.04 : 0.06); ctx.fillRect(x, y, w, h);
    const pad = Math.min(w, h) * 0.08;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x + pad, y + pad, w * 0.55, h * 0.55);
    ctx.fillStyle = "#333";
    for (let i = 0; i < 8; i++) ctx.fillRect(x + pad * 1.4, y + pad * 1.5 + i * h * 0.06, w * 0.45 * (i % 3 ? 0.8 : 1), Math.max(2, h * 0.012));
    // barcode
    const bx = x + w - pad - w * 0.28, by = y + h - pad - h * 0.2;
    ctx.fillStyle = "#fff"; ctx.fillRect(bx, by, w * 0.28, h * 0.2);
    ctx.fillStyle = "#111";
    for (let i = 0, px = bx + 6; px < bx + w * 0.28 - 6; i++) { const bw = (i * 7) % 3 + 1; ctx.fillRect(px, by + 5, bw, h * 0.2 - 14); px += bw + 2; }
    // recycling mark
    ctx.strokeStyle = shade(a.ink, 0); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + pad + h * 0.08, y + h - pad - h * 0.08, h * 0.06, 0, Math.PI * 1.7); ctx.stroke();
  }

  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  /* Wrap label for cylinders: brand appears twice around */
  function wrap(a, w = 1024, h = 384) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    front(ctx, a, 0, 0, w / 2, h);
    front(ctx, a, w / 2, 0, w / 2, h);
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(0, 0, w, 4); ctx.fillRect(0, h - 4, w, 4);
    return c;
  }

  function face(a, kind, w = 512, h = 512) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    if (kind === "front") front(ctx, a, 0, 0, w, h);
    else if (kind === "back") back(ctx, a, 0, 0, w, h);
    else {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, a.bg); g.addColorStop(1, a.bg2 || a.bg);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const s = fitText(ctx, a.brand, w * 0.9, h * 0.35, a.brandFont || "800");
      ctx.save(); ctx.translate(w / 2, h / 2);
      if (h > w * 1.4) ctx.rotate(-Math.PI / 2);
      ctx.font = `${a.brandFont || "800"} ${Math.min(s, (h > w * 1.4 ? w : h) * 0.4)}px ${FONT}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = a.ink;
      ctx.fillText(a.brand, 0, 0);
      ctx.restore();
    }
    return c;
  }

  function crimp(color, w = 256, h = 64) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let i = 0; i < w; i += 8) ctx.fillRect(i, 0, 3, h);
    return c;
  }

  function stripes(color, w = 512, h = 64) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (let i = 0; i < w; i += 10) ctx.fillRect(i, 0, 4, h);
    return c;
  }

  /* Small product thumbnail for catalogue cards */
  function thumb(p, size = 220) {
    const c = canvas(size, size), ctx = c.getContext("2d");
    const a = p.art, t = p.template;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8;
    const draw = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
    ctx.fillStyle = a.bg;
    let box;
    if (t === "wrapper") box = [size * 0.08, size * 0.36, size * 0.84, size * 0.28, 10];
    else if (t === "carton") { const asp = Math.min(1.4, p.H / p.L); const h = size * 0.7, w = Math.min(size * 0.8, h / asp); box = [(size - w) / 2, size * 0.15, w, h, 4]; }
    else if (t === "bottle") box = [size * 0.33, size * 0.08, size * 0.34, size * 0.84, 26];
    else if (t === "tube") box = [size * 0.4, size * 0.08, size * 0.2, size * 0.84, 10];
    else box = [size * 0.24, size * 0.18, size * 0.52, size * 0.66, 14];
    draw(...box);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(...box); ctx.clip();
    if (t === "bottle") {
      ctx.fillStyle = a.glass ? a.glass : "rgba(190,225,250,0.9)"; ctx.fillRect(box[0], box[1], box[2], box[3]);
      front(ctx, a, box[0], box[1] + box[3] * 0.38, box[2], box[3] * 0.3, { cy: 0.4 });
      ctx.fillStyle = a.cap || "#0072ce"; ctx.fillRect(box[0] + box[2] * 0.3, box[1], box[2] * 0.4, box[3] * 0.07);
    } else if (t === "jar" || t === "tin" || t === "can") {
      front(ctx, a, box[0], box[1] + (t === "jar" ? box[3] * 0.2 : 0), box[2], box[3] * (t === "jar" ? 0.62 : 1));
      if (t === "jar") { ctx.fillStyle = "rgba(60,35,20,0.85)"; ctx.fillRect(box[0], box[1] + box[3] * 0.82, box[2], box[3] * 0.18); }
      ctx.fillStyle = a.cap || "#888"; ctx.fillRect(box[0], box[1], box[2], box[3] * 0.12);
      ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(box[0] + box[2] * 0.12, box[1], box[2] * 0.1, box[3]);
    } else {
      front(ctx, a, box[0], box[1], box[2], box[3]);
      if (t === "wrapper") { ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(box[0], box[1], 14, box[3]); ctx.fillRect(box[0] + box[2] - 14, box[1], 14, box[3]); }
      if (t === "tube") { ctx.fillStyle = a.cap || "#ffcc00"; ctx.fillRect(box[0], box[1], box[2], box[3] * 0.08); }
    }
    ctx.restore();
    return c.toDataURL("image/png");
  }


  /* ---------- richer artwork for the two showcase products (drawn in code, not brand artwork) ---------- */
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  /* Oval brand badge: white rim, red oval, white slanted wordmark */
  function ovalLogo(ctx, cx, cy, w, text, red) {
    const h = w * 0.42;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-0.06);
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(w * 0.012, h * 0.05, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, "#f0102c"); g.addColorStop(1, red);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, w / 2 - w * 0.035, h / 2 - w * 0.035, 0, 0, Math.PI * 2); ctx.fill();
    const fs = fitText(ctx, text, w * 0.74, h * 0.62, "italic 800");
    ctx.font = `italic 800 ${fs}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff"; ctx.fillText(text, 0, h * 0.04);
    ctx.restore();
  }

  /* Chocolate fingers picture, with one finger snapped */
  function fingersPic(ctx, x, y, w, h) {
    const n = 4, fw = w / n;
    for (let i = 0; i < n; i++) {
      const fx = x + i * fw + fw * 0.06, fy = y + (i === n - 1 ? -h * 0.18 : 0), rot = i === n - 1 ? -0.18 : 0;
      ctx.save(); ctx.translate(fx + fw * 0.44, fy + h / 2); ctx.rotate(rot);
      const g = ctx.createLinearGradient(-fw * 0.44, 0, fw * 0.44, 0);
      g.addColorStop(0, "#3d1d0c"); g.addColorStop(0.35, "#7a4322"); g.addColorStop(0.65, "#5b2f16"); g.addColorStop(1, "#2e1508");
      ctx.fillStyle = g; rr(ctx, -fw * 0.44, -h / 2, fw * 0.88, h, fw * 0.16); ctx.fill();
      ctx.fillStyle = "rgba(255,230,200,0.18)"; rr(ctx, -fw * 0.3, -h / 2 + h * 0.06, fw * 0.12, h * 0.86, fw * 0.06); ctx.fill();
      if (i === n - 1) { // wafer layers where it snapped
        ctx.fillStyle = "#e7c38c"; ctx.fillRect(-fw * 0.36, h / 2 - h * 0.1, fw * 0.72, h * 0.08);
        ctx.fillStyle = "#c79a5c"; for (let k = 0; k < 3; k++) ctx.fillRect(-fw * 0.36, h / 2 - h * 0.1 + k * h * 0.027, fw * 0.72, h * 0.008);
      }
      ctx.restore();
    }
  }

  function shine(ctx, w, h, vertical) {
    const g = vertical ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.18, "rgba(255,255,255,0.16)"); g.addColorStop(0.3, "rgba(255,255,255,0)");
    g.addColorStop(0.75, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.18)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  /* KitKat-style wrapper front: logo left, fingers picture right, finger count tab */
  function kitkatWrapper(a, w, h) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#e1001f"); g.addColorStop(0.55, a.bg); g.addColorStop(1, a.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = h * 0.025;
    ctx.beginPath(); ctx.moveTo(w * 0.04, h * 0.9); ctx.bezierCurveTo(w * 0.3, h * 0.8, w * 0.6, h * 0.97, w * 0.96, h * 0.86); ctx.stroke();
    ovalLogo(ctx, w * 0.33, h * 0.45, Math.min(w * 0.44, h * 1.7), a.brand, a.bg2);
    fingersPic(ctx, w * 0.62, h * 0.24, w * 0.28, h * 0.5);
    ctx.fillStyle = "#ffffff"; rr(ctx, w * 0.62, h * 0.08, w * 0.17, h * 0.15, h * 0.04); ctx.fill();
    const fs = fitText(ctx, a.sub || "4 FINGER", w * 0.15, h * 0.1, "800");
    ctx.font = `800 ${fs}px ${FONT}`; ctx.fillStyle = a.bg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(a.sub || "4 FINGER", w * 0.705, h * 0.155);
    ctx.font = `700 ${h * 0.09}px ${FONT}`; ctx.fillStyle = "#fff"; ctx.textAlign = "right"; ctx.fillText("41.5 g", w * 0.95, h * 0.8);
    shine(ctx, w, h, false);
    return c;
  }

  /* Water label: blue gradient, mountain line, splash, brand */
  function waterLabel(a, w, h) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    const half = (x0, ww) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1a8fe3"); g.addColorStop(1, a.bg2);
      ctx.fillStyle = g; ctx.fillRect(x0, 0, ww, h);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath(); ctx.moveTo(x0, h * 0.78);
      for (let i = 0; i <= 20; i++) ctx.lineTo(x0 + (ww * i) / 20, h * (0.62 + (i % 4 < 2 ? 0.05 : 0.12) + 0.03 * Math.sin(i)));
      ctx.lineTo(x0 + ww, h); ctx.lineTo(x0, h); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.moveTo(x0, h * 0.86);
      for (let i = 0; i <= 40; i++) ctx.lineTo(x0 + (ww * i) / 40, h * (0.84 + 0.04 * Math.sin(i / 3)));
      ctx.lineTo(x0 + ww, h); ctx.lineTo(x0, h); ctx.fill();
      const cx = x0 + ww / 2;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `600 ${h * 0.11}px ${FONT}`; ctx.fillStyle = "#ffffff"; ctx.fillText(a.top || "", cx, h * 0.17);
      const fs = fitText(ctx, a.brand, ww * 0.8, h * 0.24, "800");
      ctx.font = `800 ${fs}px ${FONT}`; ctx.fillText(a.brand, cx, h * 0.38);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(cx - ww * 0.25 + i * ww * 0.12, h * 0.56 - (i % 2) * h * 0.04, h * 0.018, h * 0.028, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.font = `700 ${h * 0.09}px ${FONT}`; ctx.fillStyle = a.bg2; ctx.fillText(a.sub || "", cx, h * 0.93);
    };
    half(0, w / 2); half(w / 2, w / 2);
    return c;
  }

  /* Corrugated texture: kraft brown with faint flute lines */
  function kraft(ctx, w, h, base) {
    ctx.fillStyle = base || "#b98d5c"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(${i % 2 ? "255,240,220" : "70,40,10"},${0.04 + (i % 5) * 0.01})`; ctx.fillRect((i * 97.13) % w, (i * 53.7) % h, 2 + (i % 4), 1); }
    ctx.fillStyle = "rgba(60,35,10,0.05)"; for (let x = 0; x < w; x += 7) ctx.fillRect(x, 0, 2, h);
  }

  function upArrows(ctx, x, y, s, col) {
    ctx.strokeStyle = col; ctx.lineWidth = s * 0.08; ctx.lineCap = "round";
    for (const dx of [0, s * 0.45]) { ctx.beginPath(); ctx.moveTo(x + dx, y + s); ctx.lineTo(x + dx, y); ctx.moveTo(x + dx - s * 0.16, y + s * 0.2); ctx.lineTo(x + dx, y); ctx.lineTo(x + dx + s * 0.16, y + s * 0.2); ctx.stroke(); }
    ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(x - s * 0.2, y + s * 1.08); ctx.lineTo(x + s * 0.65, y + s * 1.08); ctx.stroke();
  }

  function recycleMark(ctx, x, y, r, col) {
    ctx.strokeStyle = col; ctx.lineWidth = r * 0.18;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, r, i * 2.09 + 0.25, i * 2.09 + 1.75); ctx.stroke(); }
  }

  /* Shipping case face. info: { name, count, unitText, kind: front|side|top } */
  function caseFace(a, kind, w, h, info) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    kraft(ctx, w, h);
    const ink = "#2b1d12";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = ink;
    if (kind === "top") {
      ctx.fillStyle = "rgba(60,35,10,0.35)"; ctx.fillRect(0, h / 2 - 2, w, 4); // flap seam
      ctx.fillStyle = "rgba(220,200,170,0.55)"; ctx.fillRect(0, h / 2 - h * 0.08, w, h * 0.16); // tape
      return c;
    }
    const big = kind === "front";
    const fs = fitText(ctx, info.name.toUpperCase(), w * 0.8, h * (big ? 0.16 : 0.13), "800");
    ctx.font = `800 ${fs}px ${FONT}`; ctx.fillText(info.name.toUpperCase(), w / 2, h * 0.3);
    ctx.font = `700 ${Math.min(h * 0.12, w * 0.1)}px ${FONT}`; ctx.fillText(`${info.count} × ${info.unitText}`, w / 2, h * 0.52);
    ctx.lineWidth = Math.max(2, h * 0.008); ctx.strokeStyle = ink; ctx.strokeRect(w * 0.06, h * 0.08, w * 0.88, h * 0.84);
    upArrows(ctx, w * 0.1, h * 0.66, Math.min(h * 0.18, w * 0.12), ink);
    recycleMark(ctx, w * 0.84, h * 0.75, Math.min(h * 0.08, w * 0.06), ink);
    if (!big) { // barcode panel on the side
      ctx.fillStyle = "#f4eee4"; ctx.fillRect(w * 0.35, h * 0.64, w * 0.32, h * 0.2);
      ctx.fillStyle = "#111"; for (let i = 0, px = w * 0.37; px < w * 0.65; i++) { const bw = (i * 7) % 3 + 1; ctx.fillRect(px, h * 0.66, bw, h * 0.16); px += bw + 2; }
    } else {
      ctx.font = `600 ${Math.min(h * 0.06, w * 0.05)}px ${FONT}`; ctx.fillText("Recyclable cardboard", w / 2, h * 0.84);
    }
    return c;
  }

  /* Shelf-ready display box faces for the KitKat example. kind: front | back | side | top | lip | inner */
  function displayFace(a, kind, w, h, info) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#e1001f"); g.addColorStop(1, a.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (kind === "inner") { ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(0, 0, w, h); ovalLogo(ctx, w / 2, h * 0.3, Math.min(w * 0.5, h * 0.9), a.brand, a.bg2); return c; }
    if (kind === "lip") {
      ovalLogo(ctx, w * 0.3, h * 0.5, Math.min(w * 0.36, h * 1.9), a.brand, a.bg2);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${h * 0.26}px ${FONT}`; ctx.fillText(`${info.count} × ${a.sub || ""}`, w * 0.72, h * 0.5);
      ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(0, 0, w, Math.max(2, h * 0.03));
      return c;
    }
    if (kind === "top") {
      ovalLogo(ctx, w / 2, h / 2, Math.min(w * 0.6, h * 1.6), a.brand, a.bg2);
      ctx.setLineDash([10, 8]); ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 3; ctx.strokeRect(8, 8, w - 16, h - 16); ctx.setLineDash([]);
      return c;
    }
    if (kind === "front") {
      ovalLogo(ctx, w * 0.5, h * 0.34, Math.min(w * 0.7, h * 1.2), a.brand, a.bg2);
      fingersPic(ctx, w * 0.3, h * 0.56, w * 0.4, h * 0.22);
      ctx.fillStyle = "#fff"; ctx.font = `800 ${Math.min(h * 0.1, w * 0.07)}px ${FONT}`; ctx.fillText(`${info.count} × ${a.sub || ""}`, w * 0.5, h * 0.88);
      // tear-off perforation
      ctx.setLineDash([12, 9]); ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, h * (1 - info.lip)); ctx.lineTo(w, h * (1 - info.lip)); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = `700 ${Math.min(h * 0.045, w * 0.035)}px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillText("TEAR HERE", w * 0.85, h * (1 - info.lip) - h * 0.035);
      shine(ctx, w, h, true);
      return c;
    }
    ovalLogo(ctx, w / 2, h * 0.45, Math.min(w * 0.75, h * 1.4), a.brand, a.bg2);
    if (kind === "back") { ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.min(h * 0.08, w * 0.06)}px ${FONT}`; ctx.fillText(`${info.count} × ${a.sub || ""} · 41.5 g`, w / 2, h * 0.82); }
    return c;
  }

  /* Printed shrink film: clear film with a printed band. Ends get the round opening ("bullseye"). */
  function filmFace(a, kind, w, h, info) {
    const c = canvas(w, h), ctx = c.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(235,245,255,0.16)"; ctx.fillRect(0, 0, w, h);
    if (kind === "end") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.3, h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.3, h * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
      return c;
    }
    if (kind === "top") {
      if (a.kind === "water") { // carry handle print
        ctx.fillStyle = "rgba(10,111,194,0.85)"; ctx.fillRect(0, h * 0.38, w, h * 0.24);
        ctx.fillStyle = "#fff"; ctx.font = `800 ${h * 0.12}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(a.brand, w / 2, h / 2);
      }
      return c;
    }
    const y0 = h * 0.38, bh = h * 0.3;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + bh); g.addColorStop(0, a.kind === "water" ? "#1a8fe3" : a.bg); g.addColorStop(1, a.bg2 || a.bg);
    ctx.globalAlpha = 0.95; ctx.fillStyle = g; ctx.fillRect(0, y0, w, bh); ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.fillRect(0, y0 + bh - bh * 0.12, w, bh * 0.12);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff";
    ctx.font = `600 ${bh * 0.2}px ${FONT}`; ctx.fillText(a.top || "", w * 0.3, y0 + bh * 0.22);
    const fs = fitText(ctx, a.brand, w * 0.45, bh * 0.42, "800");
    ctx.font = `800 ${fs}px ${FONT}`; ctx.fillText(a.brand, w * 0.3, y0 + bh * 0.52);
    ctx.font = `800 ${bh * 0.3}px ${FONT}`; ctx.fillText(`${info.count} × ${a.sub || ""}`, w * 0.74, y0 + bh * 0.45);
    return c;
  }

  return { wrap, face, crimp, stripes, thumb, front, kitkatWrapper, waterLabel, caseFace, displayFace, filmFace, ovalLogo, fingersPic };
})();
