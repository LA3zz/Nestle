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

  return { wrap, face, crimp, stripes, thumb, front };
})();
