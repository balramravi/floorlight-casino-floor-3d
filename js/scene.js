/* 3D floor. Units are metres. Exposes S: { flyTo, project, setColour, ... } */
const S = (() => {
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color();
  const envDay = MD.env(renderer, false), envNight = MD.env(renderer, true);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  const DIR = new THREE.Vector3(1, 1.05, 1).normalize().multiplyScalar(140);
  cam.position.copy(DIR);
  const ctl = new THREE.OrbitControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, dampingFactor: .12, minZoom: .6, maxZoom: 14, minPolarAngle: .35, maxPolarAngle: 1.25, screenSpacePanning: false });
  ctl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  ctl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

  /* light: warm key with soft shadows, cool fill, coloured pools at night */
  const hemi = new THREE.HemisphereLight(0xfff8ee, 0x8d7468, .3), sun = new THREE.DirectionalLight(0xffe9cc, 2.1), fill = new THREE.DirectionalLight(0xbfd2ff, .28);
  sun.position.set(-26, 52, 22); fill.position.set(40, 30, 10); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 36, bottom: -36, near: 1, far: 130 }); scene.add(hemi, sun, fill);
  const glows = [[-21, -12, 0xff4f9a], [-3, -10, 0x3fb4ff], [-15, 9, 0xa65cff], [18, 2, 0xffb957], [17, -13, 0xffcf7d]].map(([x, z, c]) => { const l = new THREE.PointLight(c, 2.6, 24, 1.5); l.position.set(x, 5.5, z); l.visible = false; scene.add(l); return l; });

  const { M, at, add: mAdd, RB, Cy } = MD, place = (g, x, y, z, ry = 0) => { g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
  const box = (w, h, d, m, x, y, z, p = scene, r = .02) => mAdd(p, at(RB(w, h, d, r, 2), x, y + h / 2, z), m), cyl = (r, h, m, x, y, z, p = scene, r2 = r) => mAdd(p, at(Cy(r, h, r2), x, y + h / 2, z), m);
  const flatP = (w, d, m, x, y, z, p = scene) => { const o = mAdd(p, at(new THREE.PlaneGeometry(w, d), x, y, z, -Math.PI / 2), m, false); return o; };
  const rep = (t, x, y) => { t.repeat.set(x, y); return t; };

  /* ---- floor, carpet, shell ---- */
  const ground = flatP(400, 400, MD.std(0xb9b0a8, .95), 0, -.35, 0); ground.material.map = rep(MD.tex(512, 512, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(60,50,44,${MD.R() * .09})`; g.fillRect(MD.R() * w, MD.R() * w, 2, 2); } g.strokeStyle = 'rgba(70,60,52,.22)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); }), 130, 130);
  const slabM = new THREE.MeshStandardMaterial({ map: rep(MD.marble(), 15, 10), roughness: .13, metalness: .04 });
  box(62, .35, 42, MD.std(0xcfc4b5, .6), 0, -.352, 0); flatP(61.6, 41.6, slabM, 0, .002, 0);
  const trim = new THREE.Group();
  const rug = (x0, z0, x1, z1, t) => { const w = x1 - x0, d = z1 - z0; rep(t, w / 4.4, d / 4.4); flatP(w, d, new THREE.MeshStandardMaterial({ color: 0xa8a0a2, map: t, roughness: 1, bumpMap: MD.fibre, bumpScale: .012 }), (x0 + x1) / 2, .02, (z0 + z1) / 2);
    for (const [a, b, c, e] of [[w + .24, .12, 0, -d / 2], [w + .24, .12, 0, d / 2], [.12, d, -w / 2, 0], [.12, d, w / 2, 0]]) mAdd(trim, at(RB(a, .035, b, .012, 1), (x0 + x1) / 2 + c, .018, (z0 + z1) / 2 + e), M.brass, false); };
  rug(-30, -18.5, 4.2, 17, MD.carpet('#5c1a35', '#7b2a49', '#c4955a', '#3a1024'));
  rug(7.4, -7.6, 29.4, 13.4, MD.carpet('#12363f', '#1d4d58', '#c19a5b', '#0a232a'));
  scene.add(MD.bake(trim));
  const wallT = MD.tex(512, 512, (g, w) => { g.fillStyle = '#efe5d7'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(120,96,72,.10)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.ellipse(32 + i * 64, 32 + j * 64 + (i % 2) * 32, 14, 24, 0, 0, 7); g.fill(); } });
  const shell = new THREE.Group(), wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: .75 });
  const wall = (len, alongX) => { const g = new THREE.Group(); const b = mAdd(g, at(new THREE.BoxGeometry(len, 4.2, .4), 0, 2.1, -.2), wallM); const u = b.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * len / 3, u.getY(i) * 1.4);
    box(len, 1.05, .06, M.wood, 0, 0, .02, g); box(len, .07, .12, M.brass, 0, 1.05, .04, g); box(len, .16, .12, M.black, 0, 0, .05, g); box(len + .1, .16, .56, M.brass, 0, 4.2, -.2, g); for (let x = -len / 2 + 1.5; x < len / 2; x += 2) box(.05, .8, .03, M.brass, x, .16, .06, g); return g; };
  const wA = wall(61.4); wA.position.set(0, 0, -20.6); const wB = wall(41.4); wB.rotation.y = Math.PI / 2; wB.position.set(-30.6, 0, 0); shell.add(wA, wB);
  for (const [w, d, x, z] of [[.4, 42, 31, 0], [26, .4, -18, 21], [26, .4, 18, 21]]) { box(w, .75, d, MD.std(0xe9dfd1, .6), x, 0, z, shell); box(w + .08, .06, d + .08, M.brass, x, .75, z, shell); }
  const wash = MD.tex(128, 256, (g) => { const q = g.createRadialGradient(64, 200, 4, 64, 150, 150); q.addColorStop(0, 'rgba(255,214,150,.95)'); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 256); }), washM = new THREE.MeshBasicMaterial({ map: wash, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .28, toneMapped: false });
  const washG = new THREE.Group(); const lampAt = (x, z, ry) => { const c = Math.cos(ry), q = Math.sin(ry); mAdd(washG, at(new THREE.PlaneGeometry(2.6, 3), x + q * .1, 2.72, z + c * .1, 0, ry), washM, false); const h = new THREE.Group(); box(.14, .3, .12, M.brass, 0, 1.75, .12, h); mAdd(h, at(Cy(.09, .22, .13), 0, 2.16, .16), M.lamp, false); h.position.set(x, 0, z); h.rotation.y = ry; shell.add(h); };
  for (let x = -27; x < 8; x += 5) lampAt(x, -20.6, 0); for (let z = -16; z < 20; z += 5) lampAt(-30.6, z, Math.PI / 2);
  const art = i => new THREE.MeshStandardMaterial({ roughness: .8, map: MD.tex(512, 320, (g, w, h) => { const C = [['#5c1a35', '#c4955a', '#f0d9b5'], ['#12363f', '#5b9aa0', '#f1e3c7'], ['#c4955a', '#5c1a35', '#fff1d6']][i % 3]; g.fillStyle = C[0]; g.fillRect(0, 0, w, h); for (let k = 0; k < 7; k++) { g.fillStyle = C[1 + k % 2]; g.globalAlpha = .5; g.beginPath(); g.ellipse(MD.R() * w, MD.R() * h, 40 + MD.R() * 90, 30 + MD.R() * 70, MD.R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }) });
  for (let i = 0; i < 6; i++) { const x = -24.5 + i * 5; box(2.5, 1.5, .08, M.brass, x, 1.75, -20.5, shell); mAdd(shell, at(new THREE.PlaneGeometry(2.34, 1.34), x, 2.5, -20.445), art(i), false); }
  scene.add(MD.bake(shell), MD.bake(washG));

  /* ---- entrance, drive, plants ---- */
  const out = new THREE.Group(); box(10.4, .06, 5.2, MD.std(0x6a1f3d, 1), 0, -.35, 24.4, out); for (const x of [-5, 5]) for (const z of [21.4, 26.6]) { cyl(.17, 3.9, M.brass, x, -.35, z, out); cyl(.3, .3, M.stone, x, -.35, z, out); cyl(.26, .14, M.brass, x, 3.4, z, out); }
  box(11.4, .42, 6.4, M.ivory, 0, 3.55, 24, out, .06); box(11.5, .07, 6.5, M.brass, 0, 3.52, 24, out); for (let i = 0; i < 12; i++) mAdd(out, at(MD.Sp(.055, 8, 6), -5.2 + i * .945, 3.5, 27.26), M.lamp, false); mAdd(out, at(new THREE.PlaneGeometry(7, .78), 0, 4.36, 27.0), MD.sign('The Juniper', 7, .78), false); box(7.2, .92, .1, M.brass, 0, 3.9, 26.92, out);
  const roadM = MD.std(0x4b494b, .92); box(150, .05, 8, roadM, 0, -.35, 32, out); for (const z of [27.85, 36.15]) box(150, .12, .3, MD.std(0xb8afa4, .9), 0, -.35, z, out); for (let i = 0; i < 24; i++) box(2.4, .01, .13, MD.std(0xe9e3da, .8), -69 + i * 6, -.3, 32, out); scene.add(MD.bake(out));
  const P1 = [MD.plant('palm', 1.45), MD.plant('bush', 1.1), MD.plant('bush', 1.35)], pl = (k, x, z, y = 0, r = x * 3) => place(P1[k].clone(), x, y, z, r);
  const PLANTS = [[-28.6, 18.6], [-7, 19.2], [7, 19.2], [29, 18.6], [5.8, -9.2], [29.4, -9.2], [5.8, 15], [29.2, 15.4], [-27.6, -19.3], [5.6, -19.2]]; PLANTS.forEach(p => pl(0, ...p));
  for (let i = 0; i < 9; i++) { const x = -44 + i * 11; if (Math.abs(x) > 9) pl(2, x, 24.5, -.35); if (i < 7) pl(1, 34, -20 + i * 7, -.35); }
  [[-3, 29.7, 0x1d2c40], [3.6, 29.7, 0xe9e6e0], [-17, 30, 0x8a1230], [21, 34, 0x868d94], [-31, 34, 0xc8a15a], [36, 30, 0x1f4c55]].forEach(([x, z, c], i) => place(MD.car(c), x, -.31, z, z > 32 ? Math.PI : 0));

  /* ---- slot machines (instanced parts) ---- */
  const N = D.slots.length, o3 = new THREE.Object3D(), col = new THREE.Color(), m4 = new THREE.Matrix4();
  const inst = (g, m, n, sh = true) => { const i = new THREE.InstancedMesh(g, m, n); i.castShadow = sh; i.receiveShadow = true; i.frustumCulled = false; scene.add(i); return i; };
  const put = (im, i, s, y = 0) => { m4.makeRotationY(s.r); m4.setPosition(s.x, y, s.z); im.setMatrixAt(i, m4); };
  const Q = MD.SLOT, paintM = MD.std(0xffffff, .28, .3), shellI = inst(Q.shell, paintM, N), ledI = inst(Q.led, new THREE.MeshBasicMaterial({ toneMapped: false }), N, false);
  const parts = [shellI, ledI, inst(Q.gloss, M.gloss, N), inst(Q.metal, M.chrome, N, false), inst(Q.deck, MD.deckM, N, false), inst(MD.CHAIR.leather, M.leather, N), inst(MD.CHAIR.metal, M.chrome, N, false)];
  const hit = inst(new THREE.BoxGeometry(.9, 2.5, 1), new THREE.MeshBasicMaterial({ visible: false }), N, false); { const g = hit.geometry; g.translate(0, 1.25, 0); }
  const cnt = [0, 0, 0, 0, 0, 0], idx = [0, 0, 0, 0, 0, 0]; D.slots.forEach(s => cnt[s.g]++);
  const faces = [['main', MD.main], ['upper', MD.upper], ['belly', MD.upper], ['sign', MD.signs]].map(([k, m]) => m.map((mm, i) => inst(Q[k], mm, cnt[i], false)));
  D.slots.forEach((s, i) => { parts.forEach(p => put(p, i, s)); put(hit, i, s); faces.forEach(f => put(f[s.g], idx[s.g], s)); idx[s.g]++; });
  /* soft contact shade under everything that stands on the floor */
  const blobT = MD.tex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 14, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.55, 'rgba(0,0,0,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 }), blobG = at(new THREE.PlaneGeometry(1, 1), 0, 0, 0, -Math.PI / 2);
  const blobs = inst(blobG, blobM, N * 2 + 60, false); let bn = 0; const blob = (x, z, w, d, r = 0) => { o3.position.set(x, .042, z); o3.rotation.set(0, r, 0); o3.scale.set(w, 1, d); o3.updateMatrix(); blobs.setMatrixAt(bn++, o3.matrix); };
  D.slots.forEach(s => { blob(s.x, s.z, 1.5, 1.35, s.r); blob(s.x + Math.sin(s.r), s.z + Math.cos(s.r), .8, .8); });
  let mode = 'occupancy';
  const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
  const colourOf = s => s.status === 'down' ? new THREE.Color(0xd02a18) : mode === 'occupancy' ? new THREE.Color(s.status === 'busy' ? 0x0c8a56 : 0xe4dccf)
    : mode === 'coin' ? lerpC(0xf0e4cf, 0xb4540a, (s.coin - 1800) / 13000) : (d => d < 0 ? lerpC(0xf0ebe2, 0xb3304f, -d / 6) : lerpC(0xf0ebe2, 0x1f7a8c, d / 6))(s.win / s.coin * 100 - s.theo);
  const paint = () => { D.slots.forEach((s, i) => { const c = colourOf(s); shellI.setColorAt(i, c); ledI.setColorAt(i, col.copy(c).lerp(new THREE.Color(0xffffff), .4)); }); shellI.instanceColor.needsUpdate = ledI.instanceColor.needsUpdate = true; };

  /* ---- tables, cashier, kiosks, bar ---- */
  const hits = [], wheels = [], hitBox = (w, h, d, it) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); o.position.set(it.x, h / 2, it.z); o.userData.item = it; scene.add(o); hits.push(o); };
  D.tables.forEach((t, ti) => { t.model = place(MD.table(t, ti), t.x, 0, t.z); t.model.traverse(o => o.userData.live && wheels.push(o)); t.seatPos = t.seatPos.map(([x, z, a]) => [t.x + x, t.z + z, a]); hitBox(4.4, 1.5, 3.4, t); blob(t.x, t.z, 5.4, 3.8); });
  D.kiosks.forEach(k => { k.model = place(MD.kiosk(), k.x, 0, k.z); hitBox(1.4, 2.2, 1.2, k); blob(k.x, k.z, 1.7, 1.4); });
  D.cage.model = place(MD.cage(), 16.5, 0, -16.6); hitBox(15, 3.4, 1.4, { ...D.cage, z: -16.6 }); hits[hits.length - 1].userData.item = D.cage; blob(16.5, -16.4, 17, 2.4);
  { const v = new THREE.Group(); box(4.6, 3.3, 4.4, M.ivory, 27, 0, -18, v, .05); box(4.7, .1, 4.5, M.brass, 27, 3.3, -18, v); const T = (g, m, z) => mAdd(v, at(g, 27, 1.5, z, Math.PI / 2), m); T(Cy(1.28, .14, 1.28, 48), M.black, -15.76); T(Cy(1.12, .26, 1.12, 48), M.steel, -15.7); T(Cy(.8, .3, .8, 48), M.chrome, -15.68); for (let i = 0; i < 12; i++) mAdd(v, at(Cy(.06, .08, .06, 12), 27 + Math.sin(i * Math.PI / 6) * .97, 1.5 + Math.cos(i * Math.PI / 6) * .97, -15.55, Math.PI / 2), M.brass); mAdd(v, at(new THREE.TorusGeometry(.36, .03, 10, 32), 27, 1.5, -15.4), M.brass); for (let i = 0; i < 3; i++) mAdd(v, at(Cy(.02, .72), 27, 1.5, -15.4, 0, 0, i * Math.PI / 3), M.brass); scene.add(MD.bake(v)); }
  for (let i = 0; i < 6; i++) { const x = 11 + i * 2.4; cyl(.13, .03, M.brass, x, 0, -14.4); cyl(.025, .95, M.brass, x, 0, -14.4); mAdd(scene, at(MD.Sp(.05), x, .97, -14.4), M.brass); if (i < 5) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, .9, -14.4), new THREE.Vector3(x + 1.2, .5, -14.4), new THREE.Vector3(x + 2.4, .9, -14.4)); mAdd(scene, new THREE.TubeGeometry(c, 16, .028, 8), MD.std(0x7a1a38, .85)); } }
  { const b = new THREE.Group(), ring = (r0, r1, h, m, y) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2); const q = new THREE.Path(); q.absarc(0, 0, r0, 0, Math.PI * 2); s.holes.push(q); mAdd(b, at(new THREE.ExtrudeGeometry(s, { depth: h, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 56 }), 0, y + h, 0, Math.PI / 2), m); };
    ring(1.95, 2.4, 1, M.wood, .02); ring(1.8, 2.62, .05, M.stone, 1.06); ring(2.42, 2.46, .04, M.brass, .3); ring(2.42, 2.45, .05, M.lamp, .97); cyl(.75, 1.1, M.wood, 0, 0, 0, b); cyl(.78, .04, M.brass, 0, 1.1, 0, b); cyl(.55, .05, M.glass, 0, 1.55, 0, b); cyl(.35, .05, M.glass, 0, 1.98, 0, b); cyl(.05, 1.2, M.brass, 0, 1.1, 0, b);
    const bot = new THREE.LatheGeometry([[0, 0], [.042, 0], [.044, .2], [.018, .27], [.016, .35], [0, .35]].map(p => new THREE.Vector2(...p)), 14), bm = [0x2f6b3c, 0xb5712a, 0x7c1d2b, 0xd8c9a0, 0x2a5d86].map(c => MD.std(c, .08, .2)); [[.62, 1.14, 16], [.44, 1.6, 12], [.26, 2.03, 8]].forEach(([r, y, n], k) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; mAdd(b, at(bot.clone(), Math.sin(a) * r, y, Math.cos(a) * r), bm[(i + k) % 5]); } });
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = Math.sin(a) * 3.1, z = Math.cos(a) * 3.1; mAdd(b, at(Cy(.21, .09, .22), x, .74, z), M.leather); mAdd(b, at(Cy(.028, .7), x, .36, z), M.brass); mAdd(b, at(Cy(.22, .03), x, .015, z), M.brass); if (i % 2) mAdd(b, at(Cy(.028, .13, .038, 12), Math.sin(a) * 2.35, 1.19, Math.cos(a) * 2.35), M.glass, false); } place(MD.bake(b), .6, 0, 12); blob(.6, 12, 7.4, 7.4); }
  blobs.count = bn;

  /* ---- walking routes: grid search, then straighten ----
     A cell is closed if a person standing there would touch something: BODY is the room a person needs. */
  const C = .25, GW = 249, GH = 169, BODY = .3, grid = new Uint8Array(GW * GH), cx = x => Math.round((x + 31) / C), cz = z => Math.round((z + 21) / C);
  const shut = (x, z, reach, hits) => { for (let j = Math.max(0, cz(z - reach)); j <= Math.min(GH - 1, cz(z + reach)); j++) for (let i = Math.max(0, cx(x - reach)); i <= Math.min(GW - 1, cx(x + reach)); i++) if (hits(i * C - 31 - x, j * C - 21 - z)) grid[j * GW + i] = 1; };
  const disc = (x, z, q) => shut(x, z, q + BODY, (a, b) => a * a + b * b < (q + BODY) ** 2);
  /* box given by its extents around (x, z), turned by r */
  const boxed = (x, z, x0, z0, x1, z1, q = 0) => { const c = Math.cos(q), n = Math.sin(q); shut(x, z, Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)) + BODY, (a, b) => { const u = a * c - b * n, v = a * n + b * c, du = Math.max(x0 - u, 0, u - x1), dv = Math.max(z0 - v, 0, v - z1); return du * du + dv * dv < BODY * BODY; }); };
  D.slots.forEach(q => { boxed(q.x, q.z, -.4, -.36, .4, .5, q.r); disc(q.x + Math.sin(q.r), q.z + Math.cos(q.r), .38); });
  D.tables.forEach(t => { if (t.type === 'Roulette') boxed(t.x, t.z, -2.05, -1.4, 2.2, 1.45); else { t.type === 'Blackjack' ? boxed(t.x, t.z, -1.6, -1.25, 1.6, 1) : boxed(t.x, t.z, -2.05, -1.75, 2.05, 1.2); t.seatPos.forEach(([x, z]) => disc(x, z, .38)); } });
  D.kiosks.forEach(q => boxed(q.x, q.z, -.5, -.4, .5, .5)); boxed(17, -14.4, -6.1, -.1, 6.1, .1); boxed(16.5, -18.5, -7.7, -2.5, 7.7, 2.4); boxed(27, -18, -2.4, -2.4, 2.4, 2.7); disc(.6, 12, 3.4);
  PLANTS.forEach(([x, z]) => disc(x, z, .58)); boxed(0, -20.8, -31, -.6, 31, .6); boxed(-30.8, 0, -.6, -21, .6, 21); boxed(30.9, 0, -.4, -21, .4, 21); boxed(0, 20.9, -31, -.4, 31, .4);
  const free = (x, z) => { const i = cx(x), j = cz(z); return i >= 0 && j >= 0 && i < GW && j < GH && !grid[j * GW + i]; };
  const nearFree = (x, z) => { const a = cx(x), b = cz(z); for (let r = 0; r < 20; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const p = a + i, q = b + j; if (p >= 0 && q >= 0 && p < GW && q < GH && !grid[q * GW + p]) return q * GW + p; } return b * GW + a; };
  const P = n => [(n % GW) * C - 31, Math.floor(n / GW) * C - 21];
  const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .1); for (let i = 1; i < n; i++) if (grid[cz(a[1] + (b[1] - a[1]) * i / n) * GW + cx(a[0] + (b[0] - a[0]) * i / n)]) return false; return true; };
  const route = (a, b) => {
    const s = nearFree(...a), e = nearFree(...b), prev = new Int32Array(GW * GH).fill(-1), q = [s]; prev[s] = s;
    for (let h = 0; h < q.length && prev[e] < 0; h++) { const n = q[h], i = n % GW; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const m = n + dx + dy * GW, mi = i + dx; if (mi < 0 || mi >= GW || m < 0 || m >= GW * GH || grid[m] || prev[m] >= 0 || (dx && dy && (grid[n + dx] || grid[n + dy * GW]))) continue; prev[m] = n; q.push(m); } }
    if (prev[e] < 0) return [a, b];
    const raw = []; for (let n = e; n !== s; n = prev[n]) raw.unshift(P(n)); raw.unshift(P(s));
    const out = [a]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clear(raw[i], raw[j])) j--; out.push(raw[j]); i = j; } out.push(b); return out; };
  /* the same, but ending on open floor: used by anyone who walks */
  const walkRoute = (a, b) => { const p = route(a, b); if (!free(...b)) p.pop(); if (p.length < 2) p.push(p[0]); return measure(p); };
  const measure = p => { let L = 0; const acc = [0]; for (let i = 1; i < p.length; i++) acc.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, acc, L }; };
  const along = (m, d) => { d = Math.max(0, Math.min(m.L, d)); let i = 1; while (i < m.acc.length - 1 && m.acc[i] < d) i++; const a = m.p[i - 1], b = m.p[i], s = m.acc[i] - m.acc[i - 1] || 1, t = (d - m.acc[i - 1]) / s; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const front = (it, d = 1) => it.kind === 'table' ? it.type === 'Blackjack' ? [it.x, it.z + 2] : [it.x, it.z + 1.7] : it.kind === 'cage' ? [14.7, -15.2] : it.kind === 'kiosk' ? [it.x, it.z + 1.1] : [it.x + Math.sin(it.r) * d, it.z + Math.cos(it.r) * d];

  /* ---- people ---- */
  CROWD.init(scene); const W = 30, GUESTS = [0, 7, 1, 8, 2, 9, 3, 10, 4, 11, 5, 12], look = n => CROWD.id['Business_' + n];
  /* the five named staff each have a look nobody else has; dealers, cashiers and the bartender share the other six, never twice in a row of tables */
  const STAFF = { megan: 'Female_02', amelia: 'Female_03', marcus: 'Male_07', tomas: 'Male_06', daniel: 'Male_02' }, CASHIERS = ['Female_04', 'Male_03', 'Female_01', 'Male_01'], BARTENDER = 'Male_04',
    DEALER = { Ines: 'Female_01', Kofi: 'Male_05', Mei: 'Female_04', Sam: 'Male_01', Lucia: 'Female_04', Arjun: 'Male_03', Hana: 'Female_01', Theo: 'Male_04', Ruth: 'Female_01', Diego: 'Male_01', Nadia: 'Female_04', Owen: 'Male_05' };
  const guest = k => GUESTS[(k * 7 + (k >> 3)) % 12], size = k => .97 + (k * 5 % 7) * .01;
  const walkers = [], spot = () => { for (let i = 0; i < 60; i++) { const x = D.between(-26, 6), z = D.between(-18, 18); if (free(x, z) && walkers.every(q => Math.hypot(q.x - x, q.z - z) > 1.2)) return { x, z }; } return { x: 6, z: 0 }; };
  for (let i = 0; i < W; i++) walkers.push(CROWD.add({ c: guest(i + 3), s: size(i), ...spot(), r: D.between(0, 6), t: D.between(0, 8), wait: D.between(0, 6), v: D.between(.8, 1.25), stays: true }));
  const staffM = D.staff.map((s, i) => { const g = new THREE.Group(), r = MD.mesh(at(new THREE.RingGeometry(.4, .52, 40), 0, .06, 0, -Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0932b, toneMapped: false }), false); g.add(r); g.position.set(s.x, 0, s.z); g.rotation.y = Math.PI / 4; scene.add(g); return { s, g, p: CROWD.add({ c: look(STAFF[s.id]), x: s.x, z: s.z, r: Math.PI / 4, t: i * 2, stays: true }) }; });
  /* ---- moving through a crowd ----
     Everyone follows their route, steps to their right around people in the way, and never enters a closed cell. */
  const agents = [...walkers, ...staffM.map(q => Object.assign(q.p, { staff: q, v: 2.3 }))], GAP = .62;
  agents.forEach(p => { p.vx = p.vz = p.stuck = 0; });
  const go = (p, to) => { p.path = walkRoute([p.x, p.z], to); p.d = 0; p.goal = to; p.stuck = 0; p.best = Infinity; };
  /* a new route that treats people standing nearby as furniture */
  const around = p => { const save = grid.slice(); agents.forEach(q => { if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 3 && Math.hypot(q.x - p.goal[0], q.z - p.goal[1]) > .7) disc(q.x, q.z, .3); }); const t = p.goal; go(p, t); grid.set(save); };
  const jobs = D.alerts.map(a => D.byId(a.at)), roomy = to => jobs.every(q => Math.hypot(q.x - to[0], q.z - to[1]) > 3) && agents.every(q => Math.hypot((q.path ? q.goal[0] : q.x) - to[0], (q.path ? q.goal[1] : q.z) - to[1]) > .95);
  const stroll = p => { for (let i = 0; i < 12; i++) { const g = D.rnd() < .75 ? front(D.pick(D.slots), 1.95) : D.pick([[14, -9], [5.8, 2], [0, 18], [18, -9.5], [5.5, 10]]).map(v => v + D.between(-1.2, 1.2)); if (free(...g) && roomy(g)) return go(p, g); } p.wait = 1; };
  const shift = (p, x, z) => { if (free(p.x + x, p.z + z)) { p.x += x; p.z += z; } else if (free(p.x + x, p.z)) p.x += x; else if (free(p.x, p.z + z)) p.z += z; };
  const move = (p, dt) => { const ox = p.x, oz = p.z; let wx = 0, wz = 0;
    if (p.path) { let c = along(p.path, p.d); while (p.d < p.path.L && Math.hypot(c[0] - p.x, c[1] - p.z) < .45) { p.d = Math.min(p.path.L, p.d + .05); c = along(p.path, p.d); }
      const dx = c[0] - p.x, dz = c[1] - p.z, n = Math.hypot(dx, dz) || 1; let fx = dx / n, fz = dz / n, slow = 1, side = 0;
      for (const q of agents) { if (q === p) continue; const ax = q.x - p.x, az = q.z - p.z, far = Math.hypot(ax, az); if (far > 1.7) continue; const ahead = (ax * fx + az * fz) / (far || 1); if (ahead < .3) continue; const near = 1 - far / 1.7, off = ax * -fz + az * fx; if (Math.abs(off) > .8) continue; side += (off > .12 && !q.path ? -1 : off < -.12 && !q.path ? 1 : 1) * near * 1.9; if (!p.staff && q.path) slow = Math.min(slow, .45 + far / 3.2); if (!q.path && !q.staff && p.staff) q.wait = 0; }
      side = Math.max(-1.3, Math.min(1.3, side)); wx = fx - fz * side; wz = fz + fx * side; const m = Math.hypot(wx, wz) || 1, sp = p.v * slow * Math.max(.25, p.go) * Math.min(1, .35 + (p.path.L - p.d + n)); wx *= sp / m; wz *= sp / m; }
    const k = Math.min(1, dt * 7); p.vx += (wx - p.vx) * k; p.vz += (wz - p.vz) * k; if (p.path) shift(p, p.vx * dt, p.vz * dt);
    if (p.path) for (const q of agents) { if (q === p) continue; const ax = p.x - q.x, az = p.z - q.z, far = Math.hypot(ax, az); if (far < GAP && far > .001) { const push = (GAP - far) * (q.path ? .5 : 1); shift(p, ax / far * push, az / far * push); } }
    /* never step closer than half a metre to anyone: wait, then find another way */
    if (agents.some(q => { if (q === p) return false; const d = Math.hypot(p.x - q.x, p.z - q.z); return d < .53 && d < Math.hypot(ox - q.x, oz - q.z); })) { p.x = ox; p.z = oz; p.vx *= .5; p.vz *= .5; }
    const m = Math.hypot(p.x - ox, p.z - oz); if (m > dt * .15) { let t = Math.atan2(p.x - ox, p.z - oz) - p.r; t = Math.atan2(Math.sin(t), Math.cos(t)); p.r += t * Math.min(1, dt * 7); } CROWD.walked(p, m);
    if (p.path) { const end = p.path.p[p.path.p.length - 1], left = Math.hypot(end[0] - p.x, end[1] - p.z), todo = p.path.L - p.d + left; if (todo < p.best - .08) { p.best = todo; p.stuck = 0; } else p.stuck += dt;
      if (left < .12 || (left < .7 && p.stuck > .8)) { p.path = null; p.stuck = 0; } else if (p.stuck > (p.staff ? .9 : 1.6)) { p.tries = (p.tries || 0) + 1; if (p.staff || p.tries % 2) around(p); else stroll(p); } }
    p.go += ((p.path ? 1 : 0) - p.go) * Math.min(1, dt * 5); };
  const crowdStep = dt => { for (let left = Math.min(dt, .25); left > 0; left -= .05) { const h = Math.min(left, .05);
      walkers.forEach(p => { if (!p.path && (p.wait -= h) < 0) { stroll(p); if (p.path) p.wait = 2 + D.rnd() * 9; } });
      agents.forEach(p => { const was = p.path; move(p, h); if (p.staff && was && !p.path) { const cb = p.staff.cb; p.staff.cb = null; cb && cb(); } else if (p.staff && !p.path && p.look !== undefined) { let t = p.look - p.r; t = Math.atan2(Math.sin(t), Math.cos(t)); p.r += t * Math.min(1, h * 6); } }); }
    agents.forEach(p => { if (p.staff) p.staff.g.position.set(p.x, 0, p.z); CROWD.place(p); }); };
  const seat = () => { CROWD.clear(p => p.stays); const S1 = (k, x, z, r, y = .2) => CROWD.add({ c: guest(k), clip: 'sit', x, y, z, r, s: size(k), t: k * 1.37 % 8 }), S2 = (c, k, x, z, r) => CROWD.add({ c, x, z, r, t: k * 1.91 % 8 });
    D.slots.forEach((s, i) => { if (s.status === 'busy') { const f = front(s, 1); S1(i, f[0], f[1], s.r + Math.PI); } });
    D.tables.forEach((t, ti) => { for (let i = 0; i < t.players; i++) { const [x, z, a] = t.seatPos[i], k = 200 + ti * 7 + i; if (t.type === 'Roulette') S2(guest(k), k, x, z, Math.PI); else S1(k, x, z, a + Math.PI); } S2(look(DEALER[t.dealer]), ti, t.x + (t.type === 'Roulette' ? .5 : 0), t.z - (t.type === 'Blackjack' ? .98 : t.type === 'Roulette' ? 1.15 : 1.5), 0); });
    for (let i = 0; i < 4; i++) S2(look(CASHIERS[i]), i + 20, 11 + i * 3.68, -17.3, 0); [0, 1, 4, 5, 8].forEach((i, n) => { const a = i * Math.PI / 6; S1(300 + n, .6 + Math.sin(a) * 3.1, 12 + Math.cos(a) * 3.1, a + Math.PI, .31); }); S2(look(BARTENDER), 31, .6, 13.35, 0); };

  /* ---- overlays: selection ring, route dots, ticket ---- */
  /* selection: a bold ring on the floor, plus a faint copy that shows through anything in front */
  const ACC = 0x12b5f0, ringG = at(new THREE.RingGeometry(.86, 1.06, 72), 0, 0, 0, -Math.PI / 2), ringT = at(new THREE.RingGeometry(.93, 1.02, 96), 0, 0, 0, -Math.PI / 2), ringM = (o, d) => new THREE.MeshBasicMaterial({ color: 0x1a9fe8, transparent: true, opacity: o, depthTest: d, depthWrite: false, toneMapped: false });
  const ring = new THREE.Group(); { const a = new THREE.Mesh(ringG, ringM(.95, true)), b = new THREE.Mesh(ringG, ringM(.26, false)); a.renderOrder = 5; b.renderOrder = 6; ring.add(a, b); } ring.visible = false; scene.add(ring);
  const hoverRing = new THREE.Mesh(ringG, ringM(.6, true)); hoverRing.material.color.set(0xffffff); hoverRing.renderOrder = 5; hoverRing.visible = false; scene.add(hoverRing);
  const fitRing = (o, it, k = 1) => { const c = it.kind === 'slot' ? [it.x + Math.sin(it.r) * .35, it.z + Math.cos(it.r) * .35, 1.15] : it.kind === 'table' ? [it.x, it.z + .1, 2.55] : it.kind === 'cage' ? [it.x, it.z, 7.6] : [it.x, it.z, .95]; o.position.set(c[0], .06, c[1]); (o.isMesh ? [o] : o.children).forEach(m => m.geometry = c[2] > 2 ? ringT : ringG); o.scale.set(c[2] * k, 1, it.kind === 'cage' ? 2.2 : c[2] * k); };
  const DOTS = 700, dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.2, 14), new THREE.MeshBasicMaterial({ color: ACC, depthTest: false, transparent: true, toneMapped: false }), DOTS); dots.count = 0; dots.frustumCulled = false; dots.renderOrder = 6; scene.add(dots);
  let line = null; const drawRoute = pts => { line = pts ? measure(pts) : null; if (!line) dots.count = 0; };
  const chain = l => l.slice(1).reduce((a, p, i) => a.concat(route(l[i], p)), []);
  const tk = new THREE.Mesh(new THREE.BoxGeometry(.9, .05, .42), new THREE.MeshBasicMaterial({ toneMapped: false, map: MD.tex(256, 120, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 120); g.fillStyle = '#222'; for (let i = 0; i < 30; i++) g.fillRect(28 + i * 6.6, 58, 1 + i * 7 % 4, 44); g.fillStyle = '#8a1f47'; g.fillRect(28, 18, 200, 20); }), depthTest: false, transparent: true })); scene.add(tk); tk.renderOrder = 8; tk.scale.setScalar(3.2); tk.visible = false;
  let tkRun = null;
  const playTicket = cb => { const a = front(D.byId(D.ticket.from)), b = front(D.kiosks[1]), c = front(D.cage), r1 = measure(route(a, b)), r2 = measure(route(b, c)); drawRoute(r1.p.concat(r2.p)); tk.visible = true; tkRun = { r1, r2, t: 0, cb, step: -1 }; };
  const stopTicket = () => { tkRun = null; tk.visible = false; };

  /* ---- camera ---- */
  const inset = { l: 0, r: 0, t: 0, b: 0 }; let w = 0, h = 0, fly = null, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const resize = () => { w = innerWidth; h = innerHeight; renderer.setSize(w, h, false); const uw = w - inset.l - inset.r, uh = h - inset.t - inset.b, u = Math.max(76 / uw, 50 / uh);
    cam.left = -u * w / 2; cam.right = u * w / 2; cam.top = u * h / 2; cam.bottom = -u * h / 2; cam.setViewOffset(w, h, (inset.r - inset.l) / 2, (inset.b - inset.t) / 2, w, h); cam.updateProjectionMatrix(); };
  const flyTo = (x, z, zoom, instant) => { const from = { t: ctl.target.clone(), z: cam.zoom, p: cam.position.clone().sub(ctl.target) }; fly = { from, x, z, zoom, k: instant || still ? 1 : 0 }; };
  canvas.addEventListener('pointerdown', () => fly = null); canvas.addEventListener('wheel', () => fly = null, { passive: true });
  const zoomBy = f => { fly = null; cam.zoom = Math.max(.6, Math.min(14, cam.zoom * f)); cam.updateProjectionMatrix(); };
  const v = new THREE.Vector3(); const project = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) * w / 2, (1 - v.y) * h / 2]; };
  const ray = new THREE.Raycaster(), m2 = new THREE.Vector2();
  const itemAt = (px, py) => { m2.set(px / w * 2 - 1, 1 - py / h * 2); ray.setFromCamera(m2, cam); const a = ray.intersectObjects([hit, ...hits], false)[0]; return !a ? null : a.object === hit ? D.slots[a.instanceId] : a.object.userData.item; };
  let sel = null; const select = it => { sel = it; ring.visible = !!it && it.kind !== 'player'; if (it) fitRing(ring, it); };
  const hover = it => { hoverRing.visible = !!it && it !== sel; if (it) fitRing(hoverRing, it); };
  /* walk a member of staff to a point; they turn to face `look` when they arrive */
  const walkTo = (id, to, cb, look) => { const q = staffM.find(s => s.s.id === id), p = q.p; p.look = undefined; go(p, to); q.cb = () => { p.look = look ? Math.atan2(look.x - p.x, look.z - p.z) : Math.PI / 4; cb && cb(); }; };
  const beside = (it, side) => { if (it.kind === 'table') return [it.x + 1.25, it.z - 1.7]; const f = front(it, 1.7), r = it.kind === 'slot' ? it.r : 0; return [f[0] + Math.cos(r) * side, f[1] - Math.sin(r) * side]; };
  /* lamp on top of a machine that is waiting for someone */
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.09, 20, 14), new THREE.MeshBasicMaterial({ toneMapped: false })); lamp.visible = false; scene.add(lamp);
  const setLamp = (it, c, blink) => { lamp.visible = !!it; if (!it) return; lamp.position.set(it.x - Math.sin(it.r) * .12, 2.66, it.z - Math.cos(it.r) * .12); lamp.material.color.set(c); lamp.userData.blink = blink; };
  let dark = false; const night = on => { dark = on; scene.background.set(on ? 0x15101a : 0xc9c0b7); ground.visible = !on; scene.environment = on ? envNight : envDay; hemi.intensity = on ? .1 : .16; sun.intensity = on ? .28 : 1.75; sun.color.set(on ? 0x93a8ff : 0xffe9cc); fill.intensity = on ? .1 : .28; glows.forEach(l => l.visible = on); washM.opacity = on ? .85 : .28; renderer.shadowMap.needsUpdate = true; };

  /* ---- isolated preview of the selected object ---- */
  const pv = (() => { let r, sc, cm, piv, key, e, spin = .5, sway = 0, drag = null; const cv = document.createElement('canvas'); cv.className = 'pv'; cv.setAttribute('aria-label', '3D preview. Drag to turn.'); cv.setAttribute('role', 'img');
    const init = () => { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; sc = new THREE.Scene(); sc.environment = MD.env(r, false); const k = new THREE.DirectionalLight(0xfff0dc, 1.8); k.position.set(-3, 7, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 4; k.shadow.normalBias = .02; Object.assign(k.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); sc.add(k, new THREE.HemisphereLight(0xffffff, 0x998877, .3)); const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .2 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; sc.add(f); cm = new THREE.PerspectiveCamera(24, 1.7, .1, 100); piv = new THREE.Group(); sc.add(piv);
      cv.addEventListener('pointerdown', q => { drag = q.clientX; cv.setPointerCapture(q.pointerId); }); cv.addEventListener('pointermove', q => { if (drag !== null) { spin += (q.clientX - drag) * .012; drag = q.clientX; } }); cv.addEventListener('pointerup', () => drag = null); };
    return { canvas: cv, show(it) { if (!it) { key = null; return; } if (!r) init(); const c = it.kind === 'slot' ? colourOf(it).getHex() : 0, k = it.id + c; if (k === key) return; key = k; piv.clear(); let g; if (it.kind === 'slot') g = MD.slot(it, c); else { g = it.model.clone(); g.position.set(0, 0, 0); } piv.add(g); sway = 0; spin = it.kind === 'table' ? -.35 : it.kind === 'cage' ? -.3 : -.6; const [y, d] = { slot: [1.22, 7.9], table: [.75, 9], kiosk: [1.02, 6], cage: [1.7, 23] }[it.kind]; e = { y, d, z: it.kind === 'slot' ? .3 : 0 }; g.position.z = -e.z; },
      tick(dt) { if (!key || !cv.isConnected) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * r.getPixelRatio())) { r.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix(); } if (drag === null && !still) sway += dt * .5; piv.rotation.y = spin + Math.sin(sway) * .55; cm.position.set(0, e.y + e.d * .36, e.d * .93); cm.lookAt(0, e.y, 0); r.render(sc, cm); } }; })();

  const clock = new THREE.Clock(); let T = 0, fc = 0; const onFrame = [];
  const frame = () => {
    const real = clock.getDelta(), dt = Math.min(.05, real); T += dt;
    if (fly) { fly.k = Math.min(1, fly.k + Math.min(.2, real) / 1.1); const e = 1 - Math.pow(1 - fly.k, 3); ctl.target.lerpVectors(fly.from.t, v.set(fly.x, 0, fly.z), e); cam.position.copy(ctl.target).add(fly.from.p); cam.zoom = fly.from.z * Math.pow(fly.zoom / fly.from.z, e); cam.updateProjectionMatrix(); if (fly.k === 1) fly = null; }
    ctl.target.x = Math.max(-34, Math.min(34, ctl.target.x)); ctl.target.z = Math.max(-26, Math.min(28, ctl.target.z)); ctl.update();
    crowdStep(dt);
    if (lamp.userData.blink) lamp.scale.setScalar(still ? 1.2 : 1 + .45 * Math.max(0, Math.sin(T * 7)));
    CROWD.step(dt);
    if (!still) { wheels.forEach(o => o.rotation.y += dt * .8); }
    if (line) { const n = Math.min(DOTS, Math.floor(line.L / .75)), off = still ? 0 : (T * .8 % .75); for (let i = 0; i < n; i++) { const [x, z] = along(line, i * .75 + off); o3.position.set(x, .1, z); o3.rotation.set(-Math.PI / 2, 0, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); dots.setMatrixAt(i, o3.matrix); } dots.count = n; dots.instanceMatrix.needsUpdate = true; }
    if (tkRun) { const r = tkRun; r.t += dt; const a = r.r1.L / 7, b = r.r2.L / 3.5; let s, p; if (r.t < 1.2) { s = 0; p = r.r1.p[0]; } else if (r.t < 1.2 + a) { s = 1; p = along(r.r1, (r.t - 1.2) * 7); } else if (r.t < 3.4 + a) { s = 2; p = along(r.r1, r.r1.L); } else if (r.t < 3.4 + a + b) { s = 2; p = along(r.r2, (r.t - 3.4 - a) * 3.5); } else { s = r.t < 5.6 + a + b ? 3 : 4; p = along(r.r2, r.r2.L); }
      tk.position.set(p[0], 2.7 + Math.sin(T * 4) * .08, p[1]); tk.rotation.y = Math.PI / 4; if (s !== r.step) { r.step = s; r.cb(s); if (s === 4) stopTicket(); } }
    if (++fc % 2) renderer.shadowMap.needsUpdate = true; onFrame.forEach(f => f(dt)); pv.tick(dt); renderer.render(scene, cam); requestAnimationFrame(frame);
  };
  addEventListener('resize', resize);
  /* clean still of the current view, for the landing page and case study */
  const shot = (W2, H2, x, z, zoom) => { const u = 76 / W2; renderer.setPixelRatio(1); renderer.setSize(W2, H2, false); cam.clearViewOffset(); cam.left = -u * W2 / 2; cam.right = u * W2 / 2; cam.top = u * H2 / 2; cam.bottom = -u * H2 / 2; cam.zoom = zoom; ctl.target.set(x, 0, z); cam.position.copy(ctl.target).add(DIR); cam.lookAt(ctl.target); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); const d = canvas.toDataURL('image/jpeg', .88); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); resize(); return d; };
  return { shot, start() { night(false); paint(); seat(); resize(); frame(); }, inset, resize, flyTo, zoomBy, project, itemAt, select, hover, preview: pv, walkTo, beside, agents, free, crowdStep, setLamp, night, front, chain, drawRoute, playTicket, stopTicket, staffM, canvas, onFrame, repaint() { paint(); seat(); }, setColour(m) { mode = m; paint(); } };
})();
