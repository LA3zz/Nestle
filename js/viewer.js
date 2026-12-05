/* NAQAA 3D viewer v3: realistic packs (labels, PBR materials, studio light, soft shadows).
 * Drag to rotate, scroll to zoom. three.js r160 (MIT). Units: 1 mm = 0.01. */
function createViewer(container, opts = {}) {
  const S = 0.01;
  const hero = !!opts.hero;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);

  // studio environment for reflections
  (function env() {
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x9fb8ad, side: THREE.BackSide })));
    const panel = (w, h, x, y, z, ry, rx, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.y = ry; m.rotation.x = rx; es.add(m);
    };
    panel(6, 3, 0, 4.9, 0, 0, Math.PI / 2, 6);
    panel(3, 4, -4.9, 1, 1, Math.PI / 2, 0, 3);
    panel(3, 4, 4.9, 1, -1, -Math.PI / 2, 0, 2);
    panel(4, 2, 0, 1, 4.9, Math.PI, 0, 1.5);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(es, 0.04).texture;
  })();

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2.5, 5, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const root = new THREE.Group();
  scene.add(root);

  let rotX = hero ? 0.12 : 0.32, rotY = hero ? 0.4 : -0.55, dist = 4, auto = true, dragging = false, lx = 0, ly = 0;
  let anim = null;
  const show = { mode: "naqaa", ghost: true, inside: false, closed: false };
  const parts = {};

  /* ---------- interaction ---------- */
  const c = renderer.domElement;
  c.style.touchAction = hero ? "pan-y" : "none";
  c.addEventListener("pointerdown", (e) => { dragging = true; auto = false; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rotY += (e.clientX - lx) * 0.01;
    if (!hero) rotX = Math.max(-0.9, Math.min(1.3, rotX + (e.clientY - ly) * 0.01));
    lx = e.clientX; ly = e.clientY;
  });
  const up = () => (dragging = false);
  c.addEventListener("pointerup", up);
  c.addEventListener("pointercancel", up);
  if (!hero) c.addEventListener("wheel", (e) => { e.preventDefault(); dist = Math.max(0.5, Math.min(20, dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    c.style.width = w + "px"; c.style.height = h + "px";
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function loop(now) {
    if (auto) rotY += hero ? 0.003 : 0.0025;
    root.rotation.set(0, rotY, 0);
    camera.position.set(0, Math.sin(rotX) * dist, Math.cos(rotX) * dist);
    camera.lookAt(0, 0, 0);
    if (anim) anim.step(now);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- helpers ---------- */
  function tex(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.5, metalness: 0 }, o));
  const phys = (o) => new THREE.MeshPhysicalMaterial(Object.assign({ roughness: 0.4 }, o));
  function mesh(geo, mat, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  }
  function dispose(g) {
    if (!g) return;
    g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    });
    if (g.parent) g.parent.remove(g);
  }
  function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

  /* ---------- inner products ---------- */
  function chocolateFingers(L, W, H, n, color) {
    const g = new THREE.Group();
    const mat = std({ color, roughness: 0.42 });
    const base = H * 0.22;
    const slab = mesh(new THREE.BoxGeometry(L, base, W), mat);
    slab.position.y = -H / 2 + base / 2;
    g.add(slab);
    const fw = W / n;
    for (let i = 0; i < n; i++) {
      const w = fw * 0.84, h = (H - base) * 0.82;
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w * 0.4, h); sh.lineTo(-w * 0.4, h); sh.lineTo(-w / 2, 0);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: L * 0.95, bevelEnabled: true, bevelThickness: h * 0.12, bevelSize: h * 0.1, bevelSegments: 3 });
      geo.translate(0, 0, -L * 0.475);
      geo.rotateY(Math.PI / 2);
      const f = mesh(geo, mat);
      f.position.set(0, -H / 2 + base * 0.95, -W / 2 + fw * (i + 0.5));
      g.add(f);
    }
    return g;
  }

  function innerFor(p, dims) {
    const L = dims.L * S, W = dims.W * S, H = dims.H * S, inn = p.inner || {};
    const t = p.template;
    if (inn.type === "fingers") return chocolateFingers(L, W, H, inn.n, inn.color);
    if (t === "wrapper") return chocolateFingers(L, W, H, 1, "#6b3a1f");
    if (t === "carton") {
      const g = new THREE.Group();
      const bag = mesh(new THREE.BoxGeometry(L * 0.97, H * 0.97, W * 0.95, 8, 8, 8), phys({ color: 0xc9cfd3, metalness: 0.6, roughness: 0.35 }));
      const pos = bag.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setZ(i, z * (1 - 0.25 * Math.pow(Math.abs(x) / (L / 2), 4))); }
      bag.geometry.computeVertexNormals();
      g.add(bag);
      return g;
    }
    const r = Math.min(L, W) / 2;
    const liquid = t === "bottle" || t === "can";
    const fill = t === "bottle" ? 0.68 : t === "jar" ? 0.64 : 0.82;
    const m = liquid
      ? phys({ color: inn.color || "#bfe6ff", roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false })
      : std({ color: inn.color || "#3b2314", roughness: 0.95 });
    const c1 = mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.97, H * fill, 64), m, false);
    c1.position.y = -H / 2 + (H * fill) / 2;
    const g = new THREE.Group();
    g.add(c1);
    return g;
  }

  /* ---------- realistic packs ---------- */
  function wrapperPack(o, art) {
    const g = new THREE.Group();
    const seal = 12 * S, a = o.a * S, b = o.b * S, cc = o.c * S;
    const bodyL = a - 2 * seal;
    const geo = new THREE.BoxGeometry(bodyL, cc, b, 60, 10, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      let y = pos.getY(i);
      const nz = Math.abs(z) / (b / 2), nx = Math.abs(x) / (bodyL / 2);
      y *= 1 - 0.55 * Math.pow(nz, 5);
      const tEnd = smooth(0.8, 1, nx);
      y *= 1 - 0.88 * tEnd;
      y += Math.sin(x * 45 + z * 20) * 0.0005 * (1 - tEnd);
      pos.setY(i, y);
    }
    geo.computeVertexNormals();
    const wrapMat = (map, color) => phys({ map, color: map ? 0xffffff : color, metalness: 0.3, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const topW = 1024, topH = Math.max(128, Math.round((1024 * b) / bodyL));
    const plain = wrapMat(null, art.bg2 || art.bg);
    const frontCv = art.kind === "kitkat" ? Labels.kitkatWrapper(art, topW, topH) : Labels.face(art, "front", topW, topH);
    const mats = [plain, plain, wrapMat(tex(frontCv)), wrapMat(tex(Labels.face(art, "back", topW, topH))), wrapMat(null, art.bg), wrapMat(null, art.bg)];
    const body = mesh(geo, mats);
    g.add(body);
    const crimpMat = phys({ map: tex(Labels.crimp(art.bg2 || art.bg)), metalness: 0.35, roughness: 0.35 });
    const fins = [];
    for (const sx of [-1, 1]) {
      const fin = mesh(new THREE.BoxGeometry(seal, cc * 0.1, b), crimpMat);
      fin.position.x = sx * (bodyL / 2 + seal / 2);
      g.add(fin);
      fins.push(fin);
    }
    g.userData.skin = [body, ...fins];
    return g;
  }

  function cartonPack(o, art) {
    const a = o.a * S, b = o.b * S, cc = o.c * S;
    const res = (w, h) => [Math.round(768 * Math.min(1, w / h)), Math.round(768 * Math.min(1, h / w))];
    const f = res(a, cc), sd = res(b, cc), tp = res(a, b);
    const m = (cv) => std({ map: tex(cv), roughness: 0.55 });
    const mats = [
      m(Labels.face(art, "side", sd[0], sd[1])), m(Labels.face(art, "side", sd[0], sd[1])),
      m(Labels.face(art, "top", tp[0], tp[1])), m(Labels.face(art, "top", tp[0], tp[1])),
      m(Labels.face(art, "front", f[0], f[1])), m(Labels.face(art, "back", f[0], f[1])),
    ];
    const body = mesh(new THREE.BoxGeometry(a, cc, b), mats);
    const g = new THREE.Group();
    g.add(body);
    g.userData.skin = [body];
    return g;
  }

  function jarProfile(R, h) {
    const p = [], neckR = R * 0.8;
    p.push(new THREE.Vector2(0.0001, -h / 2));
    p.push(new THREE.Vector2(R * 0.92, -h / 2));
    p.push(new THREE.Vector2(R, -h / 2 + R * 0.08));
    p.push(new THREE.Vector2(R, h / 2 - h * 0.22));
    for (let i = 1; i <= 8; i++) { const k = i / 8; p.push(new THREE.Vector2(R - (R - neckR) * Math.sin((k * Math.PI) / 2), h / 2 - h * 0.22 + h * 0.1 * k)); }
    p.push(new THREE.Vector2(neckR, h / 2 - h * 0.02));
    p.push(new THREE.Vector2(neckR * 0.94, h / 2));
    return p;
  }

  function bottleProfile(R, h) {
    const p = [], neckR = R * 0.3;
    p.push(new THREE.Vector2(0.0001, -h / 2 + R * 0.05));
    p.push(new THREE.Vector2(R * 0.85, -h / 2));
    p.push(new THREE.Vector2(R, -h / 2 + R * 0.18));
    const body = h * 0.6;
    for (let i = 0; i <= 30; i++) {
      const y = -h / 2 + R * 0.18 + (body * i) / 30;
      const rib = i > 4 && i < 26 && i % 5 === 0 ? 0.94 : 1;
      const waist = 1 - 0.05 * Math.exp(-Math.pow((i - 15) / 4, 2));
      p.push(new THREE.Vector2(R * rib * waist, y));
    }
    const y0 = -h / 2 + R * 0.18 + body, sh = h - (y0 + h / 2) - h * 0.07;
    for (let i = 1; i <= 12; i++) { const k = i / 12; p.push(new THREE.Vector2(neckR + (R - neckR) * Math.cos((k * Math.PI) / 2), y0 + sh * Math.sin((k * Math.PI) / 2))); }
    p.push(new THREE.Vector2(neckR * 1.25, y0 + sh + h * 0.005));
    p.push(new THREE.Vector2(neckR * 1.25, y0 + sh + h * 0.012));
    p.push(new THREE.Vector2(neckR, y0 + sh + h * 0.015));
    p.push(new THREE.Vector2(neckR, h / 2));
    return p;
  }

  function glassMat(material, art) {
    if (material === "aluminium" || material === "tinplate") return std({ color: 0xd7dbde, metalness: 1, roughness: 0.25 });
    if (material === "pp") return std({ color: 0xf4f2ee, roughness: 0.45 });
    if (material === "paperboard") return std({ color: 0xc8a97e, roughness: 0.8 });
    const tint = art.glass || (material === "glass" ? "#cfe6da" : "#d6ecfa");
    return phys({ color: tint, transparent: true, opacity: material === "glass" ? 0.38 : 0.28, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  }

  function capMesh(r, h, color) {
    const side = std({ map: tex(Labels.stripes(color)), roughness: 0.4 });
    const end = std({ color, roughness: 0.35 });
    return mesh(new THREE.CylinderGeometry(r, r, h, 64), [side, end, end]);
  }

  function labelBand(R, h, art) {
    const lh = Math.max(128, Math.round((2048 * h) / (Math.PI * 2 * R)));
    const cv = art.kind === "water" ? Labels.waterLabel(art, 2048, lh) : Labels.wrap(art, 2048, lh);
    return mesh(new THREE.CylinderGeometry(R, R, h, 96, 1, true), std({ map: tex(cv), roughness: 0.45 }));
  }

  function jarPack(o, art, material) {
    const g = new THREE.Group();
    const R = (o.d / 2) * S, h = o.c * S;
    const body = mesh(new THREE.LatheGeometry(jarProfile(R, h * 0.9), 96), glassMat(material, art));
    body.position.y = -h * 0.05;
    const band = labelBand(R * 1.006, h * 0.42, art);
    band.position.y = -h * 0.12;
    const lid = capMesh(R * 0.84, h * 0.12, art.cap || "#c8102e");
    lid.position.y = h / 2 - h * 0.06;
    g.add(body, band, lid);
    g.userData.skin = [band, lid];
    g.userData.clear = true;
    return g;
  }

  function bottlePack(o, art, material) {
    const g = new THREE.Group();
    const R = (o.d / 2) * S, h = o.c * S;
    const body = mesh(new THREE.LatheGeometry(bottleProfile(R, h * 0.95), 96), glassMat(material, art));
    body.position.y = -h * 0.025;
    const band = labelBand(R * 1.006, h * 0.2, art);
    band.position.y = -h * 0.05;
    const cap = capMesh(R * 0.36, h * 0.06, art.cap || "#0072ce");
    cap.position.y = h / 2 - h * 0.03;
    g.add(body, band, cap);
    g.userData.skin = [band];
    g.userData.clear = true;
    return g;
  }

  function tinPack(o, art) {
    const g = new THREE.Group();
    const R = (o.d / 2) * S, h = o.c * S;
    const metal = std({ color: 0xd5d9dc, metalness: 1, roughness: 0.28 });
    const cv = Labels.wrap(art, 2048, Math.round((2048 * h * 0.86) / (Math.PI * 2 * R)));
    const body = mesh(new THREE.CylinderGeometry(R, R, h * 0.86, 96), [std({ map: tex(cv), roughness: 0.35, metalness: 0.2 }), metal, metal]);
    body.position.y = -h * 0.03;
    g.add(body);
    for (const y of [-h / 2 + h * 0.01, h / 2 - h * 0.11]) {
      const rim = mesh(new THREE.TorusGeometry(R * 1.005, h * 0.012, 12, 96), metal);
      rim.rotation.x = Math.PI / 2; rim.position.y = y; g.add(rim);
    }
    const lid = capMesh(R * 1.03, h * 0.09, art.cap || "#0a3d91");
    lid.position.y = h / 2 - h * 0.045;
    g.add(lid);
    g.userData.skin = [body, lid];
    return g;
  }

  function canPack(o, art) {
    const g = new THREE.Group();
    const R = (o.d / 2) * S, h = o.c * S;
    const metal = std({ color: 0xdfe3e6, metalness: 1, roughness: 0.22 });
    const bh = h * 0.8;
    const cv = Labels.wrap(art, 2048, Math.round((2048 * bh) / (Math.PI * 2 * R)));
    const body = mesh(new THREE.CylinderGeometry(R, R, bh, 96), [phys({ map: tex(cv), metalness: 0.6, roughness: 0.25, clearcoat: 0.8 }), metal, metal]);
    body.position.y = -h / 2 + h * 0.07 + bh / 2;
    const top = mesh(new THREE.CylinderGeometry(R * 0.82, R, h * 0.11, 96), metal);
    top.position.y = -h / 2 + h * 0.07 + bh + h * 0.055;
    const lip = mesh(new THREE.TorusGeometry(R * 0.82, h * 0.012, 10, 96), metal);
    lip.rotation.x = Math.PI / 2; lip.position.y = top.position.y + h * 0.055;
    const bot = mesh(new THREE.CylinderGeometry(R, R * 0.85, h * 0.07, 96), metal);
    bot.position.y = -h / 2 + h * 0.035;
    g.add(body, top, lip, bot);
    g.userData.skin = [body, top, bot, lip];
    return g;
  }

  function realisticPack(p, outer, material) {
    switch (p.template) {
      case "wrapper": return wrapperPack(outer, p.art);
      case "carton": return cartonPack(outer, p.art);
      case "jar": return jarPack(outer, p.art, material);
      case "bottle": return bottlePack(outer, p.art, material);
      case "can": return canPack(outer, p.art);
      default: return tinPack(outer, p.art);
    }
  }

  /* One unit (pack + visible contents), local axes: x = length, y = height, z = depth. */
  function unitProto(p, input) {
    const round = !!ROUND[p.template];
    const outer = round ? { kind: "round", d: input.L, c: input.H } : { kind: "box", a: input.L, b: input.W, c: input.H };
    const g = new THREE.Group();
    const pack = realisticPack(p, outer, input.material);
    g.add(pack);
    if (pack.userData.clear) {
      const inner = innerFor(p, { L: input.L * 0.94, W: input.W * 0.94, H: input.H * 0.9 });
      inner.position.y = -input.H * S * 0.05;
      g.add(inner);
    }
    return g;
  }

  /* Rotation that lays the unit's L/H/W along the world axes named by perm (e.g. "LWH": x=L, y=W, z=H). */
  function permQuat(perm) {
    const e = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
    const cx = e[perm.indexOf("L")].clone(), cy = e[perm.indexOf("H")].clone(), cz = e[perm.indexOf("W")].clone();
    if (cx.clone().cross(cy).dot(cz) < 0) cz.negate();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(cx, cy, cz));
  }

  function faceMats(canvases, opts = {}) {
    return canvases.map((cv) => (cv ? std(Object.assign({ map: tex(cv), roughness: 0.75 }, opts)) : std({ color: 0xb98d5c, roughness: 0.85 })));
  }
  const cvRes = (w, h, base = 768) => [Math.max(64, Math.round(base * Math.min(1, w / h))), Math.max(64, Math.round(base * Math.min(1, h / w)))];

  /* Box faces in BoxGeometry order: +x, -x, +y, -y, +z (front), -z */
  function texturedBox(x, y, z, painter) {
    const fx = cvRes(z, y), fy = cvRes(x, z), fz = cvRes(x, y);
    const mats = faceMats([
      painter("side", fx[0], fx[1]), painter("side", fx[0], fx[1]),
      painter("top", fy[0], fy[1]), painter("bottom", fy[0], fy[1]),
      painter("front", fz[0], fz[1]), painter("back", fz[0], fz[1]),
    ]);
    return mesh(new THREE.BoxGeometry(x, y, z), mats);
  }

  /* Open shelf-ready tray: low front lip, sloped sides, full back. Thickness t (scene units). */
  function displayTray(x, y, z, t, art, info) {
    const g = new THREE.Group();
    const lipH = y * info.lip;
    const red = (kind, w, h) => std({ map: tex(Labels.displayFace(art, kind, ...cvRes(w, h, 512), info)), roughness: 0.55 });
    const base = mesh(new THREE.BoxGeometry(x, t, z), std({ color: 0x9e0014, roughness: 0.7 }));
    base.position.y = -y / 2 + t / 2;
    const back = mesh(new THREE.BoxGeometry(x, y, t), [red("side", t, y), red("side", t, y), red("side", x, t), red("side", x, t), red("inner", x, y), red("back", x, y)]);
    back.position.set(0, 0, -z / 2 + t / 2);
    const front = mesh(new THREE.BoxGeometry(x, lipH, t), [red("side", t, lipH), red("side", t, lipH), red("side", x, t), red("side", x, t), red("lip", x, lipH), red("inner", x, lipH)]);
    front.position.set(0, -y / 2 + lipH / 2, z / 2 - t / 2);
    g.add(base, back, front);
    for (const sx of [-1, 1]) {
      const sh = new THREE.Shape();
      sh.moveTo(-z / 2, -y / 2); sh.lineTo(z / 2, -y / 2); sh.lineTo(z / 2, -y / 2 + lipH); sh.lineTo(-z / 2 + z * 0.25, y / 2); sh.lineTo(-z / 2, y / 2); sh.lineTo(-z / 2, -y / 2);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
      geo.rotateY(-Math.PI / 2);
      geo.translate(sx > 0 ? x / 2 : -x / 2 + t, 0, 0);
      const m = mesh(geo, std({ color: 0xc8001a, roughness: 0.55 }));
      g.add(m);
    }
    g.userData.skin = [];
    return g;
  }

  /* Rounded shrink-film skin with printed band and open ends */
  function filmSkin(x, y, z, art, info) {
    const geo = new THREE.BoxGeometry(x, y, z, 24, 16, 24);
    const pos = geo.attributes.position, r = Math.min(x, y, z) * 0.08;
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
      const nx = Math.abs(px) / (x / 2), ny = Math.abs(py) / (y / 2), nz = Math.abs(pz) / (z / 2);
      // pull in the edges a little so the film looks shrunk around the bottles
      const k = Math.max(0, Math.min(nx, nz) - 0.85) / 0.15, ky = Math.max(0, ny - 0.85) / 0.15;
      px *= 1 - 0.04 * ky * nx; pz *= 1 - 0.04 * ky * nz;
      py *= 1 - 0.03 * k;
      pos.setXYZ(i, px + Math.sin(py * 60 + pz * 30) * 0.0006, py, pz);
    }
    geo.computeVertexNormals();
    const longX = x >= z;
    const fm = (kind, w, h) => phys({ map: tex(Labels.filmFace(art, kind, ...cvRes(w, h, 768), info)), transparent: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
    const mats = [
      fm(longX ? "end" : "side", z, y), fm(longX ? "end" : "side", z, y), fm("top", x, z), fm("top", x, z),
      fm(longX ? "side" : "end", x, y), fm(longX ? "side" : "end", x, y),
    ];
    const m = mesh(geo, mats, false);
    m.renderOrder = 2;
    return m;
  }

  function trayMesh(x, z, h, t, color) {
    const g = new THREE.Group();
    const mat = std({ color: color || 0xb98d5c, roughness: 0.85 });
    const b = mesh(new THREE.BoxGeometry(x, t, z), mat); b.position.y = t / 2; g.add(b);
    for (const [w, d, px, pz] of [[x, t, 0, z / 2 - t / 2], [x, t, 0, -z / 2 + t / 2], [t, z, x / 2 - t / 2, 0], [t, z, -x / 2 + t / 2, 0]]) {
      const wall = mesh(new THREE.BoxGeometry(w, h, d), mat); wall.position.set(px, h / 2, pz); g.add(wall);
    }
    return g;
  }

  /* Whole pack: units in their grid + the case, tray or film. Origin on the floor, centred. */
  function buildPack(p, input, pack, opts = {}) {
    const g = new THREE.Group();
    const [ox, oy, oz] = pack.outer.map((v) => v * S);
    const [dx, dy, dz] = pack.unitD.map((v) => v * S);
    const [nx, ny, nz] = pack.grid;
    const wall = pack.format === "display" || pack.format === "carton" ? pack.grade.t * S : 0;
    const floor = wall + (pack.tray ? pack.tray.grade.t * S : 0);
    const proto = unitProto(p, input);
    const q = permQuat(pack.perm);
    const units = [];
    const max = 240;
    const ix = (nx * dx) / 2, iz = (nz * dz) / 2;
    let count = 0;
    for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      if (count++ >= max) break;
      const u = proto.clone();
      u.quaternion.copy(q);
      u.position.set(-ix + dx * (i + 0.5), floor + 1 * S + dy * (j + 0.5), -iz + dz * (k + 0.5));
      u.userData.y = u.position.y;
      g.add(u);
      units.push(u);
    }
    const info = { name: input.name, count: pack.n, unitText: input.unitText, lip: 0.34 };
    const skins = [];
    const open = opts.open !== false;
    if (pack.format === "display") {
      if (open) {
        const tray = displayTray(ox, oy, oz, Math.max(wall, 0.012), p.art, info);
        tray.position.y = oy / 2; g.add(tray); skins.push(tray);
      } else {
        const box = texturedBox(ox, oy, oz, (kind, w, h) => (kind === "bottom" ? null : Labels.displayFace(p.art, kind, w, h, info)));
        box.position.y = oy / 2; g.add(box); skins.push(box);
      }
    } else if (pack.format === "carton") {
      const box = texturedBox(ox, oy, oz, (kind, w, h) => (kind === "bottom" ? null : Labels.caseFace(p.art, kind === "back" ? "front" : kind, w, h, info)));
      box.position.y = oy / 2; g.add(box); skins.push(box);
    } else {
      if (pack.tray) { const tr = trayMesh(ox, oz, pack.tray.h * S, pack.tray.grade.t * S); g.add(tr); }
      const film = filmSkin(ox * 1.005, oy * 1.005, oz * 1.005, p.art, info);
      film.position.y = (oy * 1.005) / 2; g.add(film); skins.push(film);
    }
    g.userData = { units, skins, size: [ox, oy, oz], film: pack.format.startsWith("shrink"), display: pack.format === "display" && open };
    return g;
  }

  function ghostBox(outer) {
    const [x, y, z] = outer.map((v) => v * S);
    const geo = new THREE.BoxGeometry(x, y, z);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineDashedMaterial({ color: 0x5f736a, dashSize: 0.05, gapSize: 0.035 }));
    lines.computeLineDistances();
    geo.dispose();
    lines.position.y = y / 2;
    const g = new THREE.Group(); g.add(lines);
    return g;
  }

  function setSkinOpacity(g, op) {
    (g.userData.skins || []).forEach((sk) => sk.traverse((m) => {
      if (!m.material) return;
      (Array.isArray(m.material) ? m.material : [m.material]).forEach((mt) => {
        if (mt.userData.baseOp === undefined) mt.userData.baseOp = mt.transparent ? mt.opacity : 1;
        const target = mt.userData.baseOp * op;
        mt.transparent = mt.transparent || target < 1; mt.opacity = target; mt.depthWrite = target >= 1 && !g.userData.film; mt.needsUpdate = true;
      });
      m.castShadow = op > 0.5;
    }));
  }

  function applyInside() {
    const g = parts.naqaa;
    if (!g || anim) return;
    setSkinOpacity(g, show.inside ? (g.userData.film ? 0.35 : 0.14) : 1);
  }

  function frame(size) {
    dist = size * 2.5 + 0.3;
    key.position.set(size * 2, size * 4.5, size * 3);
    key.shadow.camera.left = key.shadow.camera.bottom = -size * 1.6;
    key.shadow.camera.right = key.shadow.camera.top = size * 1.6;
    key.shadow.camera.near = 0.01;
    key.shadow.camera.far = size * 12;
    key.shadow.camera.updateProjectionMatrix();
  }

  /* ---------- public ---------- */
  function update(p, input, result, animate = true) {
    root.children.slice().forEach((ch) => dispose(ch));
    parts.naqaa = parts.today = null;
    const pack = show.mode === "today" ? result.today : result.naqaa;
    const other = show.mode === "today" ? result.naqaa : result.today;
    if (!pack) return;
    const g = buildPack(p, input, pack, { open: !show.closed });
    parts.naqaa = g;
    root.add(g);
    if (other) { parts.today = ghostBox(other.outer); parts.today.visible = show.ghost; root.add(parts.today); }
    const h = Math.max(pack.outer[1], other ? other.outer[1] : 0) * S;
    root.position.y = -h / 2;
    ground.position.y = root.position.y - 0.001;
    frame(Math.max(...pack.outer, ...(other ? other.outer : [])) * S);
    if (animate) {
      setSkinOpacity(g, 0);
      const t0 = performance.now() + 200;
      const n = g.userData.units.length;
      const per = Math.min(60, 1400 / Math.max(1, n));
      anim = {
        t0, dur: n * per + 900,
        step(now) {
          g.userData.units.forEach((u, i) => {
            const k = Math.max(0, Math.min(1, (now - t0 - i * per) / 450));
            const e = 1 - Math.pow(1 - k, 3);
            u.position.y = u.userData.y + (1 - e) * 0.9;
            u.visible = k > 0;
          });
          const ks = Math.max(0, Math.min(1, (now - t0 - n * per - 100) / 700));
          setSkinOpacity(g, ks);
          if (ks >= 1) { anim = null; applyInside(); }
        },
      };
      g.userData.units.forEach((u) => (u.visible = false));
    } else { anim = null; applyInside(); }
  }

  /* Hero: two finished packs side by side */
  function showcase(list) {
    root.children.slice().forEach((ch) => dispose(ch));
    let maxH = 0, span = 0;
    const built = list.map(({ p, input, pack }) => { const g = buildPack(p, input, pack, { open: true }); maxH = Math.max(maxH, pack.outer[1] * S); span += Math.max(pack.outer[0], pack.outer[2]) * S; return g; });
    root.position.y = -maxH / 2;
    ground.position.y = root.position.y - 0.001;
    let x = -span / 2 - 0.15 * (built.length - 1) / 2;
    built.forEach((g, i) => {
      const w = Math.max(...g.userData.size.filter((_, k) => k !== 1));
      g.position.set(x + w / 2, 0, i % 2 ? -0.1 : 0.1);
      g.rotation.y = i % 2 ? -0.35 : 0.35;
      x += w + 0.3;
      root.add(g);
    });
    dist = Math.max(span * 1.9, maxH * 3.2) + 1;
    key.position.set(3, 6, 4);
    key.shadow.camera.left = key.shadow.camera.bottom = -4;
    key.shadow.camera.right = key.shadow.camera.top = 4;
    key.shadow.camera.far = 25;
    key.shadow.camera.updateProjectionMatrix();
  }

  function toggle(k, on) {
    show[k] = on;
    if (k === "ghost" && parts.today) parts.today.visible = on;
    if (k === "inside") applyInside();
  }
  function setMode(m) { show.mode = m; }
  function reset() { rotX = 0.42; rotY = -0.6; auto = true; }
  return { update, showcase, toggle, setMode, reset };
}
