/* NAQAA 3D viewer: the product sitting inside today's pack and the NAQAA pack.
 * Drag to rotate (left/right/up/down), scroll or pinch to zoom. Uses three.js (MIT). */
const Viewer3D = (function () {
  const S = 0.01; // 1 mm = 0.01 scene units
  let renderer, scene, camera, root, el;
  let rotX = -0.45, rotY = 0.75, dist = 4, auto = true, dragging = false, lx = 0, ly = 0;
  const show = { today: true, naqaa: true, product: true };
  const groups = {};

  function init(container) {
    el = container;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe8da, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.3);
    sun.position.set(3, 5, 4);
    scene.add(sun);
    const fillL = new THREE.DirectionalLight(0xffffff, 0.4);
    fillL.position.set(-4, 2, -3);
    scene.add(fillL);
    root = new THREE.Group();
    scene.add(root);

    const c = renderer.domElement;
    c.style.touchAction = "none";
    c.addEventListener("pointerdown", (e) => { dragging = true; auto = false; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); });
    c.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      rotY += (e.clientX - lx) * 0.01;
      rotX = Math.max(-1.5, Math.min(1.5, rotX + (e.clientY - ly) * 0.01));
      lx = e.clientX; ly = e.clientY;
    });
    const up = () => (dragging = false);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("wheel", (e) => { e.preventDefault(); dist = Math.max(0.6, Math.min(20, dist * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });

    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    const loop = () => {
      if (auto) rotY += 0.004;
      root.rotation.set(rotX, rotY, 0, "XYZ");
      camera.position.set(0, 0, dist);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    loop();
  }

  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function dispose(g) {
    if (!g) return;
    g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    root.remove(g);
  }

  /* bottle outline: radius r, height h, returns lathe points (y from -h/2 to h/2) */
  function bottlePoints(r, h) {
    const pts = [];
    const neckR = r * 0.32, body = h * 0.66, shoulder = h * 0.2;
    pts.push(new THREE.Vector2(0.001, -h / 2));
    pts.push(new THREE.Vector2(r * 0.9, -h / 2));
    pts.push(new THREE.Vector2(r, -h / 2 + r * 0.12));
    pts.push(new THREE.Vector2(r, -h / 2 + body));
    for (let i = 1; i <= 8; i++) {
      const k = i / 8;
      pts.push(new THREE.Vector2(r - (r - neckR) * (1 - Math.cos((k * Math.PI) / 2)), -h / 2 + body + shoulder * Math.sin((k * Math.PI) / 2)));
    }
    pts.push(new THREE.Vector2(neckR, h / 2));
    pts.push(new THREE.Vector2(0.001, h / 2));
    return pts;
  }

  function mat(color, opacity) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide });
  }

  function productGroup(prod) {
    const g = new THREE.Group();
    const L = prod.L * S, W = prod.W * S, H = prod.H * S;
    const m = prod.model;
    const add = (geo, color, op = 1, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geo, mat(color, op)); mesh.position.set(x, y, z); g.add(mesh); };
    if (m.type === "fingers") {
      const w = W / m.n;
      for (let i = 0; i < m.n; i++) add(new THREE.BoxGeometry(L, H, w * 0.86), m.color, 1, 0, 0, -W / 2 + w * (i + 0.5));
    } else if (m.type === "grid") {
      const w = W / m.nx, h = H / m.ny;
      for (let i = 0; i < m.nx; i++) for (let j = 0; j < m.ny; j++) add(new THREE.BoxGeometry(L * 0.98, h * 0.9, w * 0.9), j % 2 ? "#b80018" : m.color, 1, 0, -H / 2 + h * (j + 0.5), -W / 2 + w * (i + 0.5));
    } else if (m.type === "cyl" || (m.type === "auto" && prod.round)) {
      add(new THREE.CylinderGeometry(Math.min(L, W) / 2, Math.min(L, W) / 2, H, 48), m.color);
    } else if (m.type === "bottle") {
      const r = (Math.min(L, W) / 2) * 0.96, lvl = H * 0.62; // water up to the shoulder
      add(new THREE.CylinderGeometry(r, r, lvl, 48), m.color, 0.8, 0, -H / 2 + lvl / 2, 0);
    } else {
      add(new THREE.BoxGeometry(L, H, W), m.color);
    }
    return g;
  }

  function packGeometry(outer, shape, liquid) {
    if (outer.kind === "box") return new THREE.BoxGeometry(outer.a * S, outer.c * S, outer.b * S);
    if (outer.kind === "pouch") return new THREE.BoxGeometry(outer.a * S, outer.c * S, outer.b * S);
    if (shape === "bottle" && liquid) return new THREE.LatheGeometry(bottlePoints(outer.d / 2 * S, outer.c * S), 48);
    return new THREE.CylinderGeometry(outer.d / 2 * S, outer.d / 2 * S, outer.c * S, 64, 1, true);
  }

  function packGroup(outer, shape, liquid, color, ghost) {
    const g = new THREE.Group();
    const geo = packGeometry(outer, shape, liquid);
    if (ghost) {
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineDashedMaterial({ color: 0x7a8c84, dashSize: 0.04, gapSize: 0.03 }));
      lines.computeLineDistances();
      g.add(lines);
      geo.dispose();
    } else {
      g.add(new THREE.Mesh(geo, mat(color, 0.28)));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), new THREE.LineBasicMaterial({ color: 0x11694a })));
      if (outer.kind === "pouch") {
        for (const sx of [-1, 1]) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, outer.c * S * 0.15, outer.b * S), mat(color, 0.6));
          fin.position.x = sx * (outer.a * S / 2 + 0.06);
          g.add(fin);
        }
      }
      if (outer.kind === "round" && !(shape === "bottle" && liquid)) {
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(outer.d / 2 * S * 1.01, outer.d / 2 * S * 1.01, 0.12, 64), mat("#1b7f57", 0.55));
        lid.position.y = outer.c * S / 2 - 0.06;
        g.add(lid);
      }
    }
    return g;
  }

  function update(prod, res, materialKey, liquid) {
    if (!root) return;
    ["product", "today", "naqaa"].forEach((k) => { dispose(groups[k]); groups[k] = null; });
    groups.product = productGroup(prod);
    groups.today = packGroup(res.current.outer, res.specCurrent.shape, liquid, "#999", true);
    groups.naqaa = packGroup(res.optimised.outer, res.specOpt.shape, liquid, MATERIALS[materialKey].color, false);
    ["product", "today", "naqaa"].forEach((k) => { groups[k].visible = show[k]; root.add(groups[k]); });
    const o = res.current.outer;
    const size = Math.max(o.a || o.d || 0, o.b || o.d || 0, o.c) * S;
    dist = size * 2.3 + 0.15;
  }

  function toggle(key, on) {
    show[key] = on;
    if (groups[key]) groups[key].visible = on;
  }

  function reset() { rotX = -0.45; rotY = 0.75; auto = true; }

  return { init, update, toggle, reset };
})();
