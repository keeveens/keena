/* Koala 3D — three.js (r128, global THREE) */
(() => {
  'use strict';

  const canvas = document.getElementById('scene');
  const hero = document.querySelector('.hero');
  const giant = document.querySelector('.giant') || document.createElement('div');
  const hint = document.getElementById('hint') || { classList: { add() {}, remove() {} } };
  const loading = document.getElementById('loading') || document.createElement('div');
  const boopEl = document.getElementById('boopCount') || { textContent: '' };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- notes.js content ---------- */
  const N = Object.assign({
    name: 'Koko', message: { text: 'Hello!', image: null }, bubbleColor: '#e6d3a8', autoWave: true, postcard: {}, music: {}, branches: {},
  }, window.KOALA_NOTES || {});
  const PC = Object.assign({ front: {}, title: '', body: [], links: [], signoff: '', from: '', readHint: 'click to read \u2192', postedAt: null, notify: {} }, N.postcard || {});
  const fmt = t => String(t).replace('{name}', N.name).replace('{boops}', boops);

  /* ---------- renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // refreshed every other frame in frame()

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 580);   // far enough for the distant meadow hills and sky
  const camTarget = new THREE.Vector3(0.5, 0.7, 0);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9d6a0, 0.55);   // colours/intensity follow the time of day (Sky)
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e0, 0.6);
  sun.position.set(-4, 8, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -7; sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -5;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 30;
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xcfe8ff, 0.5);
  rim.position.set(6, 3, -5);
  scene.add(rim);

  /* ---------- helpers & materials ---------- */
  const UP = new THREE.Vector3(0, 1, 0);
  const Z = new THREE.Vector3(0, 0, 1);

  function furTexture() {
    const s = 256, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) {
      const v = 90 + Math.random() * 100 | 0;
      g.fillStyle = `rgba(${v},${v},${v},.55)`;
      g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    return t;
  }
  const fuzz = furTexture();

  const M = {
    fur: new THREE.MeshStandardMaterial({ color: 0xa29ba2, roughness: 1, bumpMap: fuzz, bumpScale: 0.2 }),
    furLight: new THREE.MeshStandardMaterial({ color: 0xb4aeb4, roughness: 1, bumpMap: fuzz, bumpScale: 0.2 }),
    paw: new THREE.MeshStandardMaterial({ color: 0x8c858c, roughness: 1, bumpMap: fuzz, bumpScale: 0.15 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xeadfca, roughness: 1, bumpMap: fuzz, bumpScale: 0.1 }),
    nose: new THREE.MeshStandardMaterial({ color: 0x45454d, roughness: 0.3, metalness: 0.05 }),
    line: new THREE.MeshStandardMaterial({ color: 0x3b3236, roughness: 0.8 }),
    blush: new THREE.MeshStandardMaterial({ color: 0xf2a99d, roughness: 1, transparent: true, opacity: 0.6 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x8d5d3d, roughness: 0.95, bumpMap: fuzz, bumpScale: 0.6 }),
    barkDark: new THREE.MeshStandardMaterial({ color: 0x6e4529, roughness: 1 }),
    ground: new THREE.MeshStandardMaterial({ color: 0xa8c98a, roughness: 1 }),
    sun: new THREE.MeshStandardMaterial({ color: 0xc4d79a, roughness: 1 }),
  };
  const leafColors = [0x5f9650, 0x76a85c, 0x8cb865, 0x4d8247, 0xa7c46c, 0x6aa05a];
  const leafMats = leafColors.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide }));

  const sphereGeo = new THREE.SphereGeometry(1, 48, 32);
  const sphereMid = new THREE.SphereGeometry(1, 24, 16);
  const sphereLo = new THREE.SphereGeometry(1, 14, 10);
  function blob(mat, sx, sy, sz, x, y, z, parent, geo = sphereGeo) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  const leafGeo = new THREE.SphereGeometry(1, 14, 8);
  leafGeo.scale(0.14, 0.46, 0.03);
  leafGeo.translate(0, 0.46, 0);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.random() * arr.length | 0];

  function cylinderBetween(a, b, r1, r2, mat, parent) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(r2, r1, len, 14);
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /* ---------- wind: one shared state that everything reads ---------- */
  // dir is in the ground plane: x = screen right, y = world +z (toward the camera).
  // strength = base breeze + slow gusts (layered incommensurate sines, shaped so
  // gusts come and go every ~10-25 s). windAt() delays the gust along x, so a
  // gust visibly travels across the scene instead of hitting everything at once.
  // ===== WINDY WEATHER: START (turned off, kept for later) =====
  // const wind = {
    // dir: new THREE.Vector2(1, 0.22).normalize(),
    // base: 0.8,           // severe weather: a strong wind that never lets up
    // gustAmp: 0.9,        // violent gusts on top (strength peaks at ~1.7)
    // travel: 10,          // gust front speed, units / s
    // gust: 0, strength: 0,
  // };
  // const windU = { uTime: { value: 0 }, uWind: { value: 0 }, uDir: { value: wind.dir } };
  // function gustAt(t) {
    // t *= 2.2;            // gusts roll in much more often
    // const g = Math.sin(t * 0.23) * 0.5 + Math.sin(t * 0.37 + 1.7) * 0.35
            // + Math.sin(t * 0.083 + 4.1) * 0.45 + Math.sin(t * 0.61 + 0.4) * 0.12
            // + Math.sin(t * 1.9 + 2.3) * 0.12;                 // short buffets inside each gust
    // return THREE.MathUtils.smoothstep(g, -0.1, 1.05);
  // }
  // const windAt = (x, t) => (reduceMotion ? 0 : wind.base + wind.gustAmp * gustAt(t - (x + 8) / wind.travel));
  // function updateWind(t) {
    // if (reduceMotion) { wind.gust = wind.strength = 0; windU.uWind.value = 0; return; }
    // wind.gust = gustAt(t);
    // wind.strength = wind.base + wind.gustAmp * wind.gust;
    // windU.uTime.value = t;
    // windU.uWind.value += (wind.strength - windU.uWind.value) * 0.08;   // tiny extra smoothing for shaders
  // }
  // // rotates a pivot with a wind lean plus a soft two-sine flutter.
  // // o: { x (scene x for gust delay), delay (s), lean, amp, freq, phase, bx, bz }
  // function windSway(node, t, o) {
    // const s = windAt(o.x, t - o.delay);
    // const k = 0.35 + s;
    // const f = o.freq * 2.4;                    // severe wind: branches thrash instead of swaying
    // const fl = Math.sin(t * f + o.phase) * 0.65 + Math.sin(t * f * 1.73 + o.phase * 1.3) * 0.35;
    // node.rotation.z = o.bz - wind.dir.x * s * o.lean - fl * o.amp * k;
    // node.rotation.x = o.bx + wind.dir.y * s * o.lean * 0.6 + Math.sin(t * f * 0.77 + o.phase + 1.1) * o.amp * 0.5 * k;
  // }
  // ===== WINDY WEATHER: END =====
  // ===== SUNNY WEATHER: START (active) =====
  const wind = {
    dir: new THREE.Vector2(1, 0.22).normalize(),
    base: 0.28,          // calm breeze that is always there
    gustAmp: 0.72,       // added on top during a gust (strength peaks at 1)
    travel: 5,           // gust front speed, units / s
    gust: 0, strength: 0,
  };
  const windU = { uTime: { value: 0 }, uWind: { value: 0 }, uDir: { value: wind.dir } };
  function gustAt(t) {
    const g = Math.sin(t * 0.23) * 0.5 + Math.sin(t * 0.37 + 1.7) * 0.35
            + Math.sin(t * 0.083 + 4.1) * 0.45 + Math.sin(t * 0.61 + 0.4) * 0.12;
    return THREE.MathUtils.smoothstep(g, 0.05, 1.15);
  }
  const windAt = (x, t) => (reduceMotion ? 0 : wind.base + wind.gustAmp * gustAt(t - (x + 8) / wind.travel));
  function updateWind(t) {
    if (reduceMotion) { wind.gust = wind.strength = 0; windU.uWind.value = 0; return; }
    wind.gust = gustAt(t);
    wind.strength = wind.base + wind.gustAmp * wind.gust;
    windU.uTime.value = t;
    windU.uWind.value += (wind.strength - windU.uWind.value) * 0.08;   // tiny extra smoothing for shaders
  }
  // rotates a pivot with a wind lean plus a soft two-sine flutter.
  // o: { x (scene x for gust delay), delay (s), lean, amp, freq, phase, bx, bz }
  function windSway(node, t, o) {
    const s = windAt(o.x, t - o.delay);
    const k = 0.35 + s;
    const fl = Math.sin(t * o.freq + o.phase) * 0.65 + Math.sin(t * o.freq * 1.73 + o.phase * 1.3) * 0.35;
    node.rotation.z = o.bz - wind.dir.x * s * o.lean - fl * o.amp * k;
    node.rotation.x = o.bx + wind.dir.y * s * o.lean * 0.6 + Math.sin(t * o.freq * 0.77 + o.phase + 1.1) * o.amp * 0.5 * k;
  }
  // ===== SUNNY WEATHER: END =====
  // injects wind into a built-in material's vertex shader
  function windShader(mat, key, glsl, attrs = '') {
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, windU);
      sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\nuniform vec2 uDir;\n' + attrs + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + glsl);
    };
  }

  /* leafy stem: curved thin branch with alternating leaves */
  // clickable branches: every mesh of a branch carries userData.branchId
  const branchHit = [], branchObjs = {};
  const hitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function registerBranch(id, objs) {
    branchObjs[id] = objs;
    objs.forEach(o => o.traverse(m => { if (m.isMesh) { m.userData.branchId = id; branchHit.push(m); } }));
  }
  const sways = [];
  function leafStem(origin, dir, length, curl, parent, leafScale = 1, id = null) {
    const g = new THREE.Group();
    g.position.copy(origin);
    parent.add(g);
    const steps = 9;
    let p = new THREE.Vector3();
    const d = dir.clone().normalize();
    for (let i = 0; i < steps; i++) {
      const next = p.clone().addScaledVector(d, length / steps);
      cylinderBetween(p, next, 0.035, 0.03, M.barkDark, g).castShadow = false;
      p = next;
      d.addScaledVector(new THREE.Vector3(curl, -Math.abs(curl) * 0.4, 0), 1 / steps).normalize();
      if (i > 1) {
        for (const sgn of [-1, 1]) {
          const pivot = new THREE.Group();
          pivot.position.copy(p);
          pivot.quaternion.setFromUnitVectors(UP, d);
          const spin = new THREE.Group();
          spin.rotation.y = sgn * rand(0.9, 2.3) + (sgn > 0 ? 0 : Math.PI);
          const leaf = new THREE.Mesh(leafGeo, pick(leafMats));
          leaf.rotation.x = rand(0.75, 1.15);
          const sc = rand(0.85, 1.25) * leafScale * (1 - i / steps * 0.25);
          leaf.scale.set(sc, sc, sc);
          leaf.castShadow = true;
          spin.add(leaf); pivot.add(spin); g.add(pivot);
        }
      }
    }
    // terminal leaf
    const tip = new THREE.Mesh(leafGeo, pick(leafMats));
    tip.position.copy(p); tip.quaternion.setFromUnitVectors(UP, d);
    tip.scale.setScalar(leafScale); tip.castShadow = true;
    g.add(tip);
    sways.push({ g, id, hov: 0, phase: rand(0, 6.28), amp: rand(0.025, 0.05), base: g.rotation.z, x: origin.x + d.x * length * 0.5 });
    if (id) {
      // generous invisible hit-tube so thin stems are easy to click
      const hit = cylinderBetween(new THREE.Vector3(), p, 0.34, 0.34, hitMat, g);
      hit.castShadow = false; hit.receiveShadow = false;
      registerBranch(id, [g]);
    }
    return g;
  }

  /* ---------- world ---------- */
  const world = new THREE.Group();
  scene.add(world);

  // ground
  const GRASS_SCALE = 1.5;                         // how far the lawn (ground, grass tufts, flowers) reaches; 1 = the original size
  // The lawn is a little island: patchy greens, a fine grass texture that also catches the light as relief,
  // a rim that rolls over into an earthy side, a fringe of blades over the edge and a few pebbles near it.
  // Its walkable top stays exactly flat at y -2.5 (every prop and koala spot stands on that), only the last
  // half unit of the rim curves down.
  const GROUND_R = 6.5 * GRASS_SCALE, LIP = 0.55, LIP_DROP = 0.28;
  const hash2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vnoise = (x, y) => {                                         // smooth value noise, 0..1
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3) * 0.3 + vnoise(x * 4.3 + 9.1, y * 4.3 + 7.7) * 0.15;
  const lawnTex = (() => {                                           // tiling close-up of grass: light base, thousands of tiny blades
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#eef3e4'; g.fillRect(0, 0, S, S);
    const tones = ['rgba(92,140,70,', 'rgba(120,165,85,', 'rgba(70,115,58,', 'rgba(170,200,120,', 'rgba(255,255,235,'];
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * S, y = Math.random() * S, l = 3 + Math.random() * 7, a = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
      g.strokeStyle = tones[i % tones.length] + (0.18 + Math.random() * 0.3).toFixed(2) + ')'; g.lineWidth = 0.8 + Math.random() * 1.2;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {      // drawn wrapped, so the tile repeats seamlessly
        if (x + ox < -12 || x + ox > S + 12 || y + oy < -12 || y + oy > S + 12) continue;
        g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke();
      }
    }
    for (let i = 0; i < 60; i++) {                                   // little clover clumps
      const x = Math.random() * S, y = Math.random() * S;
      g.fillStyle = 'rgba(80,130,62,0.35)';
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + Math.random(); g.beginPath(); g.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.6, 0, Math.PI * 2); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.anisotropy = 4;
    return t;
  })();
  const ground = (() => {
    const geo = new THREE.RingGeometry(0, GROUND_R, 160, 44);
    const pos = geo.attributes.position, col = [], cA = new THREE.Color(), base = new THREE.Color(0xa8c98a);
    const light = new THREE.Color(0xc2dc9a), dark = new THREE.Color(0x86b06c), warm = new THREE.Color(0xb7c88a);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), r = Math.hypot(x, y), wz = -y;   // (local y is world -z once laid flat)
      const k = THREE.MathUtils.smoothstep(r, GROUND_R - LIP, GROUND_R);
      pos.setZ(i, -LIP_DROP * k * k);                                 // only the rim rolls down
      const n1 = fbm(x * 0.32 + 3, wz * 0.32 + 7), n2 = fbm(x * 1.1 + 11, wz * 1.1 + 2);
      cA.copy(base).lerp(n1 > 0.5 ? light : dark, Math.min(1, Math.abs(n1 - 0.5) * 2.4));
      cA.lerp(warm, Math.max(0, n2 - 0.62) * 1.6);                    // a few dry, sunnier spots
      cA.multiplyScalar(0.93 + 0.12 * n2 - 0.1 * k);                  // fine mottling; the rolling rim a touch darker
      col.push(cA.r, cA.g, cA.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: lawnTex, bumpMap: lawnTex, bumpScale: 0.025, vertexColors: true, roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.position.y = -2.5; m.receiveShadow = true;
    return m;
  })();
  world.add(ground);
  {
    // earthy side under the rim: layered soil, a little uneven, tapering in
    const SIDE_H = 1.5, sideGeo = new THREE.CylinderGeometry(GROUND_R, GROUND_R * 0.84, SIDE_H, 160, 6, true);
    const sp = sideGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), a = Math.atan2(z, x), down = (SIDE_H / 2 - y) / SIDE_H;
      const j = 1 + (vnoise(a * 6, y * 2) - 0.5) * 0.06 * down;      // lumpier further down; the top edge stays round to meet the lawn
      sp.setX(i, x * j); sp.setZ(i, z * j);
    }
    sideGeo.computeVertexNormals();
    const soil = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256;
      const g = c.getContext('2d');
      const bands = ['#6b4a2e', '#7a5636', '#5e3f27', '#84603d', '#694629', '#553824'];
      let y = 0; for (let i = 0; y < 256; i++) { const h = 22 + Math.random() * 30; g.fillStyle = bands[i % bands.length]; g.fillRect(0, y, 512, h + 2); y += h; }
      for (let i = 0; i < 900; i++) {                                // grit and small stones
        const x = Math.random() * 512, yy = 20 + Math.random() * 236, r = Math.random() < 0.08 ? 3 + Math.random() * 5 : 0.6 + Math.random() * 1.6;
        g.fillStyle = Math.random() < 0.5 ? 'rgba(40,24,12,0.45)' : 'rgba(170,140,105,0.45)';
        g.beginPath(); g.ellipse(x, yy, r * 1.3, r, 0, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(60,38,20,0.6)'; g.lineWidth = 1.4;      // a few roots
      for (let i = 0; i < 14; i++) { let x = Math.random() * 512, yy = 18 + Math.random() * 40; g.beginPath(); g.moveTo(x, yy); for (let k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 22; yy += 8 + Math.random() * 10; g.lineTo(x, yy); } g.stroke(); }
      const gr = g.createLinearGradient(0, 0, 0, 26); gr.addColorStop(0, '#5f8a45'); gr.addColorStop(1, 'rgba(95,138,69,0)');   // grass roots creeping over the top
      g.fillStyle = gr; g.fillRect(0, 0, 512, 26);
      const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(10, 1); t.anisotropy = 4;
      return t;
    })();
    const side = new THREE.Mesh(sideGeo, new THREE.MeshStandardMaterial({ map: soil, bumpMap: soil, bumpScale: 0.04, roughness: 1 }));
    side.position.y = -2.5 - LIP_DROP - SIDE_H / 2; side.receiveShadow = true;
    world.add(side);
    // a fringe of grass blades leaning out over the edge
    const FR = 520, fringe = new THREE.InstancedMesh(new THREE.ConeGeometry(0.045, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x86b468, roughness: 0.9 }), FR);
    const o = new THREE.Object3D(), fc = new THREE.Color();
    for (let i = 0; i < FR; i++) {
      const a = i / FR * Math.PI * 2 + rand(-0.006, 0.006), r = GROUND_R - rand(0.02, 0.2);
      o.position.set(Math.cos(a) * r, -2.5 - LIP_DROP * (0.85 + rand(0, 0.15)), Math.sin(a) * r);
      o.rotation.set(0, -a, 0); o.rotateZ(-rand(0.5, 1.2));           // tipped outward, over the lip
      o.scale.set(0.8, rand(0.12, 0.26), 0.8); o.updateMatrix(); fringe.setMatrixAt(i, o.matrix);
      fringe.setColorAt(i, fc.setHSL(0.26 + rand(-0.03, 0.03), 0.36, 0.5 + rand(-0.06, 0.07)));
    }
    world.add(fringe);
  }
  const patch = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), M.sun);
  patch.rotation.x = -Math.PI / 2; patch.scale.set(1.5, 1, 1);
  patch.position.set(-0.2, -2.49, 1.6); patch.receiveShadow = true;
  world.add(patch);

  // grass tufts
  const grassMats = [0x6fa05a, 0x5b9150, 0x88b566, 0x4f8548].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  // blades bend with the wind: displacement grows with height², plus a ripple that travels along x
  grassMats.forEach((m, i) => windShader(m, 'grass' + i, `
    float gh = max(position.y + 2.5, 0.0);
    float gp = position.x * 0.9 + position.z * 0.6;
    // ===== WINDY WEATHER: START (turned off, kept for later) =====
    // float gw = sin(uTime * 3.2 - gp) * 0.6 + sin(uTime * 5.3 - gp * 1.7) * 0.4;
    // ===== WINDY WEATHER: END =====
    // ===== SUNNY WEATHER: START (active) =====
    float gw = sin(uTime * 1.3 - gp) * 0.6 + sin(uTime * 2.1 - gp * 1.7) * 0.4;
    // ===== SUNNY WEATHER: END =====
    float gb = (uWind * 0.5 + gw * (0.07 + uWind * 0.14)) * gh * gh * 0.2;
    transformed.x += uDir.x * gb;
    transformed.z += uDir.y * gb;
    transformed.y -= abs(gb) * gh * 0.15;`));
  const grassGeo = new THREE.ConeGeometry(0.05, 1, 5);
  grassGeo.translate(0, 0.5, 0);
  const grassBuckets = grassMats.map(() => ({ pos: [], nor: [], idx: [], count: 0 }));
  const dummy = new THREE.Object3D();
  // the envelope jar stands on the ground under the tip of the low branch (move it here)
  const JAR_POS = new THREE.Vector3(-2.15, -2.5, 0.95), JAR_SCALE = 1.4;
  // the big clump of red roses on side 2, right of the picnic carpet as seen from there (world turned 180°, so screen right is world -x)
  // scale: the whole clump (stems, blooms, leaves) is built at design size and blown up by this much
  // centre, scale (built at design size, blown up by this much) and turn (π: the blooms lean toward the side-2 camera)
  const ROSE_BED = { x: -5.3, z: -5.4, scale: 2.4, turn: Math.PI };
  ROSE_BED.r = 0.55 * ROSE_BED.scale;
  // picnic on side 2: carpet centre, turn, design size (w × d) and how much it is scaled up (size). It lies just past the koala lane behind the tree, left of its hiding spot; the basket keeps clear of every walk.
  const PICNIC = { x: -1.0, z: -5.85, rot: Math.PI + 0.1, w: 3.0, d: 2.2, size: 1.5 };   // size 1.5: a 4.5 × 3.3 carpet the koala can sit on comfortably
  // wooden heart box on side 2 (its far left as seen from there): centre, turn (its front faces the picnic) and footprint w × d
  const HBOX = { x: 4.3, z: -5.2, rot: -Math.PI / 2, w: 2.3, d: 1.85 };
  const boxGap = (x, z) => {                       // how far (x, z) is outside the box footprint
    const dx = x - HBOX.x, dz = z - HBOX.z, c = Math.cos(HBOX.rot), sn = Math.sin(HBOX.rot);
    const lx = Math.abs(dx * c - dz * sn) - HBOX.w / 2, lz = Math.abs(dx * sn + dz * c) - HBOX.d / 2;
    return lx > 0 || lz > 0 ? Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) : Math.max(lx, lz);
  };
  // how far (x, z) is outside the carpet (0 or less = on it)
  const picnicGap = (x, z) => {
    const dx = x - PICNIC.x, dz = z - PICNIC.z, c = Math.cos(PICNIC.rot), sn = Math.sin(PICNIC.rot);
    const lx = Math.abs(dx * c - dz * sn) - PICNIC.w * PICNIC.size / 2, lz = Math.abs(dx * sn + dz * c) - PICNIC.d * PICNIC.size / 2;
    return lx > 0 || lz > 0 ? Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) : Math.max(lx, lz);
  };
  const GRASS_OUTER = 5.2 * GRASS_SCALE;
  {
    // pebble clusters out near the rim, clear of the picnic, the heart box and the koala's routes
    const peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), 60);
    const o = new THREE.Object3D(), pc = new THREE.Color(); let n = 0;
    for (let tries = 0; tries < 400 && n < 60; tries++) {
      const a = rand(0, Math.PI * 2), r = rand(6.6, GROUND_R - LIP - 0.2), cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      if (picnicGap(cx, cz) < 0.9 || boxGap(cx, cz) < 0.9) continue;
      if (Math.hypot(cx - ROSE_BED.x, cz - ROSE_BED.z) < ROSE_BED.r + 0.75) continue;   // pebbles stay clear of the roses
      for (let k = 0, m = Math.floor(rand(3, 6)); k < m && n < 60; k++) {
        const s = rand(0.06, 0.16);
        o.position.set(cx + rand(-0.35, 0.35), -2.5 + s * 0.25, cz + rand(-0.35, 0.35));
        o.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3)); o.scale.set(s * rand(1, 1.5), s * 0.55, s * rand(1, 1.4));
        o.updateMatrix(); peb.setMatrixAt(n, o.matrix);
        peb.setColorAt(n, pc.setHSL(0.09 + rand(-0.02, 0.03), 0.12, 0.62 + rand(-0.12, 0.1))); n++;
      }
      tries += 6;                                                       // clusters, not a sprinkle
    }
    peb.count = n; peb.castShadow = true; peb.receiveShadow = true; world.add(peb);
  }
  // same thickness as before: tuft count grows with the ring area
  const GRASS_TUFTS = Math.round(130 * (GRASS_OUTER ** 2 - 1.8 ** 2) / (5.2 ** 2 - 1.8 ** 2));
  for (let i = 0; i < GRASS_TUFTS; i++) {
    const a = rand(0, Math.PI * 2), r = rand(1.8, GRASS_OUTER);
    // the front stays a squashed oval like before; the back reaches further so the far side (side 2) is grassy too
    const x = Math.cos(a) * r, z = Math.sin(a) * r * (Math.sin(a) < 0 ? 1.05 : 0.8) + 0.5;
    if (Math.abs(x - 0.5) < 1.3 && z < 0.5 && z > -5.3) continue;   // clear strip behind the trunk for the koala (ends past its hiding spot)
    if (Math.abs(x - JAR_POS.x) < 0.75 && z > JAR_POS.z - 0.7 && z < JAR_POS.z + 2.5) continue;   // keep the jar (and the view of it) clear of tall grass
    if (Math.hypot(x + 4.25, z - 1.75) < 1.15) continue;   // the giant celosia grows here
    const pg = picnicGap(x, z);
    if (pg < 0.3) continue;                                // no grass through the picnic carpet
    const bg = boxGap(x, z);
    if (bg < 0.35) continue;                               // nor through the wooden box
    const rg = Math.hypot(x - ROSE_BED.x, z - ROSE_BED.z);
    if (rg < 0.45) continue;                               // nor right through the rose stems
    const n = 3 + (Math.random() * 3 | 0);
    for (let k = 0; k < n; k++) {
      const bk = grassBuckets[Math.random() * grassMats.length | 0];
      dummy.position.set(x, -2.5, z);
      dummy.rotation.set(rand(-0.35, 0.35), 0, rand(-0.4, 0.4));
      dummy.scale.set(1, rand(0.35, 1.1) * (r > 3.8 ? 1.2 : 0.8) * (pg < 1.6 || bg < 1.6 ? 0.5 : 1), 1);   // taller toward the outside, short round the picnic and the box so they stay in view
      dummy.updateMatrix();
      const g = grassGeo.clone().applyMatrix4(dummy.matrix);
      const p = g.attributes.position.array, nr = g.attributes.normal.array, ix = g.index.array;
      for (let q = 0; q < p.length; q++) { bk.pos.push(p[q]); bk.nor.push(nr[q]); }
      for (let q = 0; q < ix.length; q++) bk.idx.push(ix[q] + bk.count);
      bk.count += p.length / 3;
      g.dispose();
    }
  }
  grassBuckets.forEach((bk, i) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.nor, 3));
    g.setIndex(bk.idx);
    const m = new THREE.Mesh(g, grassMats[i]);
    m.castShadow = true; m.receiveShadow = true;
    world.add(m);
  });

  // trunk (leans right) + branch
  const trunkBase = new THREE.Vector3(0.5, -2.6, -0.9);
  const trunkTilt = 0.3;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.9, 9, 28, 8), M.bark);
  trunk.rotation.z = -trunkTilt;
  trunk.position.set(trunkBase.x + Math.sin(trunkTilt) * 4.5, trunkBase.y + Math.cos(trunkTilt) * 4.5, trunkBase.z);
  trunk.castShadow = true; trunk.receiveShadow = true;
  world.add(trunk);
  const trunkPt = t => new THREE.Vector3(trunkBase.x + Math.sin(trunkTilt) * t, trunkBase.y + Math.cos(trunkTilt) * t, trunkBase.z);
  { const top = trunkPt(9); blob(M.bark, 0.36, 0.36, 0.36, top.x, top.y, top.z, world, sphereMid); }   // rounded tip, so the zoom on the treetop never shows a cut end

  const branchStart = new THREE.Vector3(0.9, -1.95, -0.5);
  const branchEnd = new THREE.Vector3(-2.3, -1.2, 0.0);
  const mainBranch = cylinderBetween(branchStart, branchEnd, 0.3, 0.14, M.bark, world);
  const bunchMeshes = [];

  // leaf bunch at branch tip
  for (let i = 0; i < 9; i++) {
    const b = blob(pick(leafMats), rand(0.18, 0.34), rand(0.15, 0.28), rand(0.18, 0.3),
      branchEnd.x + rand(-0.35, 0.35), branchEnd.y + rand(-0.05, 0.4), branchEnd.z + rand(-0.2, 0.35), world, sphereMid);
    b.userData.bunch = true; bunchMeshes.push(b);
  }
  {
    const hit = cylinderBetween(branchStart, branchEnd, 0.42, 0.34, hitMat, world);
    hit.castShadow = false; hit.receiveShadow = false;
    registerBranch('lowBranch', [mainBranch, hit, ...bunchMeshes]);
  }

  // leafy stems
  leafStem(branchEnd.clone().add(new THREE.Vector3(0.1, 0.25, 0)), new THREE.Vector3(-0.5, 1, 0.05), 3.2, 0.5, world, 1.05, 'leftTall');
  leafStem(branchEnd.clone().add(new THREE.Vector3(0.0, 0.1, 0.1)), new THREE.Vector3(-1, 0.45, 0.2), 1.9, 0.25, world, 0.95, 'leftLow');
  leafStem(trunkPt(5.0), new THREE.Vector3(0.9, 0.7, 0.1), 3.0, -0.35, world, 1.15, 'rightHigh');
  leafStem(trunkPt(6.4), new THREE.Vector3(-0.1, 1, 0.1), 2.6, 0.2, world, 1.1, 'top');
  leafStem(trunkPt(3.9), new THREE.Vector3(1, 0.25, 0.3), 2.6, -0.3, world, 1.05, 'rightMid');
  leafStem(trunkPt(4.6), new THREE.Vector3(-1, 0.8, 0), 2.2, 0.5, world, 1.0, 'upperLeft');

  /* ---------- canopy: layered foliage clusters (soft, painterly shading) ---------- */
  // Each cluster is many soft puffs merged into one mesh. Vertex colours carry the
  // painted light: cool dark greens inside / underneath / at the back, warm
  // yellow-greens on the upper sun-facing edges. Canopy meshes are not in the
  // raycast lists, so the clickable stems and the koala still get every click.
  const FOLIAGE_RAMP = [0x2c5747, 0x3d764c, 0x579852, 0x7db75b, 0xaed06a, 0xdfe592].map(c => new THREE.Color(c));
  const FOLIAGE_LIGHT = new THREE.Vector3(-0.35, 1, 0.55).normalize();
  function rampColor(v, out) {
    v = THREE.MathUtils.clamp(v, 0, 1) * (FOLIAGE_RAMP.length - 1);
    const i = Math.min(FOLIAGE_RAMP.length - 2, v | 0);
    return out.copy(FOLIAGE_RAMP[i]).lerp(FOLIAGE_RAMP[i + 1], v - i);
  }
  const foliageMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x16240f });   // soft fill so undersides stay green, not black
  foliageMat.color.setScalar(1.08);
  // per-vertex rustle: outer puffs (aFlex → 1) flutter and lean more than the core
  windShader(foliageMat, 'foliage', `
    float fp = dot(position, vec3(2.3, 1.7, 2.9));
    // ===== WINDY WEATHER: START (turned off, kept for later) =====
    // float fl = sin(uTime * 5.0 + fp) * 0.6 + sin(uTime * 7.6 + fp * 1.3) * 0.4;
    // ===== WINDY WEATHER: END =====
    // ===== SUNNY WEATHER: START (active) =====
    float fl = sin(uTime * 2.2 + fp) * 0.6 + sin(uTime * 3.4 + fp * 1.3) * 0.4;
    // ===== SUNNY WEATHER: END =====
    transformed += normal * fl * aFlex * (0.012 + uWind * 0.028);
    transformed.x += uDir.x * aFlex * aFlex * uWind * 0.05;
    transformed.z += uDir.y * aFlex * aFlex * uWind * 0.05;`, 'attribute float aFlex;\n');
  const puffGeo = new THREE.SphereGeometry(1, 12, 9);

  // r: cluster radius, at: cluster centre (world space), center: centre of the whole
  // crown (for the big light gradient), bias: shifts the ramp (back layers < 0 < top layers)
  function foliageCluster(r, at, center, bias, puffs = 11) {
    const pos = [], nor = [], col = [], flex = [], idx = [];
    const pp = puffGeo.attributes.position.array, pn = puffGeo.attributes.normal.array, pi = puffGeo.index.array;
    const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), g = new THREE.Vector3();
    const jitter = rand(-0.04, 0.04);
    for (let k = 0; k < puffs; k++) {
      let px = 0, py = 0, pz = 0, pr = r * 0.62;               // first puff: the core
      if (k > 0) {
        const a = rand(0, Math.PI * 2), y = rand(-0.4, 1), h = Math.sqrt(1 - y * y), d = r * rand(0.36, 0.6);
        px = Math.cos(a) * h * d; py = y * d * 0.8; pz = Math.sin(a) * h * d;
        pr = r * rand(0.38, 0.54) * (y > 0.5 ? 0.88 : 1);
      }
      const inner = Math.hypot(px, py, pz) / r;                 // 0 at the core, ~0.7 at the rim
      const base = pos.length / 3;
      for (let q = 0; q < pp.length; q += 3) {
        n.set(pn[q], pn[q + 1], pn[q + 2]);
        v.set(px + pp[q] * pr, py + pp[q + 1] * pr * 0.88, pz + pp[q + 2] * pr);
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z);
        g.copy(v).add(at).sub(center).normalize();
        const crown = g.dot(FOLIAGE_LIGHT) * 0.5 + 0.5;         // where on the whole crown
        const wrap = n.dot(FOLIAGE_LIGHT) * 0.5 + 0.5;          // soft per-puff light
        const shade = 0.14 + crown * 0.42 + wrap * (0.12 + 0.18 * inner) + inner * 0.08 + bias + jitter;
        rampColor(shade, c); col.push(c.r, c.g, c.b);
        flex.push(Math.min(1, v.length() / (r * 1.1)));
      }
      for (let q = 0; q < pi.length; q++) idx.push(pi[q] + base);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aFlex', new THREE.Float32BufferAttribute(flex, 1));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, foliageMat);
    m.castShadow = true; m.receiveShadow = false;
    return m;
  }

  // sway hierarchy: crown root (barely moves) → limbs → leaf clusters (move most, a beat later)
  const windNodes = [];              // { node, o } for windSway
  const canopyClusters = [];         // for leaves torn loose by gusts
  const CROWN = new THREE.Vector3(2.6, 5.0, -1.6);
  const crownPivot = trunkPt(5.2);
  const crown = new THREE.Group(); crown.position.copy(crownPivot); world.add(crown);
  windNodes.push({ node: crown, o: { x: crownPivot.x, delay: 0, lean: 0.006, amp: 0.003, freq: 0.5, phase: 0, bx: 0, bz: 0 } });
  // world-space point -> local position inside a group anchored at `anchor`
  const rel = (p, anchor) => new THREE.Vector3().subVectors(p, anchor);

  function addClusters(parent, anchor, list, delay) {
    for (const [x, y, z, r, b] of list) {
      const at = new THREE.Vector3(x, y, z);
      const piv = new THREE.Group(); piv.position.copy(rel(anchor, parentAnchor(parent))); parent.add(piv);
      const m = foliageCluster(r, at, CROWN, b, r > 0.9 ? 13 : 10);
      m.position.copy(rel(at, anchor));
      m.rotation.y = rand(0, 6.28);
      piv.add(m);
      canopyClusters.push(m);
      windNodes.push({ node: piv, o: { x, delay, lean: 0.03 + r * 0.008, amp: 0.012 + rand(0, 0.008), freq: rand(0.8, 1.05), phase: rand(0, 6.28), bx: 0, bz: 0 } });
    }
  }
  const anchors = new Map([[crown, crownPivot]]);
  const parentAnchor = g => anchors.get(g);
  // a tapered bark limb in its own swaying group
  function limb(t0, end, r0, r1, clusters) {
    const start = trunkPt(t0);
    const g = new THREE.Group(); g.position.copy(rel(start, crownPivot)); crown.add(g);
    anchors.set(g, start);
    const tipLocal = rel(end, start);
    cylinderBetween(new THREE.Vector3(), tipLocal, r0, r1, M.bark, g);
    blob(M.bark, r1, r1, r1, tipLocal.x, tipLocal.y, tipLocal.z, g, sphereLo);
    windNodes.push({ node: g, o: { x: start.x, delay: 0.15, lean: 0.014, amp: 0.006, freq: 0.62, phase: rand(0, 6.28), bx: 0, bz: 0 } });
    addClusters(g, end, clusters, 0.45);   // outer clusters follow the limb a beat later
  }
  //        trunk t, limb end,                         r0,   r1,    clusters [x, y, z, radius, light bias]
  limb(5.4, new THREE.Vector3(4.6, 4.4, -1.6), 0.15, 0.06, [
    [4.8, 3.9, -1.9, 0.85, 0.0], [5.7, 4.35, -1.6, 0.7, 0.06], [4.4, 5.0, -1.45, 1.0, 0.08]]);
  limb(5.9, new THREE.Vector3(3.5, 3.7, -2.0), 0.13, 0.05, [
    [3.6, 3.55, -2.1, 0.9, -0.1], [2.4, 3.9, -2.35, 0.85, -0.18]]);
  limb(6.5, new THREE.Vector3(0.6, 4.8, -1.7), 0.14, 0.05, [
    [1.15, 4.2, -2.05, 0.85, -0.08], [0.0, 4.6, -1.85, 0.75, 0.0], [-0.85, 4.95, -1.6, 0.55, 0.08],
    [1.8, 5.2, -2.15, 1.0, -0.1], [0.6, 5.5, -1.55, 0.85, 0.08]]);
  limb(7.6, new THREE.Vector3(4.4, 6.2, -1.4), 0.12, 0.05, [
    [5.4, 5.4, -1.9, 0.75, -0.04], [4.0, 6.5, -1.25, 1.0, 0.15], [3.2, 6.25, -0.45, 0.68, 0.18], [4.8, 6.3, -1.8, 0.8, 0.05]]);
  limb(8.3, new THREE.Vector3(1.8, 6.8, -1.5), 0.11, 0.045, [
    [2.0, 7.0, -1.5, 1.0, 0.15], [1.0, 6.4, -1.9, 0.8, 0.05], [2.8, 7.6, -1.2, 0.85, 0.25]]);
  limb(6.9, new THREE.Vector3(-1.6, 4.3, -2.0), 0.13, 0.05, [
    [-1.7, 4.15, -2.15, 0.9, -0.06], [-2.75, 4.45, -1.9, 0.7, 0.04], [-0.9, 3.75, -2.3, 0.75, -0.14],
    [-1.2, 4.95, -1.75, 0.8, 0.12], [-2.2, 5.1, -2.2, 0.75, 0.06]]);
  // deep back fillers hang off the crown itself: they give the dark, cool inner volume
  addClusters(crown, trunkPt(6.4), [[3.2, 4.9, -2.45, 1.1, -0.22], [2.6, 6.0, -2.8, 1.3, -0.3], [1.2, 5.6, -2.7, 0.95, -0.26]], 0.3);

  /* ---------- background bushes (same foliage, gentle sway from the ground) ---------- */
  for (const [x, z, r] of [[-4.6, -2.4, 0.62], [-3.5, -3.4, 0.75], [5.0, -2.6, 0.66], [4.1, -3.5, 0.55]]) {
    const base = new THREE.Vector3(x, -2.5, z);
    const piv = new THREE.Group(); piv.position.copy(base); world.add(piv);
    for (let k = 0; k < 3; k++) {
      const at = new THREE.Vector3(x + (k - 1) * r * 0.75, -2.5 + r * (k === 1 ? 0.75 : 0.5), z + rand(-0.2, 0.2));
      const m = foliageCluster(r * (k === 1 ? 1 : 0.78), at, base.clone().setY(-2.9), -0.24, 9);
      m.position.copy(rel(at, base)); m.rotation.y = rand(0, 6.28);
      piv.add(m);
    }
    windNodes.push({ node: piv, o: { x, delay: 0, lean: 0.02, amp: 0.012, freq: rand(0.7, 0.95), phase: rand(0, 6.28), bx: 0, bz: 0 } });
  }

  /* ---------- flowers: giant lilies by the mailbox + small blooms in the grass ---------- */
  // Each group is merged into one vertex-coloured mesh (one draw call). aSway = height that drives
  // the bend, plant x, plant z, flutter. A bloom uses the height of the stem tip it sits on, so it
  // rides the stem as one piece instead of shearing.
  function floraBatch() {
    const pos = [], nor = [], col = [], sway = [], idx = [], v = new THREE.Vector3(), c = new THREE.Color();
    return {
      // paint(c, u, v) sets the colour; h: fixed bend height, or null to use each vertex's own height
      add(geo, matrix, paint, plant, h = null, flex = 0) {
        const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, base = pos.length / 3;
        const nm = new THREE.Matrix3().getNormalMatrix(matrix);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(matrix); pos.push(v.x, v.y, v.z);
          sway.push(h === null ? Math.max(0, v.y) : h, plant.x, plant.z, flex * uv.getY(i));
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
          paint(c, uv.getX(i), uv.getY(i)); col.push(c.r, c.g, c.b);
        }
        for (let i = 0; i < geo.index.count; i++) idx.push(geo.index.getX(i) + base);
      },
      mesh(key, glsl) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 4));
        g.setIndex(idx);
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
        const m = new THREE.Mesh(g, mat);
        // the shadow pass bends the same way, so petals never catch a stale shadow of themselves
        m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
        windShader(mat, key, glsl, 'attribute vec4 aSway;\n');
        // thin petals let light through: a little of their own colour fills the shaded side
        const bend = mat.onBeforeCompile;
        mat.onBeforeCompile = sh => {
          bend(sh);
          sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor * 0.24;');
        };
        windShader(m.customDepthMaterial, key + 'Depth', glsl, 'attribute vec4 aSway;\n');
        m.castShadow = true; m.receiveShadow = true;
        m.position.y = ground.position.y;
        world.add(m);
        return m;
      },
    };
  }
  // a curved sheet: f(s 0..1 along, w -1..1 across, out) -> point. Petals and leaves are all sheets.
  function sheet(ns, nw, f) {
    const g = new THREE.PlaneGeometry(1, 1, nw, ns), p = g.attributes.position, uv = g.attributes.uv, o = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { f(uv.getY(i), uv.getX(i) * 2 - 1, o); p.setXYZ(i, o.x, o.y, o.z); }
    g.computeVertexNormals();
    return g;
  }
  const mix = (a, b, k) => a + (b - a) * k;
  const flat = hex => { const k = new THREE.Color(hex); return c => c.copy(k); };
  const fade = (from, to) => { const a = new THREE.Color(from), b = new THREE.Color(to); return (c, u, v) => c.copy(a).lerp(b, v); };
  const mat4 = (p, q, s = 1) => new THREE.Matrix4().compose(p, q, new THREE.Vector3(s, s, s));
  const spinY = a => new THREE.Quaternion().setFromAxisAngle(UP, a);
  const aim = (dir, spin = 0) => new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()).multiply(spinY(spin));
  const NO_TURN = new THREE.Matrix4();

  // tapered tube along a curve (uv.y runs from base to tip)
  function stemGeo(curve, r0, r1, segs, sides) {
    const g = new THREE.TubeGeometry(curve, segs, 1, sides, false), p = g.attributes.position, uv = g.attributes.uv, o = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const k = Math.floor(i / (sides + 1)) / segs;
      curve.getPointAt(k, q);
      o.fromBufferAttribute(p, i).sub(q).multiplyScalar(mix(r0, r1, k)).add(q);
      p.setXYZ(i, o.x, o.y, o.z); uv.setXY(i, uv.getY(i), k);
    }
    return g;
  }
  // arching blade leaf, growing out along +z
  const bladeGeo = (len, width, droop) => sheet(9, 2, (s, w, o) => {
    const wd = width * Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.93 + 0.07)), 0.7);
    o.set(w * wd, len * (s * 0.95 - s * s * droop), len * (s * 0.22 + s * s * 0.5) + Math.abs(w) * wd * 0.35);
  });

  /* giant lilies */
  // trumpet petal: hugs the axis (+y), then flares and curls back at the tip
  const lilyPetal = width => sheet(10, 4, (s, w, o) => {
    const wd = width * Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * Math.pow(s, 0.85))), 0.8);
    const r = 0.05 + 0.13 * s + 0.44 * Math.pow(s, 2.6);
    o.set(w * wd, 0.9 * s - 0.3 * Math.pow(s, 4), r - w * w * wd * 0.3 + (1 - Math.abs(w)) * 0.015);
  });
  const lilyInner = lilyPetal(0.285), lilyOuter = lilyPetal(0.215);
  const filamentGeo = stemGeo(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.1, 0.02), new THREE.Vector3(0, 0.5, 0.05), new THREE.Vector3(0, 0.74, 0.17)), 0.013, 0.009, 5, 4);
  const antherGeo = new THREE.SphereGeometry(1, 7, 5); antherGeo.scale(0.045, 0.02, 0.022); antherGeo.translate(0, 0.75, 0.175);
  const pistilGeo = stemGeo(new THREE.LineCurve3(new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0, 0.84, 0)), 0.018, 0.026, 2, 5);
  const LILY_GREEN = { stem: fade(0x4f8548, 0x8cb865), leaf: fade(0x44783f, 0x86b45c) };
  const lilyPaint = (body, blush) => {
    const throat = new THREE.Color(0xf6b04a), glow = new THREE.Color(0xfbe08a), b = new THREE.Color(body), k = new THREE.Color(blush);
    return (c, u, v) => {
      if (v < 0.36) c.copy(throat).lerp(glow, v / 0.36); else c.copy(glow).lerp(b, Math.min(1, (v - 0.36) / 0.26));
      const rib = Math.max(0, 1 - Math.abs(u * 2 - 1) * 1.7);                 // soft blush down the middle
      c.lerp(k, rib * 0.6 * THREE.MathUtils.smoothstep(v, 0.3, 0.6) * (1 - v * 0.35));
    };
  };
  const LILY = { cream: lilyPaint(0xfff6e6, 0xf6e3b4), pink: lilyPaint(0xfbcdd2, 0xee98ab), blush: lilyPaint(0xffeee9, 0xf7bcc4) };
  // base on the ground, stem tip, the way the bloom faces, bloom size, colour, leaf count
  // (all behind the mailbox and right of the koala's hiding spot, below the lower right branch)
  const LILIES = [
    { base: [3.75, -0.45], tip: [4.15, 3.0], tz: -0.3, face: [-0.35, 0.3, 1], size: 1.0, look: 'cream', leaves: 6, bud: [0.42, 2.5, 0.1] },
    { base: [4.55, -0.15], tip: [5.1, 2.2], tz: 0.05, face: [0.05, 0.22, 1], size: 0.92, look: 'pink', leaves: 6 },
    { base: [4.25, 0.35], tip: [4.42, 1.5], tz: 0.55, face: [-0.1, 0.6, 1], size: 0.78, look: 'blush', leaves: 5 },
    { base: [5.1, -0.95], tip: [5.8, 3.15], tz: -0.8, face: [0.3, 0.38, 1], size: 0.86, look: 'blush', leaves: 5 },
  ];
  const lilyBatch = floraBatch();
  LILIES.forEach((L, li) => {
    const [bx, bz] = L.base, base = new THREE.Vector3(bx, 0, bz), tip = new THREE.Vector3(L.tip[0], L.tip[1], L.tz);
    const face = new THREE.Vector3(...L.face).normalize();
    // rises almost straight, bows outward, then the neck turns to where the bloom looks
    const curve = new THREE.CatmullRomCurve3([
      base.clone().setY(-0.05),
      new THREE.Vector3(mix(bx, tip.x, 0.1), tip.y * 0.36, mix(bz, tip.z, 0.2)),
      new THREE.Vector3(mix(bx, tip.x, 0.48), tip.y * 0.74, mix(bz, tip.z, 0.45)),
      tip.clone().addScaledVector(face, -0.22).add(new THREE.Vector3(0, -0.06, 0)),
      tip]);
    lilyBatch.add(stemGeo(curve, 0.085, 0.055, 22, 8), NO_TURN, LILY_GREEN.stem, base);
    for (let i = 0; i < L.leaves; i++) {
      const g = bladeGeo(rand(1.05, 1.5) * (0.72 + tip.y * 0.11), rand(0.12, 0.16), rand(0.3, 0.55));
      lilyBatch.add(g, mat4(base.clone().setY(i * 0.07), spinY(li + i * 2.4 + rand(-0.25, 0.25))), LILY_GREEN.leaf, base, null, 0.5);
      g.dispose();
    }
    const turn = li * 0.35;
    for (let i = 0; i < 6; i++) {
      const q = aim(face, turn + i * Math.PI / 3), at = tip.clone().addScaledVector(face, -0.05);
      const s = L.size * rand(0.95, 1.05);
      lilyBatch.add(i % 2 ? lilyOuter : lilyInner, mat4(at, q, s), LILY[L.look], base, tip.y, 1);
      const qs = aim(face, turn + (i + 0.5) * Math.PI / 3);
      lilyBatch.add(filamentGeo, mat4(at, qs, L.size), flat(0xe6e3a0), base, tip.y);
      lilyBatch.add(antherGeo, mat4(at, qs, L.size), flat(0x6b3420), base, tip.y);
    }
    lilyBatch.add(pistilGeo, mat4(tip, aim(face), L.size), flat(0xb9cf7a), base, tip.y);
    if (L.bud) {                                             // an unopened bud on a side shoot
      const [dx, y, dz] = L.bud, from = curve.getPointAt(0.62), end = new THREE.Vector3(from.x + dx, y, from.z + dz);
      const side = new THREE.QuadraticBezierCurve3(from, new THREE.Vector3(from.x + dx * 0.8, mix(from.y, y, 0.3), from.z + dz), end);
      lilyBatch.add(stemGeo(side, 0.045, 0.035, 7, 6), NO_TURN, LILY_GREEN.stem, base);
      const bud = new THREE.SphereGeometry(1, 10, 9); bud.scale(0.1, 0.29, 0.1); bud.translate(0, 0.24, 0);
      lilyBatch.add(bud, mat4(end, aim(new THREE.Vector3(0.3, 1, 0.25))), fade(0x9dbb6a, 0xfdf0dc), base, y);
    }
  });
  // same wind as the grass but slower and grander: the bend grows with height², the bloom nods a beat later
  const GIANT_SWAY = `
    float lh = aSway.x, lp = aSway.y * 0.9 + aSway.z * 0.6;
    float lw = sin(uTime * 0.75 - lp - lh * 0.22) * 0.65 + sin(uTime * 1.2 - lp * 1.7) * 0.35;
    float lb = (uWind * 0.42 + lw * (0.07 + uWind * 0.13)) * lh * lh * 0.05;
    float lf = sin(uTime * 1.6 - lp * 2.0 + position.y * 3.0) * aSway.w * aSway.w * (0.008 + uWind * 0.022);
    transformed += normal * lf;
    transformed.x += uDir.x * lb;
    transformed.z += uDir.y * lb;
    transformed.y -= lb * lb / (lh + 0.5) * 0.6;`;
  const lilies = lilyBatch.mesh('lily', GIANT_SWAY);

  /* giant celosia (cockscomb): ruffled crests on bristly flared stalks, left of the jar */
  // one closed surface per head: stalk -> flare -> curled rim -> folded crown. uv.x = fold height (for the colour), uv.y = base..crown
  function celosiaHead(seed) {
    const NA = 80, NS = 50, STALK = 0.44, g = new THREE.PlaneGeometry(1, 1, NA, NS), p = g.attributes.position, uv = g.attributes.uv;
    const waves = Array.from({ length: 7 }, (_, j) => { const a = j * Math.PI / 7 + seed; return [Math.cos(a) * 12.5, Math.sin(a) * 12.5, seed * 7.3 + j * j * 1.9]; });
    // the zero lines of a few crossed waves wander like the folds of a real cockscomb
    const fold = (x, z) => { let s = 0; for (const [kx, kz, f] of waves) s += Math.cos(kx * x + kz * z + f); return Math.exp(-s * s * 0.8); };
    for (let i = 0; i < p.count; i++) {
      const row = Math.round(uv.getY(i) * NS), col = Math.round(uv.getX(i) * NA), s = row / NS, a = (col % NA) / NA * Math.PI * 2 + Math.PI;
      const sx = Math.sin(a), cz = Math.cos(a);
      let r, y, ridge;
      if (s < STALK) {
        const k = s / STALK, bristle = ((col >> 1) + row) % 2;
        r = (0.065 + 0.06 * k + 0.3 * Math.pow(k, 3.6)) * (1 + (bristle - 0.5) * 0.24 * (1 - k * 0.5)) * (1 + 0.1 * Math.sin(a * 7 + seed) * k * k);
        y = 0.92 * k; ridge = bristle;
      } else {
        const k = (s - STALK) / (1 - STALK), th = k * Math.PI * 0.62;             // 0 at the flare, 1 at the top of the crown
        const rr = k < 0.24 ? mix(0.425, 0.54, Math.sin(k / 0.24 * Math.PI / 2)) : 0.54 * Math.cos((k - 0.24) / 0.76 * Math.PI / 2);
        ridge = fold(sx * rr / 0.54, cz * rr / 0.54 + k * 0.4);
        const edge = Math.max(0, 1 - Math.abs(k - 0.2) / 0.3);                    // the rim waves in and out, up and down
        const lift = Math.min(1, k / 0.12) * 0.12 * (ridge - 0.4);
        r = Math.max(0, rr * (1 + edge * 0.1 * Math.sin(a * 9 + seed * 3)) + lift * (rr / 0.54));
        y = 0.92 + (k < 0.12 ? -0.05 * Math.sin(k / 0.12 * Math.PI) : 0) + 0.34 * Math.sin(Math.min(Math.PI / 2, th)) + lift * 0.9 + edge * 0.045 * Math.sin(a * 7 + seed * 5);
      }
      const oval = mix(1, 0.72, Math.min(1, s / STALK));                           // crests are wider than they are deep
      p.setXYZ(i, sx * r, y, cz * r * oval);
      uv.setXY(i, ridge, s);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal;                                                  // close the seam (it sits at the back)
    for (let row = 0; row <= NS; row++) {
      const l = row * (NA + 1), e = l + NA, x = n.getX(l) + n.getX(e), y = n.getY(l) + n.getY(e), z = n.getZ(l) + n.getZ(e), d = Math.hypot(x, y, z) || 1;
      n.setXYZ(l, x / d, y / d, z / d); n.setXYZ(e, x / d, y / d, z / d);
    }
    return g;
  }
  const celosiaPaint = (deep, crest) => {
    const D = new THREE.Color(deep), C = new THREE.Color(crest), green = new THREE.Color(0x93a56c), pale = new THREE.Color(0xfbe6d2), rose = new THREE.Color(0xd98f97), t = new THREE.Color();
    return (c, ridge, s) => {
      if (s >= 0.44) { c.copy(D).lerp(C, Math.pow(ridge, 1.3)); return; }
      const k = s / 0.44;
      c.copy(green).lerp(rose, THREE.MathUtils.smoothstep(k, 0.05, 0.5));
      c.lerp(t.copy(pale), ridge * 0.75 * (1 - k * 0.75)).lerp(D, k * k * k * 0.5);
    };
  };
  const CELOSIA_R = 1.33;                                                           // half width of the whole plant
  const celosiaBatch = floraBatch();
  {
    const heads = [0.4, 1.7, 2.9].map(celosiaHead);
    const paints = [celosiaPaint(0xc9647f, 0xf7b3c2), celosiaPaint(0xd99a3c, 0xf9dc85), celosiaPaint(0xd97c62, 0xf9c3a0)];   // soft pink, butter yellow, peach
    const plant = { x: -4.25, z: 1.5 }, root = new THREE.Vector3();
    //  x, y, z of the stalk's foot, lean sideways, lean forward, size, head shape, colour
    for (const [x, y, z, lx, lz, size, shape, tone] of [
      [0.0, 1.0, -0.12, 0.0, 0.12, 1.1, 0, 1],
      [-0.4, 0.95, -0.35, -0.22, 0.0, 0.98, 1, 2], [0.42, 0.98, -0.35, 0.22, 0.0, 0.96, 2, 0],
      [-0.55, 0.55, -0.05, -0.38, 0.12, 0.92, 2, 0], [0.55, 0.52, -0.05, 0.4, 0.12, 0.92, 1, 1],
      [-0.3, 0.5, 0.25, -0.14, 0.25, 0.84, 0, 1], [0.32, 0.55, 0.22, 0.13, 0.25, 0.84, 1, 2],
      [0.02, 0.28, 0.45, 0.02, 0.3, 0.8, 2, 0],
      [-0.42, 0.22, 0.42, -0.3, 0.3, 0.5, 1, 2], [0.42, 0.2, 0.45, 0.3, 0.3, 0.52, 0, 1],
    ]) {
      const foot = new THREE.Vector3(x, y, z), dir = new THREE.Vector3(lx, 1, lz).normalize();
      const from = root.clone().set(x * 0.3, 0, z * 0.3);
      const stem = stemGeo(new THREE.QuadraticBezierCurve3(from, foot.clone().addScaledVector(dir, -y * 0.5), foot.clone().addScaledVector(dir, 0.04)), 0.075, 0.065 * size, 6, 7);
      celosiaBatch.add(stem, NO_TURN, fade(0x5f8f4c, 0x93a56c), plant); stem.dispose();
      celosiaBatch.add(heads[shape], mat4(foot, aim(dir), size), paints[tone], plant);
    }
    // broad leaves in tiers round the foot: they arch over and hang outward, upper side to the viewer
    const leaf = sheet(9, 4, (s, w, o) => {
      const wd = 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(s, 0.8) * 0.95 + 0.05)), 0.85);
      o.set(w * wd, 0.72 * s - 1.0 * s * s + Math.abs(w) * wd * 0.3, 0.92 * s);
    });
    const rib = new THREE.Color(0xa9cc78), leafTone = fade(0x3f7a3c, 0x7fb556);
    const leafPaint = (c, u, v) => { leafTone(c, u, v); if (Math.abs(u - 0.5) < 0.1) c.lerp(rib, 0.55); };
    const roll = new THREE.Quaternion();
    for (let i = 0; i < 24; i++) {
      const k = i / 23, a = i * 2.4 + rand(-0.15, 0.15);
      roll.setFromAxisAngle(Z, Math.sin(a) * 0.65);
      celosiaBatch.add(leaf, mat4(root.clone().setY(mix(0.2, 0.72, k)), spinY(a).multiply(roll), mix(1.12, 0.78, k) * rand(0.93, 1.07)), leafPaint, plant, null, 0.4);
    }
    leaf.dispose();
    heads.forEach(g => g.dispose());
  }
  const celosia = celosiaBatch.mesh('lily', GIANT_SWAY);                            // same slow sway as the lilies (and the same shader program)

  /* small flowers scattered in the grass */
  const petalGeo = (len, width, cup, notch) => sheet(4, 2, (s, w, o) => {
    const wd = width * Math.pow(Math.sin(Math.PI * (0.12 + 0.8 * s)), 0.7);
    o.set(w * wd, cup * s * s + w * w * wd * 0.25, 0.02 + len * s - (1 - Math.abs(w)) * notch * Math.pow(s, 4));
  });
  const FLOWER = {
    daisy: { petal: petalGeo(0.145, 0.034, 0.012, 0), n: 11, eye: 0.05 },
    blossom: { petal: petalGeo(0.13, 0.07, 0.045, 0.018), n: 5, eye: 0.034 },
  };
  const eyeGeo = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  // tulip bud: overlapping petals that wrap an egg shape
  const tulipPetal = sheet(6, 3, (s, w, o) => {
    const r = 0.088 * Math.pow(Math.sin(Math.PI * (0.13 + 0.64 * s)), 0.8), a = w * 1.0 * Math.pow(1 - s * s * 0.85, 0.6);
    o.set(Math.sin(a) * r, 0.25 * s, Math.cos(a) * r);
  });
  const smallLeaf = bladeGeo(0.3, 0.032, 0.35);
  const PALETTE = {
    daisy: [[0xfffdf6, 0xffffff], [0xfffdf6, 0xffffff], [0xf9c6d0, 0xfde3e6], [0xcdbcec, 0xe6dcf7]],
    blossom: [[0xf08fa8, 0xf9bccb], [0xa98fdc, 0xcdbdf0], [0x7fb8e6, 0xb5daf5], [0xf6a97c, 0xfcd0ae], [0xf7cf56, 0xfce68f]],
    tulip: [[0xec7f97, 0xf8b4c0], [0xf9c74a, 0xffe58e], [0xf39a72, 0xfcc7a2], [0xb79be2, 0xd9c9f3]],
  };
  // keep-out circles [x, z, radius]: trunk, jar, the mailbox post (wide and narrow layouts), the celosia, the lilies
  const KEEP_OUT = [[trunkBase.x, trunkBase.z, 1.25], [JAR_POS.x, JAR_POS.z, 0.85], [2.57, 1.44, 0.42], [2.02, 1.73, 0.42], [-4.25, 1.5, 0.95], [ROSE_BED.x, ROSE_BED.z, ROSE_BED.r + 0.12], ...LILIES.map(L => [...L.base, 0.3])];
  const flowerSpots = [];
  const canPlant = (x, z) => Math.hypot(x, z) < 5.9 * GRASS_SCALE
    && (z > -1.7 || z < -5.3)                                                         // the koala strolls (and hides) behind the tree
    && !(Math.abs(x - JAR_POS.x) < 0.7 && z > JAR_POS.z && z < JAR_POS.z + 1.9)        // clear view of the jar
    && KEEP_OUT.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r)
    && picnicGap(x, z) > 0.7                                                           // not on (or right in front of) the picnic carpet
    && boxGap(x, z) > 0.5                                                              // nor round the wooden box
    && flowerSpots.every(f => Math.hypot(x - f.x, z - f.z) > 0.27);
  const flowerBatch = floraBatch();
  function plantFlower(kind, colours, x, z) {
    const base = new THREE.Vector3(x, 0, z), size = rand(0.85, 1.25), h = rand(0.26, 0.58);
    const tip = new THREE.Vector3(x + rand(-0.1, 0.1), h, z + rand(-0.02, 0.08));
    const stem = stemGeo(new THREE.QuadraticBezierCurve3(base, new THREE.Vector3(x, h * 0.6, z), tip), 0.014, 0.011, 4, 4);
    flowerBatch.add(stem, NO_TURN, LILY_GREEN.stem, base); stem.dispose();
    const a0 = rand(0, 6.28), paint = fade(...colours);
    for (let i = 0; i < 2; i++) flowerBatch.add(smallLeaf, mat4(base, spinY(a0 + i * 2.6), rand(0.7, 1.05)), LILY_GREEN.leaf, base);
    if (kind === 'tulip') {
      const dir = new THREE.Vector3(rand(-0.25, 0.25), 1, rand(-0.05, 0.3));
      for (let i = 0; i < 5; i++) flowerBatch.add(tulipPetal, mat4(tip, aim(dir, a0 + i * Math.PI * 0.4), size * (i % 2 ? 1 : 0.94)), paint, base, h);
      return;
    }
    const F = FLOWER[kind], dir = new THREE.Vector3(rand(-0.5, 0.5), rand(0.55, 1), rand(0.7, 1.1));   // look up and toward the viewer
    for (let i = 0; i < F.n; i++) flowerBatch.add(F.petal, mat4(tip, aim(dir, a0 + i * Math.PI * 2 / F.n), size * rand(0.94, 1.06)), paint, base, h);
    flowerBatch.add(eyeGeo, mat4(tip, aim(dir), size * F.eye), flat(kind === 'daisy' ? 0xf5bd3a : 0xfbe7a0), base, h);
  }
  // little drifts of one kind and colour, like flowers that seeded themselves
  // same density as before over the wider lawn: the count grows with the area
  const FLOWER_COUNT = Math.round(84 * GRASS_SCALE ** 2);
  for (let tries = 0; tries < 1500 * GRASS_SCALE ** 2 && flowerSpots.length < FLOWER_COUNT; tries++) {
    const a = rand(0, Math.PI * 2), r = 5.8 * GRASS_SCALE * Math.sqrt(Math.random()), cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    const kind = pick(['daisy', 'daisy', 'blossom', 'blossom', 'tulip']), colours = pick(PALETTE[kind]);
    for (let k = 1 + (Math.random() * 4 | 0); k > 0; k--) {
      const x = cx + rand(-0.5, 0.5), z = cz + rand(-0.4, 0.4);
      if (!canPlant(x, z)) continue;
      flowerSpots.push({ x, z });
      plantFlower(kind, colours, x, z);
    }
  }
  // exactly the grass wave, so flowers and blades around them move together
  flowerBatch.mesh('flower', `
    float fh = aSway.x, gp = aSway.y * 0.9 + aSway.z * 0.6;
    // ===== WINDY WEATHER: START (turned off, kept for later) =====
    // float gw = sin(uTime * 3.2 - gp) * 0.6 + sin(uTime * 5.3 - gp * 1.7) * 0.4;
    // ===== WINDY WEATHER: END =====
    // ===== SUNNY WEATHER: START (active) =====
    float gw = sin(uTime * 1.3 - gp) * 0.6 + sin(uTime * 2.1 - gp * 1.7) * 0.4;
    // ===== SUNNY WEATHER: END =====
    float gb = (uWind * 0.5 + gw * (0.07 + uWind * 0.14)) * fh * fh * 0.42;
    transformed.x += uDir.x * gb;
    transformed.z += uDir.y * gb;
    transformed.y -= abs(gb) * fh * 0.3;`);

  /* red roses: a big clump on side 2, right of the picnic carpet (ROSE_BED) */
  // One merged mesh like the other flora: every petal, leaf and stem shares a handful of geometries and one material.
  {
    // a cupped petal wrapped round the bloom's axis (+y) on its +z side; the top edge is rounded and
    // the outer petals open out and roll back at the lip. uv.y runs base -> lip (for the colour).
    const rosePetal = (span, r0, grow, height, open) => sheet(7, 6, (s, w, o) => {
      const a = w * span * Math.pow(Math.sin(Math.PI * (0.12 + 0.7 * s)), 0.5);
      const r = r0 + grow * s + open * Math.pow(s, 2.2) + open * 0.9 * Math.pow(Math.max(0, s - 0.7), 2);
      o.set(Math.sin(a) * r, height * s - w * w * 0.22 * height * s * s * s - open * 0.45 * s * s * s, Math.cos(a) * r);
    });
    //            petal geometry                              count, base height, spiral turn, colour (heart -> lip)
    const RINGS = [
      { g: rosePetal(1.6, 0.01, 0.026, 0.14, -0.012), n: 3, y: 0.035, turn: 0.0, paint: fade(0x3e040e, 0x7c0c20) },   // tight heart, curling in
      { g: rosePetal(1.45, 0.02, 0.04, 0.155, -0.004), n: 4, y: 0.025, turn: 0.5, paint: fade(0x46050f, 0x880e24) },
      { g: rosePetal(1.3, 0.034, 0.054, 0.16, 0.03),   n: 5, y: 0.015, turn: 0.2, paint: fade(0x4e0712, 0x951128) },
      { g: rosePetal(1.15, 0.044, 0.064, 0.15, 0.07),  n: 5, y: 0.005, turn: 0.9, paint: fade(0x560814, 0x9f142c) },
      { g: rosePetal(1.0, 0.05, 0.07, 0.12, 0.13),     n: 5, y: -0.01, turn: 0.45, paint: fade(0x5c0a17, 0xa8172f) },   // guard petals, rolled back
    ];
    // pointed sepals: hanging down and out under a bloom, or hugging a bud upward
    const sepalOpen = sheet(4, 2, (s, w, o) => { const wd = 0.024 * Math.pow(1 - s, 0.7); o.set(w * wd, -0.02 * s - 0.07 * s * s, 0.025 + 0.11 * s); });
    const sepalBud = sheet(4, 2, (s, w, o) => { const wd = 0.026 * (1 - s * 0.9); o.set(w * wd, 0.015 + 0.13 * s, 0.035 + 0.02 * Math.sin(Math.PI * s) - 0.01 * s); });
    const hipGeo = new THREE.SphereGeometry(1, 8, 6); hipGeo.scale(0.032, 0.036, 0.032);
    // oval leaflet folded up along its midrib, growing out along +z
    const leaflet = sheet(6, 3, (s, w, o) => { const wd = 0.048 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.94 + 0.06)), 0.8); o.set(w * wd, 0.035 * s - 0.06 * s * s + Math.abs(w) * wd * 0.4, 0.14 * s); });
    const thornGeo = new THREE.ConeGeometry(0.007, 0.028, 4); thornGeo.translate(0, 0.014, 0);
    const STEM = fade(0x2a4f26, 0x3e6b33), LEAF = fade(0x2c5a2a, 0x558f42), SEPAL = fade(0x2f5c2b, 0x4c8040), THORN = flat(0x6a4a2a);
    const roseBatch = floraBatch();

    // offset from the bed's centre, stem height, lean (x, z: toward its camera is +z before the turn), size, open bloom or bud
    const ROSES = [
      [0.0, 0.0, 0.92, -0.06, 0.22, 1.0, true],
      [-0.3, 0.16, 0.76, -0.28, 0.3, 0.92, true],
      [0.28, -0.12, 0.84, 0.26, 0.14, 0.95, true],
      [0.1, 0.34, 0.6, 0.14, 0.42, 0.86, true],
      [-0.12, -0.24, 0.76, -0.14, 0.06, 0.7, false],
      [0.4, 0.2, 0.62, 0.34, 0.3, 0.66, false],
    ];
    const tmp = new THREE.Vector3(), tan = new THREE.Vector3();
    const S = ROSE_BED.scale;
    const tc = Math.cos(ROSE_BED.turn), ts = Math.sin(ROSE_BED.turn);   // the layout (offsets and leans) turned to face its camera
    ROSES.forEach(([dx0, dz0, h0, lx0, lz0, size0, open], ri) => {
      const dx = (dx0 * tc + dz0 * ts) * S, dz = (dz0 * tc - dx0 * ts) * S, lx = lx0 * tc + lz0 * ts, lz = lz0 * tc - lx0 * ts, h = h0 * S, size = size0 * S;
      const base = new THREE.Vector3(ROSE_BED.x + dx, 0, ROSE_BED.z + dz);
      const tip = base.clone().add(new THREE.Vector3(lx * h, h, lz * h));
      const curve = new THREE.QuadraticBezierCurve3(base.clone().setY(-0.04), base.clone().add(new THREE.Vector3(lx * h * 0.15, h * 0.55, lz * h * 0.15)), tip);
      const stem = stemGeo(curve, 0.019 * S, 0.013 * S, 14, 8);
      roseBatch.add(stem, NO_TURN, STEM, base); stem.dispose();
      // a few thorns, and two or three leaves of three leaflets up the stem
      for (let i = 0; i < 3; i++) {
        const k = 0.2 + i * 0.22 + rand(-0.04, 0.04);
        curve.getPointAt(k, tmp); curve.getTangentAt(k, tan);
        const side = new THREE.Vector3(Math.cos(ri * 2 + i * 2.3), 0.35, Math.sin(ri * 2 + i * 2.3));
        roseBatch.add(thornGeo, mat4(tmp, aim(side), S), THORN, base);
      }
      const leaves = h0 > 0.65 ? 3 : 2;
      for (let i = 0; i < leaves; i++) {
        const k = 0.28 + i * (0.42 / leaves) + rand(-0.03, 0.03), a = ri * 1.7 + i * 2.5 + rand(-0.3, 0.3);
        curve.getPointAt(k, tmp);
        const ls = rand(0.85, 1.1) * (open ? 1 : 0.85) * S;
        roseBatch.add(leaflet, mat4(tmp, spinY(a), ls), LEAF, base, null, 0.4);
        roseBatch.add(leaflet, mat4(tmp, spinY(a + 0.75).multiply(new THREE.Quaternion().setFromAxisAngle(Z, 0.3)), ls * 0.78), LEAF, base, null, 0.4);
        roseBatch.add(leaflet, mat4(tmp, spinY(a - 0.75).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -0.3)), ls * 0.78), LEAF, base, null, 0.4);
      }
      // the head nods a little further than the stem leans, so the spiral of petals shows toward the viewer
      const dir = new THREE.Vector3(lx * 1.25, 1, lz * 1.25).normalize(), spin = ri * 1.3, head = size * 0.85;
      roseBatch.add(hipGeo, mat4(tip, aim(dir), head), SEPAL, base, tip.y);
      if (open) {
        for (let i = 0; i < 5; i++) roseBatch.add(sepalOpen, mat4(tip, aim(dir, spin + 0.3 + i * Math.PI * 0.4), head), SEPAL, base, tip.y);
        for (const R of RINGS) {
          const at = tip.clone().addScaledVector(dir, R.y * head);
          for (let i = 0; i < R.n; i++) roseBatch.add(R.g, mat4(at, aim(dir, spin + R.turn + i * Math.PI * 2 / R.n), head * rand(0.95, 1.05)), R.paint, base, tip.y, 0.5);
        }
      } else {                                               // a closed bud: the two inner rings, wrapped by upright sepals
        for (let r = 0; r < 2; r++) {
          const R = RINGS[r], at = tip.clone().addScaledVector(dir, R.y * head);
          for (let i = 0; i < R.n; i++) roseBatch.add(R.g, mat4(at, aim(dir, spin + R.turn + i * Math.PI * 2 / R.n), head), R.paint, base, tip.y);
        }
        for (let i = 0; i < 5; i++) roseBatch.add(sepalBud, mat4(tip, aim(dir, spin + i * Math.PI * 0.4), head), SEPAL, base, tip.y);
      }
    });
    // the gentle wind of the grass, slowed for the tall stems; blooms ride their stem tips, leaves flutter
    const roseMesh = roseBatch.mesh('rose', `
      float rh = aSway.x, rp = aSway.y * 0.9 + aSway.z * 0.6;
      // ===== WINDY WEATHER: START (turned off, kept for later) =====
      // float rw = sin(uTime * 2.8 - rp) * 0.6 + sin(uTime * 4.6 - rp * 1.7) * 0.4;
      // ===== WINDY WEATHER: END =====
      // ===== SUNNY WEATHER: START (active) =====
      float rw = sin(uTime * 0.9 - rp) * 0.6 + sin(uTime * 1.5 - rp * 1.7) * 0.4;
      // ===== SUNNY WEATHER: END =====
      float rb = (uWind * 0.45 + rw * (0.07 + uWind * 0.14)) * rh * rh * ${(0.3 / ROSE_BED.scale).toFixed(3)};   // big stems: a slow, grand bend like the lilies
      float rf = sin(uTime * 2.3 - rp * 2.0 + position.y * 4.0) * aSway.w * (0.006 + uWind * 0.014);
      transformed += normal * rf;
      transformed.x += uDir.x * rb;
      transformed.z += uDir.y * rb;
      transformed.y -= abs(rb) * rh * 0.3;`);
    [...RINGS.map(R => R.g), sepalOpen, sepalBud, hipGeo, leaflet, thornGeo].forEach(g => g.dispose());
    roseMesh.geometry.computeBoundingBox();
    ROSE_BED.minX = roseMesh.geometry.boundingBox.min.x;   // its far right edge as seen from side 2 (used by the side-2 framing)
    ROSE_BED.minZ = roseMesh.geometry.boundingBox.min.z;   // its point nearest the side-2 camera
  }

  /* ---------- picnic on side 2 (behind the tree): gingham carpet, wicker basket of fruit, koala cookies ----------
     It sits past the koala's walking lane and hiding spot, so its strolls never cross it.
     Everything is laid out as seen from side 2: local +z faces the camera when the world is turned round. */
  {   // own scope: these names (rim, base, plate …) are used elsewhere in the file
    const picnic = new THREE.Group();
    picnic.position.set(PICNIC.x, -2.5, PICNIC.z); picnic.rotation.y = PICNIC.rot; picnic.scale.setScalar(PICNIC.size);   // built at design size, scaled as a whole
    world.add(picnic);
    const pMat = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough }, extra));
    const pAdd = (geo, mat, x, y, z, parent = picnic, shadow = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
      m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
    };
    // carpet: red gingham with a darker hem and cream tassels on the short sides
    const ginghamTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d'), n = 8, s = 256 / n;
      g.fillStyle = '#fbf5ec'; g.fillRect(0, 0, 256, 256);
      g.fillStyle = 'rgba(205,64,66,0.55)';                // overlapping stripes make the darker squares, like real gingham
      for (let i = 0; i < n; i += 2) { g.fillRect(i * s, 0, s, 256); g.fillRect(0, i * s, 256, s); }
      for (let i = 0; i < 2600; i++) {                     // woven texture
        g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${rand(0.04, 0.1)})` : `rgba(120,30,30,${rand(0.03, 0.07)})`;
        g.fillRect(rand(0, 256), rand(0, 256), rand(1, 3), 1);
      }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(PICNIC.w / 0.9, PICNIC.d / 0.9); t.anisotropy = 8; return t;
    })();
    const carpetGeo = new THREE.PlaneGeometry(PICNIC.w, PICNIC.d, 30, 22);
    carpetGeo.rotateX(-Math.PI / 2);
    {
      const p = carpetGeo.attributes.position;
      for (let i = 0; i < p.count; i++) {                  // soft wrinkles so it reads as cloth lying on grass
        const x = p.getX(i), z = p.getZ(i);
        p.setY(i, 0.018 + Math.sin(x * 4.1 + 0.6) * Math.sin(z * 3.3) * 0.007 + Math.sin(x * 9 + z * 7) * 0.003);
      }
      carpetGeo.computeVertexNormals();
    }
    const carpet = pAdd(carpetGeo, pMat(0xffffff, 0.95, { map: ginghamTex }), 0, 0, 0, picnic, false);
    const hemGeo = new THREE.PlaneGeometry(PICNIC.w + 0.1, PICNIC.d + 0.1); hemGeo.rotateX(-Math.PI / 2);
    pAdd(hemGeo, pMat(0xb8423f, 0.95), 0, 0.01, 0, picnic, false);
    {
      const tassel = new THREE.CylinderGeometry(0.012, 0.006, 0.12, 5); tassel.rotateX(Math.PI / 2); tassel.translate(0, 0, 0.06);
      const per = 16, tm = new THREE.InstancedMesh(tassel, pMat(0xf3e6cc, 1), per * 2), d = new THREE.Object3D();
      for (let i = 0; i < per * 2; i++) {
        const side = i < per ? 1 : -1, k = (i % per + 0.5) / per;
        d.position.set((k - 0.5) * (PICNIC.w - 0.1), 0.012, side * (PICNIC.d / 2 + 0.05));
        d.rotation.set(0, (side > 0 ? 0 : Math.PI) + rand(-0.25, 0.25), 0);
        d.updateMatrix(); tm.setMatrixAt(i, d.matrix);
      }
      tm.receiveShadow = true; picnic.add(tm);
    }
    // soft contact shadows, so things sit on the cloth even where the shadow map doesn't reach
    const blobTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
      gr.addColorStop(0, 'rgba(40,20,10,0.55)'); gr.addColorStop(1, 'rgba(40,20,10,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
    })();
    const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
    const contact = (x, z, w, d, rot = 0) => {
      const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, blobMat); m.position.set(x, 0.032, z); m.rotation.y = rot; picnic.add(m);
    };

    // fruit & snacks (shared shapes)
    const apple = (parent, x, y, z, s = 1, color = 0xd23f36) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.set(rand(-0.3, 0.3), rand(0, 6.28), rand(-0.3, 0.3)); parent.add(g);
      pAdd(new THREE.SphereGeometry(0.085, 18, 14).scale(1, 0.88, 1), pMat(color, 0.45), 0, 0.075, 0, g);
      pAdd(new THREE.CylinderGeometry(0.006, 0.008, 0.05, 5), pMat(0x6b4a2b), 0, 0.165, 0, g).rotation.z = 0.25;
      pAdd(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.25, 0.5), pMat(0x5d9b48, 0.6), 0.03, 0.17, 0, g).rotation.z = -0.4;
      return g;
    };
    const orange = (parent, x, y, z, s = 1) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
      pAdd(new THREE.IcosahedronGeometry(0.085, 3), pMat(0xf2952a, 0.65), 0, 0.083, 0, g);
      pAdd(new THREE.SphereGeometry(0.014, 6, 4), pMat(0x6f8f3a), 0, 0.165, 0, g);
      return g;
    };
    const grapes = (parent, x, y, z, s = 1) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.set(0, rand(0, 6.28), -1.2); parent.add(g);
      const gm = pMat(0x6d3f8e, 0.35), bg = new THREE.SphereGeometry(0.032, 10, 8);
      for (let row = 0; row < 4; row++) {
        const n = 4 - row, r = 0.022 * n;
        for (let i = 0; i < n; i++) { const a = i / n * 6.28 + row; pAdd(bg, gm, Math.cos(a) * r, -row * 0.045, Math.sin(a) * r, g); }
      }
      pAdd(new THREE.CylinderGeometry(0.005, 0.006, 0.06, 4), pMat(0x6b4a2b), 0, 0.045, 0, g);
      return g;
    };
    const banana = (parent, x, y, z, rot) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0, rot, 0); parent.add(g);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.16, 0.05, 0), new THREE.Vector3(0, 0.0, 0.1), new THREE.Vector3(0.16, 0.06, 0));
      pAdd(new THREE.TubeGeometry(curve, 16, 0.033, 8), pMat(0xf3d250, 0.55), 0, 0.035, 0, g);
      const tip = pMat(0x5a4320);
      pAdd(new THREE.SphereGeometry(0.014, 6, 4), tip, -0.16, 0.085, 0, g);
      pAdd(new THREE.CylinderGeometry(0.012, 0.015, 0.05, 5), pMat(0x9a8a3c), 0.18, 0.1, 0, g).rotation.z = -0.9;
      return g;
    };
    const strawberry = (parent, x, z) => {
      const g = new THREE.Group(); g.position.set(x, 0.05, z); g.rotation.set(0, rand(0, 6.28), Math.PI / 2 + rand(-0.3, 0.3)); parent.add(g);
      pAdd(new THREE.ConeGeometry(0.048, 0.1, 12).rotateX(Math.PI), pMat(0xe2343f, 0.4), 0, 0, 0, g);
      pAdd(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 6), pMat(0x4f8a3a), 0, 0.05, 0, g);
    };
    // koala cookies: round biscuits with two ears and a little face, our own house snack
    const biscuit = pMat(0xd9a15e, 0.9), choc = pMat(0x4a2c1c, 0.7), earIn = pMat(0xc98a50, 0.9);
    const cookieBody = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 22), cookieEar = new THREE.CylinderGeometry(0.034, 0.034, 0.028, 14);
    const cookieDot = new THREE.SphereGeometry(0.011, 8, 6).scale(1, 0.4, 1), cookieNose = new THREE.SphereGeometry(0.02, 10, 8).scale(1, 0.45, 1.25);
    const koalaCookie = (parent, x, y, z, tilt = 0) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(tilt, rand(-0.5, 0.5), 0); parent.add(g);
      pAdd(cookieBody, biscuit, 0, 0.015, 0, g);
      for (const s of [-1, 1]) {
        pAdd(cookieEar, biscuit, s * 0.07, 0.016, -0.05, g);
        pAdd(new THREE.CylinderGeometry(0.018, 0.018, 0.004, 10), earIn, s * 0.07, 0.031, -0.05, g, false);
        pAdd(cookieDot, choc, s * 0.03, 0.031, -0.012, g, false);           // eyes
      }
      pAdd(cookieNose, choc, 0, 0.032, 0.018, g, false);                     // big koala nose
      return g;
    };

    // wicker basket
    const wickerTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#a8743f'; g.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
        const x = col * 16 + (row % 2 ? 8 : 0), y = row * 16;
        const gr = g.createLinearGradient(0, y, 0, y + 14);
        gr.addColorStop(0, '#d8a868'); gr.addColorStop(0.5, '#c4904f'); gr.addColorStop(1, '#8e5f30');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x + 8, y + 8, 9, 6.5, 0, 0, Math.PI * 2); g.fill();
      }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2); return t;
    })();
    const wicker = pMat(0xffffff, 0.95, { map: wickerTex, side: THREE.DoubleSide });
    const wickerRim = pMat(0x9b6a38, 0.9);
    // layout: the koala sits on the left two-thirds of the carpet (its seat: KB SEAT), the food stays in a column on the right
    const basket = new THREE.Group(); basket.position.set(1.0, 0.02, -0.6); basket.rotation.y = -0.35; picnic.add(basket);
    const BW = 0.42, BD = 0.66, BH = 0.36;                                   // half-width, depth ratio, height
    pAdd(new THREE.CylinderGeometry(BW, BW * 0.85, BH, 32, 1, true).scale(1, 1, BD), wicker, 0, BH / 2, 0, basket);
    pAdd(new THREE.CircleGeometry(BW * 0.85, 32).rotateX(-Math.PI / 2).scale(1, 1, BD), wickerRim, 0, 0.005, 0, basket);
    const rim = pAdd(new THREE.TorusGeometry(BW, 0.03, 8, 40), wickerRim, 0, BH, 0, basket);
    rim.rotation.x = Math.PI / 2; rim.scale.set(1, BD, 1);
    const base = pAdd(new THREE.TorusGeometry(BW * 0.85, 0.022, 6, 36), wickerRim, 0, 0.02, 0, basket);
    base.rotation.x = Math.PI / 2; base.scale.set(1, BD, 1);
    pAdd(new THREE.TorusGeometry(BW * 0.92, 0.026, 8, 28, Math.PI), wickerRim, 0, BH, 0, basket);   // handle, arching over the long side
    // a gingham napkin tucked in, then the fruit piled on top of it
    const napkin = new THREE.PlaneGeometry(0.62, 0.42, 8, 6); napkin.rotateX(-Math.PI / 2);
    { const p = napkin.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 9) * 0.02 + Math.cos(p.getZ(i) * 11) * 0.015); napkin.computeVertexNormals(); }
    pAdd(napkin, pMat(0xffffff, 0.95, { map: ginghamTex, side: THREE.DoubleSide }), 0, BH - 0.06, 0, basket, false);
    apple(basket, -0.2, BH - 0.1, -0.02);
    apple(basket, 0.02, BH - 0.07, 0.08, 1, 0x9fc24a);
    orange(basket, -0.04, BH - 0.1, -0.12);
    orange(basket, 0.2, BH - 0.11, -0.02, 0.95);
    banana(basket, 0.08, BH - 0.02, 0.02, 0.4);
    grapes(basket, -0.26, BH + 0.05, 0.1, 1.05);
    koalaCookie(basket, 0.27, BH - 0.01, 0.1, -0.5);
    koalaCookie(basket, 0.2, BH - 0.0, 0.15, -0.7);
    contact(1.0, -0.6, 1.15, 0.85, -0.35);

    // plate of koala cookies in front
    const plate = new THREE.Group(); plate.position.set(0.97, 0.02, 0.43); picnic.add(plate);
    pAdd(new THREE.CylinderGeometry(0.3, 0.24, 0.03, 36), pMat(0xf8f4ea, 0.35), 0, 0.015, 0, plate);
    const plateRim = pAdd(new THREE.TorusGeometry(0.29, 0.012, 6, 40), pMat(0x8fb7d6, 0.4), 0, 0.03, 0, plate);
    plateRim.rotation.x = Math.PI / 2;
    [[-0.1, -0.08], [0.09, -0.1], [0, 0.06], [-0.14, 0.1], [0.14, 0.08]].forEach(([x, z]) => koalaCookie(plate, x, 0.031, z));
    koalaCookie(plate, 0.0, 0.06, -0.03, 0.12);                              // one stacked on top
    contact(0.97, 0.43, 0.8, 0.8);

    // loose fruit beside the plate, and a sprig of eucalyptus (the koala's favourite)
    apple(picnic, 1.37, 0.02, 0.13);
    orange(picnic, 1.33, 0.02, 0.83);
    [[0.67, 0.9], [0.75, 0.97], [0.61, 0.99]].forEach(([x, z]) => strawberry(picnic, x, z));
    contact(1.37, 0.13, 0.3, 0.3); contact(1.33, 0.83, 0.3, 0.3);
    {
      const sprig = new THREE.Group(); sprig.position.set(1.0, 0.03, -0.07); sprig.rotation.y = 0.08; picnic.add(sprig);   // between the basket and the plate
      const stem = pMat(0x8a6a4a), leafM = pMat(0x7aa58f, 0.7), leafG = new THREE.SphereGeometry(1, 10, 6).scale(0.045, 0.01, 0.1);
      for (let s = 0; s < 3; s++) {
        const off = (s - 1) * 0.06, ang = (s - 1) * 0.25;
        const st = pAdd(new THREE.CylinderGeometry(0.008, 0.01, 0.6, 5), stem, off, 0.012, 0, sprig);
        st.rotation.set(0, ang, Math.PI / 2);
        for (let k = 0; k < 6; k++) {
          const u = -0.25 + k * 0.1, lf = pAdd(leafG, leafM, off + u * Math.cos(ang), 0.02 + rand(0, 0.015), -u * Math.sin(ang) + (k % 2 ? 0.07 : -0.07), sprig, false);
          lf.rotation.y = ang + (k % 2 ? 0.7 : -0.7) + Math.PI / 2;
        }
      }
      pAdd(new THREE.TorusGeometry(0.035, 0.008, 5, 12), pMat(0xe3d0a6), 0.05, 0.02, 0, sprig).rotation.y = Math.PI / 2;   // twine
    }
  }

  /* ---------- glass jar of kraft envelopes (click it: see "envelope jar" below) ---------- */
  // kraft paper with speckles, a flap and twine with a bow
  function kraftTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 176;
    const g = c.getContext('2d');
    g.fillStyle = '#c19a6b'; g.fillRect(0, 0, 256, 176);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = Math.random() < 0.5 ? `rgba(90,58,28,${rand(0.05, 0.14)})` : `rgba(240,215,170,${rand(0.05, 0.12)})`;
      g.fillRect(rand(0, 256), rand(0, 176), rand(1, 2.4), rand(1, 2.4));
    }
    g.fillStyle = 'rgba(205,168,120,0.85)';                       // flap
    g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 92); g.lineTo(256, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(96,62,30,0.45)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(2, 2); g.lineTo(128, 92); g.lineTo(254, 2); g.stroke();
    g.strokeStyle = '#e3d0a6'; g.lineWidth = 6;                     // twine
    g.beginPath(); g.moveTo(170, 0); g.lineTo(170, 176); g.stroke();
    g.strokeStyle = 'rgba(150,120,80,0.6)'; g.lineWidth = 1.2;
    for (let y = 0; y < 176; y += 5) { g.beginPath(); g.moveTo(167, y); g.lineTo(173, y + 4); g.stroke(); }
    g.strokeStyle = '#e3d0a6'; g.lineWidth = 4;                     // bow
    g.beginPath(); g.ellipse(156, 96, 14, 8, -0.5, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(184, 96, 14, 8, 0.5, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(168, 100); g.lineTo(158, 130); g.moveTo(172, 100); g.lineTo(184, 128); g.stroke();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  const kraftEdge = new THREE.MeshStandardMaterial({ color: 0xb88e5e, roughness: 1 });
  const kraftFace = new THREE.MeshStandardMaterial({ map: kraftTexture(), roughness: 0.95, bumpMap: fuzz, bumpScale: 0.04 });
  const envGeo = new THREE.BoxGeometry(0.34, 0.235, 0.012);

  // glass: no lighting, just a fresnel rim, two soft vertical glints and a warm glow on hover
  const glassMat = new THREE.ShaderMaterial({
    uniforms: { uHover: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uHover; varying vec3 vN; varying vec3 vV;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float f = pow(1.0 - abs(dot(n, normalize(vV))), 2.0);
        float s1 = smoothstep(-0.8, -0.7, n.x) * (1.0 - smoothstep(-0.58, -0.48, n.x));
        float s2 = (smoothstep(0.48, 0.54, n.x) * (1.0 - smoothstep(0.58, 0.64, n.x))) * 0.55;
        float hi = s1 + s2;
        float a = (0.05 + f * 0.5 + hi * 0.42) * (gl_FrontFacing ? 1.0 : 0.5) + uHover * (0.05 + f * 0.4);
        vec3 col = mix(vec3(0.82, 0.93, 0.94), vec3(1.0), clamp(hi + f * 0.4, 0.0, 1.0));
        col = mix(col, vec3(1.0, 0.93, 0.7), uHover * 0.55);
        gl_FragColor = vec4(col, clamp(a, 0.0, 0.85));
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });

  const jar = new THREE.Group(); jar.position.copy(JAR_POS); jar.scale.setScalar(JAR_SCALE); world.add(jar);
  const jarBody = new THREE.Group(); jar.add(jarBody);              // the part that shakes
  const jarEnvs = [], jarHit = [];
  {
    const prof = [[0, 0.005], [0.3, 0.005], [0.35, 0.04], [0.37, 0.13], [0.37, 0.72], [0.34, 0.81], [0.27, 0.87], [0.255, 0.93], [0.27, 0.97]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), glassMat);
    glass.renderOrder = 5;
    jarBody.add(glass);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.022, 10, 40), glassMat);
    lip.rotation.x = Math.PI / 2; lip.position.y = 0.97; lip.renderOrder = 6;
    jarBody.add(lip);
    // cork lid + twine wrapped round the neck with a little bow
    const cork = new THREE.MeshStandardMaterial({ color: 0xc9a27a, roughness: 1, bumpMap: fuzz, bumpScale: 0.35 });
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.235, 0.15, 32), cork);
    lid.position.y = 1.02; lid.castShadow = true; jarBody.add(lid);
    const twine = new THREE.MeshStandardMaterial({ color: 0xdcc79c, roughness: 1, bumpMap: fuzz, bumpScale: 0.3 });
    for (const y of [0.895, 0.915]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.013, 8, 40), twine);
      ring.rotation.x = Math.PI / 2; ring.position.y = y; jarBody.add(ring);
    }
    for (const sx of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), twine);
      loop.position.set(sx * 0.05, 0.92, 0.27); loop.rotation.set(0, 0, sx * 0.5); loop.scale.set(1, 0.6, 1);
      jarBody.add(loop);
      const end = cylinderBetween(new THREE.Vector3(0, 0.9, 0.275), new THREE.Vector3(sx * 0.05, 0.8, 0.28), 0.01, 0.008, twine, jarBody);
      end.castShadow = false;
    }
    // 10 envelopes: a lower row leaning on the glass and an upper, messier layer, faces mostly toward the camera
    const spots = [
      [-0.12, 0.14, 0.06, 0.25, 0.2, 0.06], [0.11, 0.14, 0.08, 0.3, -0.25, -0.05], [0.0, 0.14, -0.13, 0.15, 0.05, 0.02],
      [-0.06, 0.15, 0.16, 0.45, 0.4, 0.1], [0.12, 0.17, -0.06, 0.2, -0.6, 0.08],
      [-0.08, 0.38, 0.0, 0.5, 0.3, 0.25], [0.1, 0.4, 0.05, 0.6, -0.35, -0.3], [0.0, 0.45, -0.1, 0.25, 0.1, 0.12],
      [-0.03, 0.58, 0.07, 0.9, 0.5, -0.2], [0.07, 0.62, -0.02, 0.7, -0.2, 0.4],
    ];
    spots.forEach(([x, y, z, rx, ry, rz], i) => {
      const m = new THREE.Mesh(envGeo, [kraftEdge, kraftEdge, kraftEdge, kraftEdge, kraftFace, kraftEdge]);
      m.position.set(x, y, z); m.rotation.set(-rx * 0.5, ry, rz);
      m.castShadow = true;
      m.userData.base = m.position.clone();
      jarBody.add(m); jarEnvs.push(m);
    });
    // a generous invisible hit volume makes the whole jar easy to click
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.2, 16), hitMat);
    hit.position.y = 0.58; hit.userData.jar = true;
    jar.add(hit); jarHit.push(hit);

    // little wooden sign on a stick, pushed into the cork: "check-your-luck jar"
    const signTex = (() => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176;
      const g = cv.getContext('2d');
      const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 4;
      const seed = Array.from({ length: 26 }, () => [rand(0.08, 0.22), rand(1, 3), rand(0, 176), rand(2, 7), rand(0.006, 0.016), rand(0, 6)]);
      const draw = () => {
      const grad = g.createLinearGradient(0, 0, 0, 176);
      grad.addColorStop(0, '#d9ad78'); grad.addColorStop(1, '#c08f58');
      g.fillStyle = grad; g.fillRect(0, 0, 512, 176);
      for (const [op, lw, y, a, f, ph] of seed) {                  // wood grain (same grain on redraw)
        g.strokeStyle = `rgba(120,75,35,${op})`; g.lineWidth = lw;
        g.beginPath();
        for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * f + ph) * a);
        g.stroke();
      }
      g.fillStyle = 'rgba(110,68,30,0.35)';                        // a knot
      g.beginPath(); g.ellipse(440, 132, 14, 7, 0.2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(90,55,25,0.55)'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 168);
      g.fillStyle = '#5a3818'; g.textAlign = 'center'; g.textBaseline = 'middle';   // burnt-in lettering
      g.font = '800 56px Fraunces, Georgia, serif';
      g.fillText('check-your-luck', 256, 70);
      g.font = 'italic 700 46px Fraunces, Georgia, serif';
      g.fillText('~ jar ~', 256, 130);
      for (const [x, y] of [[22, 22], [490, 22], [22, 154], [490, 154]]) {   // nail heads
        g.fillStyle = '#6d5a48'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, Math.PI * 2); g.fill();
      }
      tx.needsUpdate = true;
      };
      draw();
      if (document.fonts) document.fonts.load('800 64px Fraunces').then(draw, () => {});   // redraw once the web font is in
      return tx;
    })();
    const wood = new THREE.MeshStandardMaterial({ color: 0xb98652, roughness: 1, bumpMap: fuzz, bumpScale: 0.3 });
    const signFace = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.95 });
    const sign = new THREE.Group(); sign.position.set(0.04, 1.08, 0.02); jarBody.add(sign);   // pivot at the cork
    const stick = cylinderBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, 0), 0.024, 0.02, wood, sign);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.23, 0.035), [wood, wood, wood, wood, signFace, wood]);
    plank.position.set(0, 0.16, 0.025); plank.rotation.z = -0.03; plank.castShadow = true;
    sign.add(plank);
    sign.rotation.y = 0.12; sign.scale.setScalar(1.25);
    [stick, plank].forEach(m => { m.userData.jar = true; jarHit.push(m); });   // clicking the sign opens the jar too
    windNodes.push({ node: sign, o: { x: JAR_POS.x, delay: 0.2, lean: 0.03, amp: 0.02, freq: 0.9, phase: 1.3, bx: 0, bz: 0 } });
  }

  /* ---------- koala ---------- */
  const koala = new THREE.Group();
  koala.position.set(0, 0.05, 0);
  koala.rotation.z = 0.04;
  world.add(koala);

  const body = new THREE.Group();
  koala.add(body);
  blob(M.fur, 1.0, 1.15, 0.9, 0, -0.2, 0, body);
  blob(M.cream, 0.64, 0.86, 0.46, 0, -0.18, 0.5, body);

  // legs: each hangs from a hip pivot, so the same mesh can sit (rotation 0, feet forward)
  // or stand and walk (swung down under the body). The foot counter-rotates to stay flat.
  const PAW_H = 0.21;
  function makeLeg(hip, thigh, thighSize, thighRotZ, paw) {
    const leg = new THREE.Group(); leg.position.copy(hip); body.add(leg);
    blob(M.fur, ...thighSize, thigh.x - hip.x, thigh.y - hip.y, thigh.z - hip.z, leg).rotation.z = thighRotZ;
    const rel = new THREE.Vector3().subVectors(paw, hip);
    const foot = new THREE.Group(); foot.position.copy(rel); leg.add(foot);
    blob(M.paw, 0.3, PAW_H, 0.36, 0, 0, 0, foot);
    // standing angle: rotate about x until the paw is straight under the hip
    return { leg, foot, stand: Math.atan2(rel.z, -rel.y), drop: -hip.y + Math.hypot(rel.y, rel.z) + PAW_H };
  }
  const legL = makeLeg(new THREE.Vector3(-0.68, -0.8, 0.3), new THREE.Vector3(-0.72, -1.1, 0.5), [0.46, 0.55, 0.46], 0.25, new THREE.Vector3(-0.62, -1.62, 0.98));
  const legR = makeLeg(new THREE.Vector3(0.78, -0.72, 0.3), new THREE.Vector3(0.82, -0.95, 0.5), [0.48, 0.62, 0.46], -0.3, new THREE.Vector3(0.78, -1.58, 1.0));
  // arms (pivot at the shoulder so the left one can wave and both can swing while walking)
  const armL = new THREE.Group(); armL.position.set(-0.95, 0.5, 0.4); body.add(armL);
  const pawL = blob(M.paw, 0.24, 0.26, 0.24, -0.27, 0.42, 0.15, armL);   // raised: its resting / waving pose
  const armR = new THREE.Group(); armR.position.set(0.95, 0.5, 0.4); body.add(armR);
  blob(M.paw, 0.25, 0.27, 0.24, 0.35, -0.9, -0.25, armR);

  /* ---------- knitted sweater (cream with dark olive stripes, print from img/sweater-print.png embedded in assets.js) ---------- */
  const KNIT = { cream: '#fff1e9', dark: '#4c4b3b', pitch: 0.25, stripe: 0.075 };
  // Surface of revolution + knit texture. `profile` is [radius, y] from bottom to top;
  // `ribs` are [from, to] ranges and `stripes` are centres, all measured along the cloth.
  function knit(profile, { ribs, stripes, round, scaleZ = 1, parent }) {
    const pts = new THREE.SplineCurve(profile.map(p => new THREE.Vector2(p[0], p[1]))).getSpacedPoints(72);
    const geo = new THREE.LatheGeometry(pts, 72);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);

    const W = 2048, H = Math.min(1024, Math.round(W * len / round)), px = H / len;
    const cols = Math.round(round / 0.052), cw = W / cols, rows = Math.round(len / 0.04), rh = H / rows;
    const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const colour = sheet(), relief = sheet(), g = colour.getContext('2d'), b = relief.getContext('2d');
    const Yc = d => H - d * px;                              // cloth distance -> canvas y
    g.fillStyle = KNIT.cream; g.fillRect(0, 0, W, H);
    b.fillStyle = '#555'; b.fillRect(0, 0, W, H);
    g.fillStyle = KNIT.dark;
    for (const s of stripes) g.fillRect(0, Yc(s + KNIT.stripe / 2), W, KNIT.stripe * px);
    // stitches: little V shapes, raised in the relief map and softly outlined in the colour map
    b.lineCap = g.lineCap = 'round';
    b.strokeStyle = '#c8c8c8'; b.lineWidth = cw * 0.34;
    g.strokeStyle = 'rgba(70,55,35,.13)'; g.lineWidth = Math.max(1, cw * 0.12);
    b.beginPath(); g.beginPath();
    for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      for (const q of [b, g]) { q.moveTo(x + cw * 0.14, y - rh * 0.4); q.lineTo(x + cw * 0.5, y + rh * 0.4); q.lineTo(x + cw * 0.86, y - rh * 0.4); }
    }
    b.stroke(); g.stroke();
    // ribbing: vertical cords, always cream
    for (const [from, to] of ribs) {
      const y = Yc(to), h = (to - from) * px, n = Math.round(cols / 1.4), w = W / n;
      g.fillStyle = KNIT.cream; g.fillRect(0, y, W, h);
      for (let i = 0; i < n; i++) {
        const gr = b.createLinearGradient(i * w, 0, (i + 1) * w, 0);
        gr.addColorStop(0, '#222'); gr.addColorStop(0.5, '#eee'); gr.addColorStop(1, '#222');
        b.fillStyle = gr; b.fillRect(i * w, y, w + 1, h);
        g.fillStyle = 'rgba(70,55,35,.2)'; g.fillRect(i * w, y, w * 0.28, h);
      }
    }
    const tex = c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(colour), bumpMap: tex(relief), bumpScale: 0.012, roughness: 1, side: THREE.DoubleSide }));
    m.scale.z = scaleZ; m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // torso, hem to collar
  const TORSO = [[0.8, -1.12], [0.9, -1.08], [0.92, -0.94], [1.0, -0.86], [1.08, -0.6], [1.1, -0.25], [1.06, 0.08], [0.95, 0.38], [0.8, 0.56], [0.74, 0.62], [0.73, 0.74], [0.66, 0.78]];
  knit(TORSO, {
    parent: body, round: 6.6, scaleZ: 0.97,
    ribs: [[0, 0.27], [1.93, 2.4]],
    stripes: [0.42, 0.67, 0.92, 1.17, 1.42, 1.67],
  });
  // sleeves: closed at the shoulder (tucked into the torso), ribbed cuff at the paw
  function sleeve(arm, shoulder, wrist) {
    const dir = new THREE.Vector3().subVectors(shoulder, wrist), L = dir.length();
    const s = knit([[0.2, 0], [0.265, 0.02], [0.275, 0.13], [0.31, 0.19], [0.34, L * 0.6], [0.34, L], [0.24, L + 0.22], [0.01, L + 0.3]], {
      parent: arm, round: 2.05,
      ribs: [[0, 0.22]],
      stripes: [0.33, 0.33 + KNIT.pitch * 0.8, 0.33 + KNIT.pitch * 1.6, 0.33 + KNIT.pitch * 2.4],
    });
    s.position.copy(wrist);
    s.quaternion.setFromUnitVectors(UP, dir.normalize());
    return s;
  }
  const ARM_R = { shoulder: new THREE.Vector3(-0.17, -0.27, -0.12), wrist: new THREE.Vector3(0.29, -0.76, -0.23), paw: new THREE.Vector3(0.35, -0.9, -0.25) };
  sleeve(armR, ARM_R.shoulder, ARM_R.wrist);
  // The left arm is built raised (paw up by the face) for sitting and waving, the right one hangs.
  // Standing, the left arm reshapes into an exact mirror of the right one (shapeArmL), so both
  // hang at the same length and height. The sleeve has the right arm's length; when raised, its
  // extra length just sits deeper inside the torso (the visible part is unchanged).
  const sleeveL = sleeve(armL, ARM_R.shoulder.clone().multiply(new THREE.Vector3(-1, 1, 1)), ARM_R.wrist.clone().multiply(new THREE.Vector3(-1, 1, 1)));
  const shapeArmL = (() => {
    const mir = v => new THREE.Vector3(-v.x, v.y, v.z);
    const len = ARM_R.shoulder.distanceTo(ARM_R.wrist);
    const pose = (wrist, dirToShoulder, paw) => {               // sleeve frame (wrist, rotation) + paw offset in that frame
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dirToShoulder.clone().normalize());
      return { q, shoulder: wrist.clone().addScaledVector(dirToShoulder.clone().normalize(), len),
        pawLocal: paw.clone().sub(wrist).applyQuaternion(q.clone().invert()) };
    };
    const upWrist = new THREE.Vector3(-0.22, 0.3, 0.1);
    const UPA = pose(upWrist, new THREE.Vector3(0.08, -0.16, -0.1).sub(upWrist), pawL.position.clone());
    const DNA = pose(mir(ARM_R.wrist), mir(ARM_R.shoulder).sub(mir(ARM_R.wrist)), mir(ARM_R.paw));
    const upSize = pawL.scale.clone(), dnSize = new THREE.Vector3(0.25, 0.27, 0.24);   // the right paw's size
    const q = new THREE.Quaternion(), sh = new THREE.Vector3(), off = new THREE.Vector3();
    return m => {                                              // m: 0 raised ... 1 hanging like the right arm
      m = Math.min(1, Math.max(0, m));
      q.copy(UPA.q).slerp(DNA.q, m);
      sh.lerpVectors(UPA.shoulder, DNA.shoulder, m);
      sleeveL.quaternion.copy(q);
      sleeveL.position.copy(sh).addScaledVector(off.set(0, 1, 0).applyQuaternion(q), -len);   // wrist = shoulder - axis * length
      pawL.position.copy(sleeveL.position).add(off.lerpVectors(UPA.pawLocal, DNA.pawLocal, m).applyQuaternion(q));
      pawL.scale.lerpVectors(upSize, dnSize, m);
      sleeveL.scale.set(1, 1, 1);
    };
  })();
  shapeArmL(0);

  // the print: its own patch of cloth just above the knit, so the stripes always pass behind it
  if (window.SWEATER_PRINT) {
    const PR = { h: 1.26, w: 1.26 * 176 / 305, y: -0.2, lift: 0.014 };
    const prof = new THREE.SplineCurve(TORSO.map(p => new THREE.Vector2(p[0], p[1]))).getSpacedPoints(400);
    const radiusAt = y => { let k = 1; while (k < prof.length - 1 && prof[k].y < y) k++; const a = prof[k - 1], c = prof[k]; return a.x + (c.x - a.x) * (y - a.y) / (c.y - a.y); };
    const geo = new THREE.PlaneGeometry(PR.w, PR.h, 24, 48), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) + PR.y, r = radiusAt(y) + PR.lift;
      p.setXYZ(i, x, y, Math.sqrt(r * r - x * x) * 0.97);
    }
    geo.computeVertexNormals();
    new THREE.TextureLoader().load(window.SWEATER_PRINT, tex => {
      tex.anisotropy = 8;
      const print = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, transparent: true, depthWrite: false }));
      print.receiveShadow = true;
      body.add(print);
    });
  }

  // head
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0.12);
  koala.add(head);
  const HA = 1.25, HB = 1.0, HC = 1.05;
  blob(M.fur, HA, HB, HC, 0, 0, 0, head);

  // place a decal-like feature on head ellipsoid surface
  function onHead(mesh, x, y, off = 0.02) {
    const z = HC * Math.sqrt(Math.max(0, 1 - (x / HA) ** 2 - (y / HB) ** 2));
    const n = new THREE.Vector3(x / HA ** 2, y / HB ** 2, z / HC ** 2).normalize();
    mesh.position.set(x, y, z).addScaledVector(n, off);
    mesh.quaternion.setFromUnitVectors(Z, n);
    head.add(mesh);
    return mesh;
  }
  function arc(radius, tube, rotZ) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 28, Math.PI), M.line);
    m.userData.rotZ = rotZ;
    return m;
  }
  // muzzle
  onHead(blob(M.cream, 0.62, 0.42, 0.16, 0, 0, 0), 0, -0.36, -0.05);
  // nose
  const nose = onHead(blob(M.nose, 0.21, 0.27, 0.15, 0, 0, 0), 0, 0.03, 0.06);
  nose.userData.nose = true;
  // happy closed eyes (arcs  ∩ ∩)
  for (const sx of [-1, 1]) {
    const e = arc(0.14, 0.026, 0);
    onHead(e, sx * 0.55, 0.2, 0.03);
    e.rotateZ(sx * -0.12);
    // blush
    onHead(blob(M.blush, 0.24, 0.15, 0.03, 0, 0, 0), sx * 0.84, -0.14, 0.0);
  }
  // smile (∪)
  const smile = arc(0.22, 0.024, 0);
  smile.geometry.rotateZ(Math.PI);
  onHead(smile, 0, -0.24, 0.045);

  // ears
  const ears = [];
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(sx * 1.12, 0.82, -0.02);
    ear.rotation.z = sx * -0.25;
    blob(M.furLight, 0.6, 0.6, 0.27, 0, 0, 0, ear);
    blob(M.cream, 0.37, 0.39, 0.12, sx * 0.02, 0, 0.2, ear);
    // fluffy rim
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      blob(M.furLight, 0.11, 0.11, 0.1, Math.cos(a) * 0.6, Math.sin(a) * 0.6, rand(-0.04, 0.04), ear, sphereLo);
    }
    head.add(ear);
    ears.push({ ear, sx, baseZ: ear.rotation.z });
  }

  /* ---------- New Year party hat: glitter cone, gold band, feather boa, plume + brooch, chin strap ---------- */
  // The script on the front comes from notes.js -> partyHat.text ("\n" picks the line break).
  const NY_HAT = Object.assign({ text: 'Happy New Year' }, N.partyHat || {});
  const hat = new THREE.Group();
  hat.position.set(0.02, 0.85, 0.04);
  hat.rotation.set(0.07, 0, -0.15);        // perched a touch towards the koala's left (screen right); the plume curls further out
  head.add(hat);
  const hatPlume = new THREE.Group();       // the feathers swing on their own: wind + hops, see updateHat()
  const HAT_PLUME_Z = -0.5;               // the whole plume leans out to the side
  let hatGlowMat = null;
  {
    const H = 1.32, BR = 0.48, TR = 0.028;
    const V3 = THREE.Vector3;
    // many small copies of one geometry -> one mesh (one draw call)
    const merge = parts => {
      const pos = [], nor = [], uvs = [], idx = [], v = new V3(), nm = new THREE.Matrix3();
      for (const [geo, m] of parts) {
        const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, base = pos.length / 3;
        nm.getNormalMatrix(m);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
          uvs.push(uv.getX(i), uv.getY(i));
        }
        for (let i = 0; i < geo.index.count; i++) idx.push(geo.index.getX(i) + base);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      return g;
    };
    const mtx = (x, y, z, sx, sy, sz, q) => new THREE.Matrix4().compose(new V3(x, y, z), q || new THREE.Quaternion(), new V3(sx, sy, sz));

    // --- cone: midnight-navy glitter, gold + silver sparkles, star specks and the golden script ---
    // canvas top = the tip; u 0.5 = the front (thetaStart = PI)
    const CW = 2048, CH = 1024;
    const coneC = document.createElement('canvas'); coneC.width = CW; coneC.height = CH;
    const glowC = document.createElement('canvas'); glowC.width = CW / 2; glowC.height = CH / 2;
    const sparks = [];
    for (let i = 0; i < 1300; i++) sparks.push([Math.random() * CW, Math.random() * CH, rand(0.7, 2.2), Math.random() < 0.55, Math.random()]);
    const specks = [];
    for (let i = 0; i < 70; i++) specks.push([Math.random() * CW, Math.random() * (CH - 120), rand(5, 11), Math.random() < 0.6]);
    const grain = [];
    for (let i = 0; i < 9000; i++) grain.push([Math.random() * CW, Math.random() * CH, Math.random()]);
    const starPath = (g, x, y, r) => {               // 4-point twinkle
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 - Math.PI / 2, rr = k % 2 ? r * 0.22 : r;
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      g.closePath();
    };
    const lines = String(NY_HAT.text || '').includes('\n')
      ? String(NY_HAT.text).split('\n').slice(0, 2)
      : (() => { const w = String(NY_HAT.text || '').trim().split(/\s+/); return w.length > 1 ? [w[0], w.slice(1).join(' ')] : [w[0] || '']; })();
    const drawHat = () => {
      const g = coneC.getContext('2d'), e = glowC.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, CH);
      bg.addColorStop(0, '#060a1f'); bg.addColorStop(0.55, '#0c1538'); bg.addColorStop(1, '#0a1230');
      g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
      for (const [x, y, k] of grain) {                // the glitter "body": tiny flakes of lighter navy
        g.fillStyle = k < 0.5 ? 'rgba(70,96,170,.55)' : k < 0.85 ? 'rgba(28,40,90,.9)' : 'rgba(150,170,230,.45)';
        g.fillRect(x, y, 2, 2);
      }
      e.fillStyle = '#000'; e.fillRect(0, 0, CW / 2, CH / 2);
      for (const [x, y, r, gold, k] of sparks) {
        const c = gold ? (k < 0.5 ? '#ffd877' : '#f2b94a') : (k < 0.5 ? '#f4f7ff' : '#c9d3ea');
        g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        e.fillStyle = c; e.globalAlpha = 0.35 + k * 0.65; e.beginPath(); e.arc(x / 2, y / 2, Math.max(0.6, r / 2), 0, 7); e.fill();
      }
      e.globalAlpha = 1;
      for (const [x, y, r, gold] of specks) {
        const c = gold ? '#ffe29a' : '#ffffff';
        g.save(); g.shadowColor = c; g.shadowBlur = r; g.fillStyle = c; starPath(g, x, y, r); g.fill(); g.restore();
        e.fillStyle = c; starPath(e, x / 2, y / 2, r / 2); e.fill();
      }
      // golden script. The cone is narrower near the top, so each line is stretched sideways by
      // (canvas px per unit across) / (canvas px per unit up) at its own height to keep the letters round.
      const font = s => `${s}px "Great Vibes", "Segoe Script", "Brush Script MT", cursive`;
      const rows = lines.length > 1 ? [[lines[0], 548], [lines[1], 708]] : [[lines[0], 640]];
      for (const [txt, y] of rows) {
        if (!txt) continue;
        const v = 1 - y / CH, r = BR * (1 - v) + TR * v, circ = 2 * Math.PI * r;
        const sx = (CW / circ) / (CH / H);
        const maxW = (CW * 0.3) / sx;                 // stays within about +-55 deg of the front
        let size = 150;
        g.font = font(size);
        while (g.measureText(txt).width > maxW && size > 40) { size -= 6; g.font = font(size); }
        const tw = g.measureText(txt).width;
        const paint = (ctx, s, glow) => {
          ctx.save(); ctx.translate(CW / 2 * s, y * s); ctx.scale(sx, 1);
          ctx.font = font(size * s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const gr = ctx.createLinearGradient(0, -size * 0.5 * s, 0, size * 0.5 * s);
          gr.addColorStop(0, '#fff4c4'); gr.addColorStop(0.45, '#f1c55a'); gr.addColorStop(1, '#b07a1e');
          if (!glow) { ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(25,14,2,.75)'; ctx.strokeText(txt, 0, 0); ctx.shadowColor = 'rgba(255,205,90,.65)'; ctx.shadowBlur = 14; }
          ctx.fillStyle = gr; ctx.fillText(txt, 0, 0);
          // swirls on both sides of the line
          ctx.strokeStyle = gr; ctx.lineWidth = (glow ? 3 : 5) * s; ctx.lineCap = 'round';
          for (const d of [-1, 1]) {
            const x0 = d * (tw / 2 + 14) * s;
            ctx.beginPath(); ctx.moveTo(x0, 8 * s);
            ctx.bezierCurveTo(x0 + d * 40 * s, 30 * s, x0 + d * 70 * s, -10 * s, x0 + d * 48 * s, -26 * s);
            ctx.bezierCurveTo(x0 + d * 30 * s, -38 * s, x0 + d * 18 * s, -14 * s, x0 + d * 34 * s, -8 * s);
            ctx.stroke();
          }
          ctx.restore();
        };
        paint(g, 1, false);
        paint(e, 0.5, true);
      }
      coneTex.needsUpdate = true; glowTex.needsUpdate = true;
    };
    const coneTex = new THREE.CanvasTexture(coneC); coneTex.anisotropy = 8;
    const glowTex = new THREE.CanvasTexture(glowC); glowTex.anisotropy = 4;
    drawHat();
    // the script font arrives late (its stylesheet loads async): keep asking for a while, redraw once it's in
    const waitFont = n => document.fonts.load('80px "Great Vibes"').then(f => { if (f.length) drawHat(); else if (n < 30) setTimeout(() => waitFont(n + 1), 500); }, () => {});
    if (document.fonts && document.fonts.load) waitFont(0);
    const coneMat = new THREE.MeshStandardMaterial({
      map: coneTex, emissive: 0xffffff, emissiveMap: glowTex, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.2,
    });
    hatGlowMat = coneMat;
    const coneGeo = new THREE.CylinderGeometry(TR, BR, H, 40, 4, true, Math.PI, Math.PI * 2);
    coneGeo.translate(0, H / 2, 0);
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.castShadow = true;
    hat.add(cone);

    // --- shimmering gold glitter band at the bottom edge ---
    const bandC = document.createElement('canvas'); bandC.width = 512; bandC.height = 64;
    {
      const g = bandC.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, '#f8dc8a'); gr.addColorStop(0.5, '#d6a23e'); gr.addColorStop(1, '#a87522');
      g.fillStyle = gr; g.fillRect(0, 0, 512, 64);
      for (let i = 0; i < 1400; i++) {
        const k = Math.random();
        g.fillStyle = k < 0.3 ? '#fff6d2' : k < 0.6 ? '#ffe08a' : k < 0.85 ? '#b8862c' : '#8a5e18';
        g.fillRect(Math.random() * 512, Math.random() * 64, rand(1, 2.6), rand(1, 2.6));
      }
    }
    const bandTex = new THREE.CanvasTexture(bandC); bandTex.wrapS = THREE.RepeatWrapping; bandTex.repeat.set(3, 1);
    const bandMat = new THREE.MeshStandardMaterial({ map: bandTex, emissive: 0xffffff, emissiveMap: bandTex, emissiveIntensity: 0.28, roughness: 0.32, metalness: 0.45 });
    const BAND_LO = 0.1, BAND_HI = 0.24, rAt = h => BR + (TR - BR) * (h / H);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rAt(BAND_HI) + 0.02, rAt(BAND_LO) + 0.022, BAND_HI - BAND_LO, 40, 1, true), bandMat);
    band.position.y = (BAND_LO + BAND_HI) / 2;
    hat.add(band);
    for (const [h, rr] of [[BAND_LO, 0.022], [BAND_HI, 0.02]]) {        // rolled gold edges
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rAt(h) + rr, 0.016, 6, 40), bandMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = h;
      hat.add(ring);
    }

    // --- thick fluffy cream boa around the brim: round puffs + feathery tufts, merged ---
    const boaMat = new THREE.MeshStandardMaterial({ color: 0xf8f0dc, roughness: 1, bumpMap: fuzz, bumpScale: 0.3 });
    const boaParts = [], q = new THREE.Quaternion(), eu = new THREE.Euler();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + rand(-0.05, 0.05), s = rand(0.13, 0.17), r = BR + 0.06;
      boaParts.push([sphereLo, mtx(Math.cos(a) * r, 0.05 + rand(-0.025, 0.025), Math.sin(a) * r, s, s * 0.85, s)]);
    }
    for (let i = 0; i < 16; i++) {                 // inner row fills the gap against the cone
      const a = (i / 16) * Math.PI * 2 + 0.2, s = rand(0.1, 0.12), r = BR - 0.02;
      boaParts.push([sphereLo, mtx(Math.cos(a) * r, 0.1, Math.sin(a) * r, s, s * 0.8, s)]);
    }
    for (let i = 0; i < 30; i++) {                 // tufts: long soft wisps that point out and droop a little
      const a = (i / 30) * Math.PI * 2 + rand(-0.1, 0.1), r = BR + 0.12;
      eu.set(rand(-0.35, 0.15), -a + Math.PI / 2, rand(-0.3, 0.3), 'YXZ'); q.setFromEuler(eu);
      boaParts.push([sphereLo, mtx(Math.cos(a) * r, 0.03 + rand(-0.04, 0.04), Math.sin(a) * r, 0.065, 0.06, rand(0.15, 0.2), q)]);
    }
    const boa = new THREE.Mesh(merge(boaParts), boaMat);
    boa.castShadow = true;
    hat.add(boa);

    // --- plume at the tip: fanning cream / champagne / blush feathers curling to the side ---
    const featherC = document.createElement('canvas'); featherC.width = 128; featherC.height = 512;
    {
      const g = featherC.getContext('2d');
      g.lineCap = 'round';
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.beginPath(); g.moveTo(64, 500);
      for (let y = 500; y >= 10; y -= 10) { const t = 1 - (y - 10) / 490; g.lineTo(64 - Math.sin(Math.PI * Math.pow(t, 0.75)) * 40, y); }
      for (let y = 10; y <= 500; y += 10) { const t = 1 - (y - 10) / 490; g.lineTo(64 + Math.sin(Math.PI * Math.pow(t, 0.75)) * 40, y); }
      g.fill();
      for (let y = 470; y > 14; y -= 3) {              // barbs out of the spine, slanting towards the tip
        const t = 1 - (y - 14) / 456;                   // 0 base -> 1 tip
        const w = Math.sin(Math.PI * Math.pow(t, 0.75)) * 58 * (0.8 + Math.random() * 0.3) + 4;
        for (const d of [-1, 1]) {
          g.strokeStyle = `rgba(255,255,255,${0.55 + Math.random() * 0.45})`;
          g.lineWidth = rand(2, 3.4);
          g.beginPath(); g.moveTo(64, y);
          g.quadraticCurveTo(64 + d * w * 0.5, y - 10, 64 + d * w, y - 22 - Math.random() * 10);
          g.stroke();
        }
      }
      for (let i = 0; i < 60; i++) {                   // downy fluff at the base
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
        const y = rand(430, 505), d = rand(-1, 1);
        g.beginPath(); g.moveTo(64, y); g.lineTo(64 + d * rand(15, 40), y - rand(5, 30)); g.stroke();
      }
      g.strokeStyle = 'rgba(232,220,196,1)'; g.lineWidth = 4;     // the quill
      g.beginPath(); g.moveTo(64, 508); g.quadraticCurveTo(62, 260, 64, 12); g.stroke();
    }
    const featherTex = new THREE.CanvasTexture(featherC);
    const featherMat = c => new THREE.MeshStandardMaterial({ color: c, map: featherTex, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.9, emissive: c, emissiveIntensity: 0.1 });
    const FM = { cream: featherMat(0xfff1d6), champ: featherMat(0xeac27c), blush: featherMat(0xf29aa6) };
    const featherGeo = (L, W, curl) => sheet(8, 2, (s, w, o) => o.set(w * W * 0.5 + curl * s * s * L, s * L * 0.92, w * w * 0.035 - s * s * 0.04));
    hatPlume.position.set(0, H - 0.02, 0);
    hatPlume.rotation.z = HAT_PLUME_Z;
    hat.add(hatPlume);
    // [lean (rad, + = to the koala's right / screen left), forward tilt, length, width, curl, colour]
    const FEATHERS = [
      [0.3, -0.35, 0.46, 0.26, 0.4, 'champ'], [0.0, -0.3, 0.6, 0.3, 0.5, 'cream'], [-0.38, -0.38, 0.64, 0.3, 0.6, 'blush'],
      [-0.78, -0.25, 0.6, 0.28, 0.55, 'champ'], [-1.12, -0.3, 0.5, 0.26, 0.45, 'cream'],
      [0.15, 0.22, 0.5, 0.27, 0.45, 'blush'], [-0.2, 0.28, 0.62, 0.3, 0.55, 'champ'], [-0.58, 0.3, 0.58, 0.29, 0.58, 'cream'],
      [-0.95, 0.18, 0.48, 0.26, 0.5, 'blush'],
    ];
    for (const [lean, tilt, L, W, curl, c] of FEATHERS) {
      const f = new THREE.Mesh(featherGeo(L, W, curl), FM[c]);
      f.rotation.set(tilt, rand(-0.25, 0.25), lean, 'XZY');
      f.position.y = -0.04;
      hatPlume.add(f);
    }

    // --- sparkling gold star brooch with a pearl gem, pinned at the base of the plume ---
    const star = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.05 : 0.115;
      k ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 1, curveSegments: 1 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf3c04a, roughness: 0.25, metalness: 0.75, emissive: 0x7a5410, emissiveIntensity: 0.55 });
    const brooch = new THREE.Group();
    brooch.position.set(0, H - 0.06, TR + 0.055);
    brooch.rotation.set(-0.12, 0, 0.18);
    hat.add(brooch);
    brooch.add(new THREE.Mesh(starGeo, goldMat));
    for (let k = 0; k < 5; k++) {                   // tiny gold beads between the points: a star-flower
      const a = Math.PI / 2 + (k + 0.5) * Math.PI * 2 / 5;
      blob(goldMat, 0.022, 0.022, 0.022, Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.035, brooch, sphereLo);
    }
    const pearl = blob(new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.18, metalness: 0.05, emissive: 0x3a3630, emissiveIntensity: 0.6 }),
      0.04, 0.04, 0.03, 0, 0, 0.055, brooch, sphereMid);
    pearl.castShadow = false;

    // --- chin strap: thin cream ribbon from inside the brim, behind the ears and blush, under the chin ---
    hat.updateMatrix();
    const shell = (v, off) => {                     // project onto the head ellipsoid, then lift off the fur
      v.multiplyScalar(1 / Math.sqrt((v.x / HA) ** 2 + (v.y / HB) ** 2 + (v.z / HC) ** 2));
      const n = new V3(v.x / HA ** 2, v.y / HB ** 2, v.z / HC ** 2).normalize();
      v.addScaledVector(n, off);
      return n;
    };
    const route = [];
    for (const sx of [-1, 1]) {
      const side = [
        new V3(sx * (BR - 0.08), 0.03, -0.1).applyMatrix4(hat.matrix),   // inside the brim, under the boa
        new V3(sx * 0.78, 0.66, -0.46),             // behind the ear
        new V3(sx * 1.14, 0.1, -0.3),
        new V3(sx * 1.0, -0.4, 0.44),              // down the side of the cheek, just outside the blush
        new V3(sx * 0.58, -0.76, 0.5),             // under the muzzle, clear of it
      ];
      if (sx < 0) route.push(...side); else route.push(...side.reverse());
      if (sx < 0) route.push(new V3(0, -0.88, 0.47));  // snug under the chin
    }
    const curve = new THREE.CatmullRomCurve3(route.map(p => { shell(p, 0.03); return p; }), false, 'centripetal');
    const SEG = 110, RW = 0.045, sp = [], sn = [], si = [];
    const pts = curve.getSpacedPoints(SEG), nrm = pts.map(p => shell(p, 0.032));
    for (let i = 0; i <= SEG; i++) {
      const tng = pts[Math.min(SEG, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const sd = new V3().crossVectors(tng, nrm[i]).normalize();
      const n = nrm[i];
      for (const k of [-1, 1]) { sp.push(pts[i].x + sd.x * RW * k, pts[i].y + sd.y * RW * k, pts[i].z + sd.z * RW * k); sn.push(n.x, n.y, n.z); }
      if (i < SEG) { const a = i * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const strapGeo = new THREE.BufferGeometry();
    strapGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    strapGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
    strapGeo.setIndex(si);
    const strap = new THREE.Mesh(strapGeo, new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.55, side: THREE.DoubleSide }));
    head.add(strap);
  }
  // secondary motion for the plume: a damped spring pushed by the breeze and by how the head moves
  // (it dips as the koala launches, flicks up on the way down, trails behind when it walks)
  const hatSpring = { z: 0, vz: 0, x: 0, vx: 0, prev: null };
  const hatPos = new THREE.Vector3(), hatVel = new THREE.Vector3(), hatQ = new THREE.Quaternion();
  function updateHat(dt, t) {
    if (hatGlowMat) hatGlowMat.emissiveIntensity = 0.5 + Math.sin(t * 2.3) * 0.07 + Math.sin(t * 5.1) * 0.03;
    if (reduceMotion || !(dt > 0)) return;
    hat.getWorldPosition(hatPos);
    if (hatSpring.prev) hatVel.copy(hatPos).sub(hatSpring.prev).divideScalar(dt).clampLength(0, 10);
    else { hatSpring.prev = new THREE.Vector3(); hatVel.set(0, 0, 0); }
    hatSpring.prev.copy(hatPos);
    hat.getWorldQuaternion(hatQ);
    hatVel.applyQuaternion(hatQ.invert());          // into the hat's own frame
    const s = windAt(hatPos.x, t - 0.1);
    const fl = Math.sin(t * 2.2) * 0.6 + Math.sin(t * 3.7 + 1.3) * 0.4;
    const clamp = THREE.MathUtils.clamp;
    const tz = clamp(-hatVel.y * 0.07 + hatVel.x * 0.05, -0.5, 0.5) - wind.dir.x * s * 0.14 - fl * 0.05 * (0.35 + s);
    const tx = clamp(-hatVel.z * 0.05, -0.35, 0.35) + Math.sin(t * 1.7 + 0.6) * 0.03 * (0.35 + s);
    const K = 70, C = 7;
    for (let k = 0, h = Math.min(dt, 0.05) / 2; k < 2; k++) {
      hatSpring.vz += (K * (tz - hatSpring.z) - C * hatSpring.vz) * h; hatSpring.z += hatSpring.vz * h;
      hatSpring.vx += (K * (tx - hatSpring.x) - C * hatSpring.vx) * h; hatSpring.x += hatSpring.vx * h;
    }
    hatPlume.rotation.z = HAT_PLUME_Z + hatSpring.z;
    hatPlume.rotation.x = hatSpring.x;
  }

  /* ---------- New Year's rocket held in the koala's left paw (the paw on the right of the screen, `armR`) ----------
     A chunky cardboard rocket: diagonal crimson / navy / gold wrap with little stars, an overhanging red nose cone,
     a wooden stick and a lit fuse that fizzes golden sparks. The koala holds it by the stick just under the body;
     it leans out ~18° so the nose sits beside the ear, clear of the face, hat and sweater. It lives in the arm's
     group, so it follows every arm move; while the koala carries the heart box it tucks the rocket away (scale).
     notes.js `heldRocket.enabled: false` takes it out. */
  const ROCKET = Object.assign({ enabled: true }, N.heldRocket || {});
  const RK = {
    GRIP: new THREE.Vector3(0.55, -0.86, -0.12),  // in armR: the stick runs through the outer side of the right paw (0.35, -0.9, -0.25),
                                                  // so it passes outside the thigh below (measured: nearer the middle it goes into the leg)
    TILT_OUT: -0.32, TILT_FWD: 0.2,                // rad: top leans out (+x) ~18°, and a little toward the camera
    R: 0.2, BODY_Y0: 0.2, BODY_Y1: 2.0,           // body radius and span along the rocket (0 = the grip)
    CONE_R: 0.265, CONE_H: 0.58,
    STICK_DOWN: 1.15, STICK_UP: 0.75, STICK_R: 0.036,
    STAND_ARM_OUT: 0.45,  // rad: standing / walking, the arm holds the rocket out to the side (else the stick goes into the legs)
  };
  RK.AXIS_X = RK.R + RK.STICK_R * 0.55;           // the body's axis sits beside the stick (the stick runs up its side)
  const rocket = new THREE.Group();
  const rocketSparkAt = new THREE.Vector3();      // fuse tip, rocket space
  let rocketLight = null;
  if (ROCKET.enabled) {
    rocket.position.copy(RK.GRIP);
    rocket.rotation.set(RK.TILT_FWD, 0, RK.TILT_OUT);
    armR.add(rocket);
    // the wrap: diagonal bands (they meet up seamlessly round the tube), stars on the red and navy ones
    const wrapTex = (() => {
      const W = 1024, Hh = Math.round(W * (RK.BODY_Y1 - RK.BODY_Y0) / (2 * Math.PI * RK.R)), c = document.createElement('canvas');   // true aspect: round stars, 45° bands
      c.width = W; c.height = Hh;
      const g = c.getContext('2d');
      const BANDS = [['#9e1428', '#c22a3c'], ['#d9a93c', '#ffe9a0'], ['#141c46', '#22306a'], ['#d9a93c', '#ffe9a0']];
      const WIDE = [150, 46, 150, 46], P = WIDE.reduce((a, b) => a + b, 0);   // one repeat, in px along the diagonal
      // 45° stripes: x + y = const; W is a whole number of repeats, so the seam matches
      const reps = Math.round((W) / P), scale = W / (reps * P);
      const stars = [];
      for (let o = -Hh; o < W + Hh; o += P * scale) {
        let s = o;
        WIDE.forEach((w0, bi) => {
          const w = w0 * scale, [c0, c1] = BANDS[bi];
          const gr = g.createLinearGradient(s, 0, s + w, 0);
          gr.addColorStop(0, c0); gr.addColorStop(0.5, c1); gr.addColorStop(1, c0);
          g.fillStyle = gr;
          g.beginPath(); g.moveTo(s, 0); g.lineTo(s + w, 0); g.lineTo(s + w - Hh, Hh); g.lineTo(s - Hh, Hh); g.closePath(); g.fill();
          if (bi === 0 || bi === 2) stars.push([s, w, bi]);
          s += w;
        });
      }
      // stars and sparkles along the red / navy bands
      const star = (x, y, r, col) => {
        g.fillStyle = col; g.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? r * 0.42 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        g.closePath(); g.fill();
      };
      const twinkle = (x, y, r, col) => {
        g.fillStyle = col; g.beginPath();
        g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
        g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
      };
      let seed = 7;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      for (const [s, w] of stars) {
        for (let k = 0; k < 9; k++) {
          const along = (k + 0.2 + rnd() * 0.6) / 9 * Hh, across = s + w * (0.2 + rnd() * 0.6);
          const x = across - along, y = along;
          for (const dx of [-W, 0, W]) {
            const xx = x + dx;
            if (xx < -30 || xx > W + 30) continue;
            if (rnd() < 0.55) star(xx, y, 9 + rnd() * 7, rnd() < 0.6 ? '#ffd76a' : '#e8edf6');
            else twinkle(xx, y, 8 + rnd() * 6, rnd() < 0.5 ? '#fff2c0' : '#dfe6f2');
          }
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
      return t;
    })();
    const coneTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#d8344a'); gr.addColorStop(1, '#8e1022');
      g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#ffd36a';
      let seed = 3;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) {
        const x = (i + (row % 2) * 0.5 + rnd() * 0.2) / (6 - row) * 512, y = 200 - row * 62, r = 13 - row * 2.5;
        g.beginPath();
        for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k & 1 ? r * 0.42 : r; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        g.closePath(); g.fill();
      }
      const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
      return t;
    })();
    const wrapMat = new THREE.MeshStandardMaterial({ map: wrapTex, roughness: 0.32, metalness: 0.35, emissive: 0x2a1a08, emissiveIntensity: 0.25 });
    const cardMat = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.95 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2b24a, roughness: 0.28, metalness: 0.85, emissive: 0x4a3208, emissiveIntensity: 0.35 });
    const coneMat = new THREE.MeshStandardMaterial({ map: coneTex, roughness: 0.26, metalness: 0.55, emissive: 0x3a0610, emissiveIntensity: 0.3 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xe2c08c, roughness: 0.75 });   // light, so it shows against the bark
    const fuseMat = new THREE.MeshStandardMaterial({ color: 0x4a3b30, roughness: 1 });
    const L = RK.BODY_Y1 - RK.BODY_Y0, ax = RK.AXIS_X;
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; rocket.add(m); return m; };
    add(new THREE.CylinderGeometry(RK.R, RK.R, L, 40, 1, false), [wrapMat, cardMat, cardMat], ax, RK.BODY_Y0 + L / 2, 0);
    for (const y of [RK.BODY_Y0 + 0.03, RK.BODY_Y1 - 0.03]) add(new THREE.TorusGeometry(RK.R + 0.004, 0.018, 8, 40), goldMat, ax, y, 0).rotation.x = Math.PI / 2;
    // nose: a wider cone with a gold rim, overhanging the tube
    add(new THREE.CylinderGeometry(RK.CONE_R, RK.CONE_R, 0.05, 40), goldMat, ax, RK.BODY_Y1 + 0.025, 0);
    add(new THREE.ConeGeometry(RK.CONE_R, RK.CONE_H, 40, 1, false), coneMat, ax, RK.BODY_Y1 + 0.05 + RK.CONE_H / 2, 0);
    add(new THREE.SphereGeometry(0.035, 12, 8), goldMat, ax, RK.BODY_Y1 + 0.05 + RK.CONE_H, 0);
    // stick: tapered dowel up the body's side, tied on with two twine wraps
    const SL = RK.STICK_DOWN + RK.STICK_UP;
    add(new THREE.CylinderGeometry(RK.STICK_R * 0.92, RK.STICK_R * 0.72, SL, 12), woodMat, 0, (RK.STICK_UP - RK.STICK_DOWN) / 2, 0);
    for (const y of [RK.BODY_Y0 + 0.12, RK.STICK_UP - 0.1]) add(new THREE.CylinderGeometry(RK.STICK_R + 0.012, RK.STICK_R + 0.012, 0.05, 12), fuseMat, 0, y, 0);
    // fuse: from the middle of the bottom, curling down and out beside the stick
    const fusePts = [[ax, RK.BODY_Y0 + 0.01, 0], [ax + 0.01, RK.BODY_Y0 - 0.07, 0.02], [ax + 0.06, RK.BODY_Y0 - 0.15, 0.06], [ax + 0.13, RK.BODY_Y0 - 0.2, 0.1], [ax + 0.19, RK.BODY_Y0 - 0.21, 0.13]]
      .map(p => new THREE.Vector3(...p));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fusePts), 24, 0.013, 6, false), fuseMat, 0, 0, 0);
    rocketSparkAt.copy(fusePts[fusePts.length - 1]);
    add(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), rocketSparkAt.x, rocketSparkAt.y, rocketSparkAt.z);   // the glowing ember
    // warm flicker on the paw, the sweater cuff and the stick (short range, so nothing else is lit)
    rocketLight = new THREE.PointLight(0xffa640, 0.6, 2.4, 2);
    rocketLight.position.copy(rocketSparkAt);
    rocket.add(rocketLight);
  }
  // fuse sparks: a small pool of additive points in world space (they keep flying when the paw moves)
  const RocketSparks = (() => {
    const NS = ROCKET.enabled ? 220 : 0;
    if (!NS) return { update() {} };
    const P = new Float32Array(NS * 3), V = new Float32Array(NS * 3), Cc = new Float32Array(NS * 3), A = new Float32Array(NS), S = new Float32Array(NS);
    const age = new Float32Array(NS), max = new Float32Array(NS);
    let next = 0, acc = 0;
    const geo = new THREE.BufferGeometry();
    const at = (a, n) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
    const aP = at(P, 3), aC = at(Cc, 3), aA = at(A, 1), aS = at(S, 1);
    geo.setAttribute('position', aP); geo.setAttribute('aCol', aC); geo.setAttribute('aAlpha', aA); geo.setAttribute('aSize', aS);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uPx: { value: 400 } },
      vertexShader: `
        attribute vec3 aCol; attribute float aSize, aAlpha; uniform float uPx; varying vec3 vC; varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vC = aCol; vA = aAlpha;
          gl_PointSize = aAlpha > 0.003 ? clamp(aSize * uPx / -mv.z, 1.5, 24.0) : 0.0;
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p);
          if (r > 1.0) discard;
          float core = exp(-r * 6.0);
          gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.6), vA * min(1.0, core + (1.0 - r) * 0.3));
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    const tip = new THREE.Vector3(), dir = new THREE.Vector3();
    const GOLD = [1, 0.78, 0.32], WHITE = [1, 0.96, 0.85];
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    function emit(n) {
      rocket.updateWorldMatrix(true, false);
      tip.copy(rocketSparkAt).applyMatrix4(rocket.matrixWorld);
      const ws = rocket.getWorldScale(dir).x;
      for (let k = 0; k < n; k++) {
        const i = next; next = (next + 1) % NS;
        const j = i * 3;
        P[j] = tip.x; P[j + 1] = tip.y; P[j + 2] = tip.z;
        dir.set(rand(-1, 1), rand(-0.6, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.6, 1.9) * ws);
        V[j] = dir.x; V[j + 1] = dir.y; V[j + 2] = dir.z;
        const c = Math.random() < 0.6 ? GOLD : WHITE;
        Cc[j] = c[0]; Cc[j + 1] = c[1]; Cc[j + 2] = c[2];
        age[i] = 0; max[i] = rand(0.18, 0.5); S[i] = rand(0.03, 0.055) * ws;
      }
    }
    function update(dt, t) {
      const on = rocket.visible && rocket.scale.x > 0.3 && !reduceMotion;
      if (on) {
        // fizz in quick, uneven bursts
        acc += dt * (55 + 70 * Math.max(0, Math.sin(t * 9.3) * Math.sin(t * 4.1 + 1)));
        if (Math.random() < dt * 3) acc += 6;
        const n = acc | 0; acc -= n;
        if (n) emit(Math.min(n, 30));
      }
      mat.uniforms.uPx.value = renderer.domElement.height / (2 * tanV);
      for (let i = 0; i < NS; i++) {
        if (age[i] >= max[i]) { A[i] = 0; continue; }
        const j = i * 3;
        age[i] += dt;
        const k = age[i] / max[i], dr = Math.exp(-2.2 * dt);
        V[j] *= dr; V[j + 1] = V[j + 1] * dr - 3.2 * dt; V[j + 2] *= dr;
        P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
        const fl = 0.6 + 0.4 * Math.sin(t * 47 + i * 1.7);
        A[i] = k >= 1 ? 0 : (1 - k) * (1 - k) * fl;
      }
      aP.needsUpdate = aC.needsUpdate = aA.needsUpdate = aS.needsUpdate = true;
      if (rocketLight) rocketLight.intensity = on ? 0.5 + 0.18 * Math.sin(t * 23) * Math.sin(t * 13.7 + 0.4) + Math.random() * 0.12 : (reduceMotion ? 0.5 : 0) * rocket.scale.x;
    }
    return { update };
  })();
  // per frame: tuck it away while the heart box is carried, then fizz
  function updateRocket(dt, t, hold) {
    if (!ROCKET.enabled) return;
    const s = 1 - Math.min(1, hold * 1.6);
    rocket.scale.setScalar(Math.max(0.001, s * s * (3 - 2 * s)));
    rocket.visible = s > 0.001;
    RocketSparks.update(dt, t);
  }

  // koala materials: squash targets
  const meshesForRay = [];
  koala.traverse(o => { if (o.isMesh) meshesForRay.push(o); });

  /* ---------- postcard (leans on the tree; click to open) ---------- */
  const mailbox = new THREE.Group();
  world.add(mailbox);
  const pcTex = (() => {
    const c = document.createElement('canvas'); c.width = 768; c.height = 512;
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const draw = () => {
      const g = c.getContext('2d');
      g.fillStyle = '#fbf4e4'; g.fillRect(0, 0, 768, 512);
      g.save(); g.beginPath(); g.rect(0, 0, 768, 512); g.rect(18, 18, 732, 476); g.clip('evenodd');
      for (let x = -512; x < 900; x += 44) {
        g.fillStyle = (x / 44) % 2 ? '#fbf4e4' : '#6fa05a';
        g.beginPath(); g.moveTo(x, 512); g.lineTo(x + 22, 512); g.lineTo(x + 534, 0); g.lineTo(x + 512, 0); g.closePath(); g.fill();
      }
      g.restore();
      g.fillStyle = '#3b3a40'; g.textBaseline = 'alphabetic';
      // caption comes from notes.js, wrapped to fit the left half of the card
      let size = 58, lines;
      const wrap = () => {
        g.font = `700 ${size}px Fraunces, Georgia, serif`;
        const out = []; let cur = '';
        for (const w of String(PC.front.caption || '').split(/\s+/).filter(Boolean)) {
          const t = cur ? cur + ' ' + w : w;
          if (g.measureText(t).width > 340 && cur) { out.push(cur); cur = w; } else cur = t;
        }
        if (cur) out.push(cur);
        return out;
      };
      lines = wrap();
      while ((lines.length > 4 || lines.some(l => g.measureText(l).width > 345)) && size > 28) { size -= 4; lines = wrap(); }
      lines.slice(0, 4).forEach((l, i) => g.fillText(l, 54, 150 + i * (size + 8)));
      g.font = 'italic 600 26px Nunito, sans-serif'; g.fillStyle = '#4b7a45';
      g.fillText(PC.readHint || '', 56, Math.min(440, 150 + Math.min(lines.length, 4) * (size + 8) + 14));
      g.fillStyle = '#e6efd8'; g.fillRect(560, 50, 150, 170);
      g.strokeStyle = '#4b7a45'; g.setLineDash([8, 6]); g.lineWidth = 4; g.strokeRect(560, 50, 150, 170); g.setLineDash([]);
      g.fillStyle = '#4b7a45'; g.beginPath(); g.ellipse(635, 135, 26, 62, 0.6, 0, 7); g.fill();
      g.fillStyle = '#6fa05a'; g.beginPath(); g.ellipse(615, 150, 18, 44, -0.7, 0, 7); g.fill();
      g.strokeStyle = 'rgba(59,58,64,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(540, 150, 56, 0, 7); g.stroke();
      g.beginPath(); g.arc(540, 150, 44, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(59,58,64,.35)';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(430, 300 + i * 38); g.lineTo(712, 300 + i * 38); g.stroke(); }
      tex.needsUpdate = true;
    };
    draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    return tex;
  })();
  const pcEdge = new THREE.MeshStandardMaterial({ color: 0xf2e9d3, roughness: 1 });
  const pcMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 1.1, 0.04),
    [pcEdge, pcEdge, pcEdge, pcEdge, new THREE.MeshStandardMaterial({ map: pcTex, roughness: 0.9 }), pcEdge]
  );
  pcMesh.castShadow = true; pcMesh.receiveShadow = true;

  /* ---------- 3D mailbox that holds the postcard ---------- */
  const MB_D = 1.2, MB_Y = 1.55;                 // tunnel depth, height of the box above the ground
  const mbRed = new THREE.MeshStandardMaterial({ color: 0xe2cfa6, roughness: 0.5, metalness: 0.05 });
  const mbDark = new THREE.MeshStandardMaterial({ color: 0x8c6a42, roughness: 1, side: THREE.BackSide });
  const mbFlagMat = new THREE.MeshStandardMaterial({ color: 0xb4583c, roughness: 0.6 });
  const mbWood = new THREE.MeshStandardMaterial({ color: 0x8d5d3d, roughness: 0.95, bumpMap: fuzz, bumpScale: 0.5 });
  const arch = (hw, y0, sh) => {              // flat bottom, straight sides, half-round top
    const p = new THREE.Shape();
    p.moveTo(-hw, y0); p.lineTo(hw, y0); p.lineTo(hw, y0 + sh);
    p.absarc(0, y0 + sh, hw, 0, Math.PI, false); p.lineTo(-hw, y0);
    return p;
  };
  const mbBody = new THREE.Group(); mbBody.position.y = MB_Y; mailbox.add(mbBody);
  {
    const outer = arch(0.45, 0, 0.4);
    const hole = new THREE.Path();
    hole.moveTo(-0.36, 0.07); hole.lineTo(0.36, 0.07); hole.lineTo(0.36, 0.43);
    hole.absarc(0, 0.43, 0.36, 0, Math.PI, false); hole.lineTo(-0.36, 0.07);
    outer.holes.push(hole);
    const tunnel = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: MB_D, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 28 }), mbRed);
    const back = new THREE.Mesh(new THREE.ExtrudeGeometry(arch(0.45, 0, 0.4), { depth: 0.05, bevelEnabled: false, curveSegments: 28 }), mbRed);
    back.position.z = -0.03;
    const liner = new THREE.Mesh(new THREE.ExtrudeGeometry(arch(0.352, 0.075, 0.355), { depth: MB_D - 0.05, bevelEnabled: false, curveSegments: 28 }), mbDark);
    liner.position.z = 0.02;
    // door folded down in front, like the reference
    const flapShape = new THREE.Shape(); flapShape.absellipse(0, 0, 0.5, 0.36, 0, Math.PI * 2, false, 0);
    const flap = new THREE.Mesh(new THREE.ExtrudeGeometry(flapShape, { depth: 0.05, bevelEnabled: false, curveSegments: 32 }), mbRed);
    flap.rotation.x = -Math.PI / 2 + 0.1; flap.position.set(0, 0.02, MB_D + 0.28);
    mbBody.add(tunnel, back, liner, flap);
    // flag on a little knob
    var mbFlag = new THREE.Group(); mbFlag.position.set(0, 0.86, 0.32); mbBody.add(mbFlag);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 10), mbFlagMat); pole.position.y = 0.31;
    const knob = new THREE.Mesh(sphereLo, mbFlagMat); knob.scale.setScalar(0.06);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.02), mbFlagMat); plate.position.set(0.17, 0.55, 0);
    mbFlag.add(pole, knob, plate);
  }
  const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, MB_Y + 0.05, 0.15), mbWood);
  mbPost.position.set(0, (MB_Y + 0.05) / 2 - 0.05, MB_D * 0.5);
  mailbox.add(mbPost);
  // the postcard waits inside the mouth
  pcMesh.scale.setScalar(0.4); pcMesh.position.set(0, MB_Y + 0.43, MB_D - 0.2); pcMesh.rotation.x = -0.08;
  mailbox.add(pcMesh);
  mailbox.rotation.y = -0.55;
  const pcHit = [];
  mailbox.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.mailbox = true; pcHit.push(m); } });
  let pcHover = false, mailUnread = true, mbBase = 1;
  function placeMailbox() {                       // keeps it on screen on every aspect ratio
    const narrow = camera.aspect < 0.9;
    mbBase = narrow ? 0.85 : 1.05;
    mailbox.position.set(narrow ? 2.3 : 2.9, -2.5, narrow ? 1.3 : 0.9);
    // the lilies fill the space between the mailbox and the screen edge (3.65..6.6 = the cluster's own extent, wind included)
    const from = narrow ? 2.75 : 3.65, edge = camTarget.x + camera.userData.halfW;
    const k = THREE.MathUtils.clamp((edge - from) / (6.6 - 3.65), 0.58, 1);
    lilies.scale.setScalar(k);
    lilies.position.x = from - 3.65 * k;
    // the celosia fills the space between the screen edge and the jar's sign; without room there it rises behind the jar
    const z = 1.5, right = -3.0, left = camTarget.x - camera.userData.halfW * (camera.userData.dist - z) / camera.userData.dist;
    const ck = Math.min(1, (right - left) / (2 * CELOSIA_R));
    if (ck > 0.7) { celosia.scale.setScalar(ck); celosia.position.set(right - CELOSIA_R * ck, -2.5, z); }
    else { celosia.scale.setScalar(narrow ? 0.95 : 1.05); celosia.position.set(narrow ? -2.7 : -3.0, -2.5, -1.05); }
  }

  /* ---------- falling leaves & hearts ---------- */
  const heartTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#f2828f';
    g.beginPath();
    g.moveTo(64, 112);
    g.bezierCurveTo(8, 72, 14, 18, 64, 40);
    g.bezierCurveTo(114, 18, 120, 72, 64, 112);
    g.fill();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  })();

  const falling = [];
  function makeFallingLeaf(burstFrom) {
    const m = new THREE.Mesh(leafGeo, pick(leafMats));
    m.scale.setScalar(rand(0.45, 0.8));
    const f = { m, vy: rand(0.25, 0.5), sway: rand(0.5, 1.4), ph: rand(0, 6.28), spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)), life: Infinity, burst: false };
    if (burstFrom) {
      m.position.copy(burstFrom);
      f.vx = rand(-1.6, 1.6); f.vyb = rand(1.2, 3); f.vz = rand(-0.5, 1.2); f.burst = true; f.life = 3.2;
    } else {
      m.position.set(rand(-4.5, 4.5), rand(-2.3, 5), rand(-1.5, 2.5));
    }
    m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    scene.add(m);
    falling.push(f);
    return f;
  }
  // ===== WINDY WEATHER: START (turned off, kept for later) =====
  // const ambientCount = reduceMotion ? 0 : 28;
  // ===== WINDY WEATHER: END =====
  // ===== SUNNY WEATHER: START (active) =====
  const ambientCount = reduceMotion ? 0 : 11;
  // ===== SUNNY WEATHER: END =====
  for (let i = 0; i < ambientCount; i++) makeFallingLeaf();

  // during a gust a few leaves tear loose from the crown and ride the wind off-screen
  let gustLeaves = 0;
  const gustTmp = new THREE.Vector3();
  function tearLeaf() {
    const c = pick(canopyClusters);
    c.getWorldPosition(gustTmp);
    const f = makeFallingLeaf();
    f.m.position.set(gustTmp.x + rand(-0.5, 0.5), gustTmp.y + rand(-0.6, 0.2), gustTmp.z + rand(0.3, 0.9));
    f.gust = true; f.vy = rand(0.15, 0.32);
    gustLeaves++;
  }

  // ===== WINDY WEATHER: START (turned off, kept for later) =====
  // /* ---------- wind streaks: hand-drawn gale lines, always present, thickest during gusts ---------- */
  // const streakTex = (() => {
    // const c = document.createElement('canvas'); c.width = 256; c.height = 48;
    // const g = c.getContext('2d');
    // const grad = g.createLinearGradient(0, 0, 256, 0);
    // grad.addColorStop(0, 'rgba(105,125,108,0)'); grad.addColorStop(0.35, 'rgba(105,125,108,1)');
    // grad.addColorStop(0.75, 'rgba(105,125,108,0.85)'); grad.addColorStop(1, 'rgba(105,125,108,0)');
    // g.strokeStyle = grad; g.lineCap = 'round'; g.lineWidth = 5;
    // g.beginPath(); g.moveTo(6, 30); g.bezierCurveTo(70, 8, 150, 44, 250, 18); g.stroke();
    // g.lineWidth = 3; g.globalAlpha = 0.7;
    // g.beginPath(); g.moveTo(60, 40); g.bezierCurveTo(110, 26, 160, 44, 210, 32); g.stroke();
    // return new THREE.CanvasTexture(c);
  // })();
  // const streaks = [];
  // function spawnStreak() {
    // const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTex, transparent: true, depthWrite: false, opacity: 0 }));
    // const len = rand(2, 3.4);
    // s.scale.set(len, len * 0.19, 1);
    // const hw = camera.userData.halfW || 6;
    // s.position.set(rand(-hw, hw - 2), rand(-1.6, 4.2), rand(-1.5, 2));
    // scene.add(s);
    // streaks.push({ s, life: 0, max: rand(1.4, 2.2), peak: rand(0.45, 0.75) });
  // }

  // /* ---------- dust & grit: fine specks whipped across the scene by the storm ---------- */
  // const DUST_N = reduceMotion ? 0 : 220;
  // const dustPos = new Float32Array(DUST_N * 3), dustSpd = new Float32Array(DUST_N), dustPh = new Float32Array(DUST_N);
  // const dustBox = () => (camera.userData.halfW || 6) + 1.5;
  // for (let i = 0; i < DUST_N; i++) {
    // const hw = dustBox();
    // dustPos.set([rand(-hw, hw), rand(-2.4, 5.5), rand(-1.8, 3)], i * 3);
    // dustSpd[i] = rand(0.6, 1.4); dustPh[i] = rand(0, 6.28);
  // }
  // const dustGeo = new THREE.BufferGeometry();
  // dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  // const dustTex = (() => {
    // const c = document.createElement('canvas'); c.width = c.height = 32;
    // const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    // gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    // g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    // return new THREE.CanvasTexture(c);
  // })();
  // const dustMat = new THREE.PointsMaterial({ color: 0x9c8b6e, size: 0.15, map: dustTex, transparent: true, opacity: 0.5, depthWrite: false });
  // const dust = new THREE.Points(dustGeo, dustMat);
  // dust.frustumCulled = false;
  // if (DUST_N) scene.add(dust);
  // function updateDust(dt, t) {
    // const hw = dustBox(), sp = 3 + wind.strength * 6;
    // for (let i = 0; i < DUST_N; i++) {
      // const j = i * 3;
      // dustPos[j] += wind.dir.x * sp * dustSpd[i] * dt;
      // dustPos[j + 1] += Math.sin(t * 3 + dustPh[i]) * 0.5 * dt;
      // dustPos[j + 2] += wind.dir.y * sp * 0.3 * dustSpd[i] * dt;
      // if (dustPos[j] > hw || dustPos[j + 2] > 3.2) {
        // dustPos[j] = -hw; dustPos[j + 1] = rand(-2.4, 5.5); dustPos[j + 2] = rand(-1.8, 3);
      // }
    // }
    // dustGeo.attributes.position.needsUpdate = true;
    // dustMat.opacity = 0.45 + wind.gust * 0.4;
  // }

  // ===== WINDY WEATHER: END =====
  // ===== SUNNY WEATHER: START (active) =====
  /* ---------- breeze streaks: soft hand-drawn wind lines, mostly during gusts ---------- */
  const streakTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 48;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, 'rgba(120,150,118,0)'); grad.addColorStop(0.35, 'rgba(120,150,118,1)');
    grad.addColorStop(0.75, 'rgba(120,150,118,0.8)'); grad.addColorStop(1, 'rgba(120,150,118,0)');
    g.strokeStyle = grad; g.lineCap = 'round'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(6, 30); g.bezierCurveTo(70, 8, 150, 44, 250, 18); g.stroke();
    g.lineWidth = 1.6; g.globalAlpha = 0.6;
    g.beginPath(); g.moveTo(60, 40); g.bezierCurveTo(110, 26, 160, 44, 210, 32); g.stroke();
    return new THREE.CanvasTexture(c);
  })();
  const streaks = [];
  function spawnStreak() {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTex, transparent: true, depthWrite: false, opacity: 0 }));
    const len = rand(1.6, 2.6);
    s.scale.set(len, len * 0.19, 1);
    const hw = camera.userData.halfW || 6;
    s.position.set(rand(-hw, hw - 2), rand(-1.6, 4.2), rand(-1.5, 2));
    scene.add(s);
    streaks.push({ s, life: 0, max: rand(2.4, 3.4), peak: rand(0.16, 0.3) });
  }

  // ===== SUNNY WEATHER: END =====
  const hearts = [];
  function spawnHeart(origin) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
    s.position.copy(origin).add(new THREE.Vector3(rand(-0.4, 0.4), rand(-0.1, 0.2), 0.9));
    const sc = rand(0.3, 0.55); s.scale.set(sc, sc, 1);
    scene.add(s);
    hearts.push({ s, life: 0, vx: rand(-0.3, 0.3), vy: rand(0.8, 1.4), max: rand(1.1, 1.7) });
  }

  /* ---------- interaction state ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let yaw = 0, yawTarget = 0, dragging = false, dragMoved = 0, lastX = 0, downX = 0, downY = 0;

  /* ---------- camera sides: FRONT (koala, jar, mailbox, front flowers) and BACK (behind the tree) ----------
     The camera itself stays put; the whole world turns around its centre (the tree), like before.
     A gentle drag looks around the current side and springs back to its centre.
     A hard pull past the side's edge, or a fast flick, swings the world 180° to show the other side.
     Tweak how sensitive the "hard pull" feels here: */
  const CAM = {
    SIDE_LIMIT: 1.1,         // rad: how far a normal drag can turn away from the side's centre (same as before)
    DRAG_SPEED: 0.009,       // rad of turn per dragged pixel (same as before)
    RUBBER: 0.3,             // past SIDE_LIMIT the view follows only this much of the pull, so the edge feels stretchy
    FLIP_PULL: 1.4,          // rad of pull past SIDE_LIMIT that flips straight away (~155 px past the edge, ~280 px from centre)
    FLIP_VELOCITY: 1.2,      // px / ms: letting go of a drag moving faster than this ...
    FLIP_MIN_DRAG: 90,       // px:      ... that was at least this long also flips (a flick)
    FLICK_WINDOW: 120,       // ms of recent movement used to measure the flick speed
    WHEEL_SPEED: 0.006,      // rad per trackpad unit (two-finger horizontal swipe)
    WHEEL_FLIP_BURST: 160,   // trackpad units swept within WHEEL_BURST_MS that count as a flick
    WHEEL_BURST_MS: 140,
    WHEEL_IDLE_MS: 160,      // a trackpad swipe is over after this long without wheel events
    FLIP_DURATION: 1.0,      // s: length of the 180° swing (ease-in-out)
    BACK_ZOOM: 5.0,          // extra camera distance on the back side (front is 12.5+), eased in as the world turns (less on tall phones)
    BACK_LIFT: 1.0,          // on the back side the camera rises this much ...
    BACK_LOOK_DROP: 1.4,     // ... and looks this much lower, so the picnic in front of the tree is in frame
    // side 2 must show the heart box on its left and the picnic and roses on its right. Seen from there the world is
    // turned 180°, so world x and z flip: these are the screen-left / screen-right edges (view x) and how close
    // to the camera each edge comes (view z: the box's near corner, the carpet's near corner, the roses' nearest point).
    // On narrow screens (phones) the camera backs off and slides left until both fit; wide screens already do.
    SIDE2_LEFT: -(HBOX.x + HBOX.d / 2) - 0.2,
    SIDE2_LEFT_Z: -HBOX.z + HBOX.w / 2,
    SIDE2_RIGHT: -(PICNIC.x - PICNIC.w * PICNIC.size / 2) + 0.15,
    SIDE2_RIGHT_Z: -PICNIC.z + PICNIC.d * PICNIC.size / 2,
    SIDE2_ROSES: -ROSE_BED.minX + 0.2,   // the rose clump past the carpet (a little margin for its sway)
    SIDE2_ROSES_Z: -ROSE_BED.minZ,
    SIDE2_PORTRAIT_RAISE: 1.6,   // on tall phone screens the side-2 view moves up this much, so the island sits mid-screen, not high with empty space below
  };
  let side = 0;                                    // world yaw at the current side's centre: 0 = front, ±π = back (keeps counting, never wraps)
  let rawOff = 0, dragDx = 0;                      // unclamped pull away from the side centre / signed px dragged in this gesture
  const flip = { on: false, t: 0, from: 0, to: 0 };
  const moveLog = [];                              // recent [time, x] samples, for the flick speed
  const pts = new Map();                           // pointers held on the canvas → clientX (a two-finger pull uses their average)
  const avgX = () => { let sum = 0; pts.forEach(x => { sum += x; }); return pts.size ? sum / pts.size : lastX; };
  const sideRubber = o => (Math.abs(o) <= CAM.SIDE_LIMIT ? o : Math.sign(o) * (CAM.SIDE_LIMIT + (Math.abs(o) - CAM.SIDE_LIMIT) * CAM.RUBBER));
  const sideSign = () => (Math.cos(side) > 0 ? 1 : -1);   // 1 = front, -1 = back
  let wheelLast = -1e9, wheelMute = false;
  const wheelLog = [];
  // swing to the other side; dir = +1 / -1 is the way the user pulled (the world keeps turning that way)
  function startFlip(dir) {
    if (flip.on || Polaroid.active()) return;
    const to = side + (dir || 1) * Math.PI;
    side = to; rawOff = 0; yawTarget = to;
    if (dragging) { dragging = false; canvas.classList.remove('dragging'); dragMoved = Infinity; }   // fingers still down are ignored until lifted
    hint.classList.add('hide');
    if (reduceMotion) { yaw = to; return; }
    flip.on = true; flip.t = 0; flip.from = yaw; flip.to = to;
  }
  // close-ups (branch, jar) are framed from the front: swing round first if we're behind the tree
  function goFront() {
    rawOff = 0;
    if (sideSign() < 0) startFlip(Math.sign(yaw - side) || 1);
    else yawTarget = side;
  }
  let bounce = 0, bounceV = 0, boops = 0;
  const earWiggle = { v: 0 };

  function pushPointer(e) {
    const r = canvas.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  }
  let allHit = null, hoverBranch = null;
  function pickAt(clientX, clientY) {
    allHit = allHit || pcHit.concat(jarHit, branchHit, boxHit, Polaroid.hit, meshesForRay);
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hs = ray.intersectObjects(allHit, false);
    let h = hs[0];
    if (h && h.object.userData.polaroid && !Polaroid.visibleHit(ray, h.distance)) h = hs.find(x => !x.object.userData.polaroid);   // behind the trunk from the front
    if (!h) return null;
    const o = h.object;
    if (o.userData.polaroid) return { kind: 'polaroid', hit: h };
    if (o.userData.branchId) return { kind: 'branch', id: o.userData.branchId, hit: h };
    if (o.userData.heartBox) return { kind: 'box', hit: h };
    if (o.userData.mailbox) return { kind: 'pc', hit: h };
    if (o.userData.jar) return { kind: 'jar', hit: h };
    return { kind: 'koala', hit: h };
  }
  window.addEventListener('pointermove', e => {
    pushPointer(e);
    if (!dragging && e.target === canvas) {
      const pk = zoomId || JR.mode !== 'idle' || Polaroid.active() ? null : pickAt(e.clientX, e.clientY);
      pcHover = !!pk && pk.kind === 'pc';
      jarHover = !!pk && pk.kind === 'jar';
      hoverBranch = pk && pk.kind === 'branch' ? pk.id : null;
      HeartBox.setHover(!!pk && pk.kind === 'box');
      Polaroid.setHover(!!pk && pk.kind === 'polaroid');
      canvas.style.cursor = zoomId || Polaroid.active() ? 'zoom-out' : pk ? (pk.kind === 'box' && !HeartBox.clickable() ? '' : 'pointer') : '';
    }
    if (pts.has(e.pointerId)) pts.set(e.pointerId, e.clientX);
    if (dragging && pts.has(e.pointerId)) {
      const x = avgX(), dx = x - lastX; lastX = x;
      if (!flip.on && !zoomId && JR.mode === 'idle' && !Polaroid.active()) {
        dragMoved += Math.abs(dx); dragDx += dx;
        rawOff += dx * CAM.DRAG_SPEED;
        yawTarget = side + sideRubber(rawOff);
        const now = performance.now();
        moveLog.push([now, x]);
        while (moveLog.length > 2 && now - moveLog[0][0] > CAM.FLICK_WINDOW) moveLog.shift();
        if (Math.abs(rawOff) > CAM.SIDE_LIMIT + CAM.FLIP_PULL) startFlip(Math.sign(rawOff));   // hard pull: flip right now
      }
    }
  });
  canvas.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, e.clientX);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    hint.classList.add('hide');
    if (pts.size > 1) { lastX = avgX(); dragMoved = Infinity; moveLog.length = 0; return; }   // second finger: a two-finger pull, never a tap
    dragging = true; dragMoved = 0; dragDx = 0; downX = e.clientX; downY = e.clientY; lastX = e.clientX;
    rawOff = yawTarget - side;
    moveLog.length = 0; moveLog.push([performance.now(), lastX]);
    canvas.classList.add('dragging');
  });
  function endDrag(e) {
    pts.delete(e.pointerId);
    if (pts.size) { lastX = avgX(); return; }      // one finger of a two-finger pull lifted: carry on with the other
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('dragging');
    // a fast flick (still moving when let go) flips to the other side
    const now = performance.now(), a = moveLog[0], z = moveLog[moveLog.length - 1];
    const v = a && z[0] > a[0] && now - z[0] < 80 ? (z[1] - a[1]) / (z[0] - a[0]) : 0;
    if (!zoomId && JR.mode === 'idle' && !Polaroid.active() && Math.abs(v) > CAM.FLIP_VELOCITY && Math.abs(dragDx) > CAM.FLIP_MIN_DRAG) { startFlip(Math.sign(v)); return; }
    if (dragMoved < 6 && Math.hypot(e.clientX - downX, e.clientY - downY) < 8) tapAt(e);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', e => {
    pts.delete(e.pointerId);
    if (!pts.size) { dragging = false; canvas.classList.remove('dragging'); }
  });
  // trackpad: a two-finger horizontal swipe turns the view the same way; a fast or far one flips sides.
  // Vertical scrolling is left alone so the page still scrolls.
  canvas.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || zoomId || JR.mode !== 'idle' || Polaroid.active()) return;
    e.preventDefault();                            // also stops the browser's swipe-to-go-back
    const now = performance.now(), gap = now - wheelLast;
    wheelLast = now;
    if (flip.on) { wheelMute = true; return; }
    if (wheelMute) { if (gap < CAM.WHEEL_IDLE_MS) return; wheelMute = false; }   // swallow the swipe's leftover momentum after a flip
    if (gap > CAM.WHEEL_IDLE_MS) { rawOff = yawTarget - side; wheelLog.length = 0; }
    const dx = -e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    rawOff += dx * CAM.WHEEL_SPEED;
    yawTarget = side + sideRubber(rawOff);
    wheelLog.push([now, dx]);
    while (wheelLog.length && now - wheelLog[0][0] > CAM.WHEEL_BURST_MS) wheelLog.shift();
    const burst = wheelLog.reduce((sum, w) => sum + w[1], 0);
    hint.classList.add('hide');
    if (Math.abs(rawOff) > CAM.SIDE_LIMIT + CAM.FLIP_PULL) startFlip(Math.sign(rawOff));
    else if (Math.abs(burst) > CAM.WHEEL_FLIP_BURST) startFlip(Math.sign(burst));
  }, { passive: false });

  function tapAt(e) {
    if (Polaroid.active()) { Polaroid.close(); return; }   // a click anywhere puts the photo back
    if (zoomId) { closeBranch(); return; }
    if (JR.mode !== 'idle') return;
    const pk = pickAt(e.clientX, e.clientY);
    if (!pk) return;
    if (pk.kind === 'box') { HeartBox.click(); return; }
    if (pk.kind === 'polaroid') { Polaroid.open(); return; }
    if (pk.kind === 'pc') { openPostcardFx(); return; }
    if (pk.kind === 'jar') { openJar(); return; }
    if (pk.kind === 'branch') { openBranch(pk.id); return; }
    boop(!!pk.hit.object.userData.nose, pk.hit.point);
    react();
  }

  function boop(isNose, point) {
    bounceV += isNose ? 5.5 : 3.5;
    earWiggle.v = 1;
    const origin = head.getWorldPosition(new THREE.Vector3());
    const n = isNose ? 5 : 3;
    for (let i = 0; i < n; i++) setTimeout(() => spawnHeart(origin), i * 90);
    for (let i = 0; i < 7; i++) makeFallingLeaf(point.clone().add(new THREE.Vector3(0, 1.2, 0)));
    if (isNose) { boops++; boopEl.textContent = boops; }
  }

  /* ---------- waving ---------- */
  let waveTimer = 0, waveAmt = 0, nextAutoWave = 2;
  function startWave(d = 2.6) { waveTimer = Math.max(waveTimer, d); }

  /* ---------- speech bubble + customisation ---------- */
  let bubble = document.getElementById('bubble');
  if (!bubble) {   // markup went missing: rebuild it so the scene never depends on it
    bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.id = 'bubble'; bubble.hidden = true;
    bubble.innerHTML = '<div class="b" role="status"><img id="bubbleImg" class="b-img" alt="" hidden><span id="bubbleText"></span><small>click to pop</small></div>';
    hero.appendChild(bubble);
  }
  const bubbleText = document.getElementById('bubbleText');
  const bubbleBox = bubble.querySelector('.b');
  const bubbleImg = document.getElementById('bubbleImg');
  const bubbleSmall = bubble.querySelector('small');
  let bubbleOn = false, hideTimer = 0;
  let bubbleAction = null;
  function say(text, image, opts = {}) {
    const ms = opts.ms || 9000;
    bubbleAction = opts.action || null;
    bubbleSmall.textContent = opts.cta || 'click to pop';
    bubbleBox.classList.toggle('cta', !!opts.action);
    bubbleText.textContent = text;
    if (image) { bubbleImg.src = image; bubbleImg.alt = (N.message && N.message.imageAlt) || ''; bubbleImg.hidden = false; }
    else { bubbleImg.hidden = true; bubbleImg.removeAttribute('src'); }
    bubble.style.setProperty('--bubble', N.bubbleColor);
    if (!bubbleOn) {
      bubble.hidden = false;
      bubbleBox.classList.remove('pop-in'); void bubbleBox.offsetWidth; bubbleBox.classList.add('pop-in');
    } else {
      bubbleBox.classList.remove('bump'); void bubbleBox.offsetWidth; bubbleBox.classList.add('bump');
    }
    bubbleOn = true;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => pop(false), ms);
  }
  function pop(burst = true) {
    if (!bubbleOn) return;
    bubbleOn = false; bubbleAction = null; clearTimeout(hideTimer);
    if (burst) {
      const r = bubbleBox.getBoundingClientRect();
      for (let i = 0; i < 14; i++) {
        const d = document.createElement('i');
        d.className = 'spark';
        d.style.left = r.left + r.width / 2 + 'px'; d.style.top = r.top + r.height / 2 + 'px';
        d.style.background = i % 2 ? N.bubbleColor === '#ffffff' ? '#cfe6c2' : N.bubbleColor : '#f2a99d';
        document.body.appendChild(d);
        const a = (i / 14) * Math.PI * 2, dist = rand(50, 110);
        d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
                   { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(0)`, opacity: 0 }],
                  { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => d.remove();
      }
      blip(1);
      bubble.hidden = true;
    } else {
      bubbleBox.classList.add('fade-out');
      setTimeout(() => { if (!bubbleOn) { bubble.hidden = true; bubbleBox.classList.remove('fade-out'); } }, 250);
    }
  }
  bubble.addEventListener('pointerdown', e => e.stopPropagation());
  bubble.addEventListener('click', () => {
    if (bubbleAction) { const run = bubbleAction; pop(false); run(); } else pop(true);
  });

  // tiny synthesized pop/chirp, no audio files needed
  let actx;
  function blip(kind) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(kind ? 520 : 340, actx.currentTime);
      o.frequency.exponentialRampToValueAtTime(kind ? 120 : 620, actx.currentTime + 0.12);
      g.gain.setValueAtTime(0.12, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.14);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.15);
    } catch (_) {}
  }

  function react() {
    KB.poke();
    startWave(2.8);
    blip(0);
    const m = N.message || {};
    say(fmt(m.text || ''), m.image);
    hint.classList.add('hide');
  }

  // anchor the bubble above the head
  const bTmp = new THREE.Vector3();
  const hTmp = new THREE.Vector3();
  function placeBubble() {
    if (!bubbleOn) return;
    const r = canvas.getBoundingClientRect();
    const toPx = v => ({ x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height });
    head.getWorldPosition(bTmp);
    const hc = toPx(hTmp.copy(bTmp).project(camera));
    const top = toPx(hTmp.set(bTmp.x, bTmp.y + 2.05, bTmp.z).project(camera));   // clears the ears and the party hat
    const rad = Math.abs(toPx(hTmp.set(bTmp.x + 1.45, bTmp.y, bTmp.z).project(camera)).x - hc.x);
    const w = bubbleBox.offsetWidth, h = bubbleBox.offsetHeight;
    let x = THREE.MathUtils.clamp(top.x, w / 2 + 8, r.width - w / 2 - 8), y = top.y, side = false;
    if (y - h - 26 < 72) {                       // not enough room above the ears: try beside the head
      const left = hc.x - rad - 16 - w / 2, right = hc.x + rad + 16 + w / 2;
      if (left - w / 2 >= 8) { x = left; y = hc.y + h / 2 + 14; side = true; }
      else if (right + w / 2 <= r.width - 8) { x = right; y = hc.y + h / 2 + 14; side = true; }
      else y = h + 14 + 72;                        // last resort: clamp below the nav
    }
    bubble.classList.toggle('side', side);
    bubble.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }

  bubble.style.setProperty('--bubble', N.bubbleColor);

  /* ---------- postcard popup ---------- */
  const pcEl = document.getElementById('pc');
  const pcCard = document.getElementById('pcCard');
  const pcClose = document.getElementById('pcClose');
  const postcardUI = ['pc', 'pcCard', 'pcClose', 'pcFlip', 'pcFrontImg', 'pcCaption', 'pcTitle', 'pcBody', 'pcLinks', 'pcSign', 'pcFrom', 'pcDate']
    .every(id => document.getElementById(id)) && !!pcCard.querySelector('.pc-front') && !!pcCard.querySelector('.pc-back');
  if (!postcardUI) console.warn('[koala] postcard markup (#pc …) is missing from index.html; the postcard is disabled.');
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const safeUrl = u => (/^(https?:|mailto:)/i.test(u || '') ? u : '#');
  (function buildPostcard() {
    if (!postcardUI) return;
    const fImg = document.getElementById('pcFrontImg');
    if (PC.front.image) { fImg.src = PC.front.image; fImg.alt = PC.front.alt || ''; } else fImg.hidden = true;
    document.getElementById('pcCaption').textContent = PC.front.caption || '';
    document.getElementById('pcTitle').textContent = PC.title;
    const body = document.getElementById('pcBody');
    PC.body.forEach(t => body.appendChild(el('p', '', t)));
    const links = document.getElementById('pcLinks');
    PC.links.forEach(l => {
      const a = el('a', 'pc-link', l.label); a.href = safeUrl(l.url);
      if (!/^mailto:/i.test(a.href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      a.appendChild(el('span', '', ' ↗'));
      links.appendChild(a);
    });
    document.getElementById('pcSign').textContent = PC.signoff;
    document.getElementById('pcFrom').textContent = PC.from;
    const pcDate = document.getElementById('pcDate');
    const when = PC.postedAt ? new Date(PC.postedAt) : null;
    if (when && !isNaN(when)) {
      pcDate.dateTime = when.toISOString();
      pcDate.textContent = 'Posted ' + new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(when);
    } else pcDate.hidden = true;
  })();

  let lastFocus = null;
  function flipCard(force) {
    const on = force === undefined ? !pcCard.classList.contains('flipped') : force;
    pcCard.classList.toggle('flipped', on);
    pcCard.setAttribute('aria-label', on ? 'Postcard back, tap to flip' : 'Postcard front, tap to flip');
    pcCard.querySelector('.pc-front').inert = on; pcCard.querySelector('.pc-back').inert = !on;
  }
  function openPostcard() {
    if (!postcardUI || !pcEl.hidden) return;
    lastFocus = document.activeElement;
    pop(false); startWave(2); blip(0); hint.classList.add('hide');
    markPostcardRead();
    flipCard(false);
    pcEl.hidden = false; void pcEl.offsetWidth; pcEl.classList.add('open');
    pcClose.focus({ preventScroll: true });
  }
  function closePostcard() {
    if (!postcardUI || pcEl.hidden) return;
    pcEl.classList.remove('open');
    setTimeout(() => { if (!pcEl.classList.contains('open')) pcEl.hidden = true; }, 280);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    if (fx.phase === 'open') startReturn();
  }
  if (postcardUI) {
  pcClose.addEventListener('click', closePostcard);
  document.getElementById('pcFlip').addEventListener('click', () => flipCard());
  pcCard.addEventListener('click', e => { if (!e.target.closest('a')) flipCard(); });
  pcCard.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === pcCard) { e.preventDefault(); flipCard(); } });
  pcEl.addEventListener('click', e => { if (e.target === pcEl) closePostcard(); });
  document.addEventListener('keydown', e => {
    if (pcEl.hidden) return;
    if (e.key === 'Escape') closePostcard();
    if (e.key === 'Tab') {
      const f = [...pcEl.querySelectorAll('button, a[href], [tabindex="0"]')].filter(n => !n.closest('[inert]') && n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  flipCard(false);
  }

  /* ---------- "you got a message" notification ---------- */
  const READ_KEY = 'koala-postcard-read';
  const postedAt = PC.postedAt ? new Date(PC.postedAt) : null;
  const hasPostcard = !!(PC.title || (PC.body && PC.body.length) || (PC.links && PC.links.length));
  const stamp = PC.postedAt || 'always';
  function markPostcardRead() { mailUnread = false; try { localStorage.setItem(READ_KEY, stamp); } catch (_) {} }
  function postcardUnread() {
    try { return localStorage.getItem(READ_KEY) !== stamp; } catch (_) { return true; }
  }
  // shows once per visitor for each new postedAt value; scheduled dates in the future stay hidden
  const dueNow = postcardUI && hasPostcard && (!postedAt || isNaN(postedAt) || postedAt <= new Date());
  mailUnread = !!(dueNow && postcardUnread());   // flag is up while there is unread mail
  if (dueNow && postcardUnread()) {
    // waits politely until the greeting bubble (or any other bubble) is gone
    let nt = 0;
    setTimeout(() => { nt = setInterval(tick, 600); }, 2400);   // after the greeting bubble has had its turn
    const tick = () => {
      if (!postcardUnread() || fx.phase !== 'idle') { clearInterval(nt); return; }
      if (bubbleOn || !pcEl.hidden || zoomId) return;
      clearInterval(nt);
      startWave(2.8); blip(0); earWiggle.v = 1;
      say((PC.notify && PC.notify.text) || 'Hey there, you got a message!', null,
          { ms: 20000, cta: (PC.notify && PC.notify.cta) || 'click to open', action: openPostcardFx });
    };
  }

  /* ---------- background music (notes.music) ---------- */
  (function music() {
    const cfg = N.music || {};
    const btn = document.getElementById('sound');
    if (!cfg.src) { if (btn) btn.hidden = true; return; }
    const audio = new Audio();
    audio.src = cfg.src; audio.loop = cfg.loop !== false; audio.preload = 'auto'; audio.volume = 0;
    const target = Math.min(1, Math.max(0, cfg.volume == null ? 0.35 : cfg.volume));
    let wantOn = true, fading = 0;
    try { wantOn = localStorage.getItem('koala-music') !== 'off'; } catch (_) {}
    const paint = () => { if (!btn) return; const on = !audio.paused; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', on ? 'Mute music' : 'Play music'); };
    const fade = (to, done) => {
      cancelAnimationFrame(fading);
      const step = () => {
        const d = to - audio.volume;
        if (Math.abs(d) < 0.02) { audio.volume = to; if (done) done(); return; }
        audio.volume = Math.min(1, Math.max(0, audio.volume + Math.sign(d) * 0.02));
        fading = requestAnimationFrame(step);
      };
      step();
    };
    const play = () => audio.play().then(() => { fade(target); paint(); }).catch(() => paint());
    const stop = () => fade(0, () => { audio.pause(); paint(); });
    if (btn) {
      btn.hidden = cfg.showButton === false;
      if (cfg.title) btn.title = 'Music: ' + cfg.title;
      btn.addEventListener('click', () => {
        wantOn = audio.paused;
        try { localStorage.setItem('koala-music', wantOn ? 'on' : 'off'); } catch (_) {}
        wantOn ? play() : stop();
      });
    }
    audio.addEventListener('error', () => { if (btn) btn.hidden = true; });
    // browsers only allow sound after a gesture: try now, then on the first tap/key press
    if (wantOn) play();
    const unlock = e => {
      if (btn && btn.contains(e.target)) return;
      if (wantOn && audio.paused) play();
      if (!audio.paused) { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); }
    };
    addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) audio.pause(); else if (wantOn) play();
    });
  })();

  /* ---------- branch zoom + leaf message card ---------- */
  const brEl = document.getElementById('br'), brCard = document.getElementById('brCard');
  const brClose = document.getElementById('brClose');
  const branchUI = ['br', 'brCard', 'brClose', 'brTag', 'brTitle', 'brText', 'brImg'].every(id => document.getElementById(id));
  if (!branchUI) console.warn('[koala] branch card markup (#br …) is missing from index.html; branch messages are disabled.');
  const BRANCH_LABEL = { leftTall: 'Tall left branch', leftLow: 'Low left twig', rightHigh: 'High right branch', top: 'Treetop', rightMid: 'Lower Right Branch', upperLeft: 'Upper left branch', lowBranch: 'The sitting branch' };
  const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const zoomDur = reduceMotion ? 0.001 : 1.15;
  let zoomId = null, zoomGoal = 0, zoomP = 0, brShown = false, brClosing = false, brLast = null;
  const zoomFocus = new THREE.Vector3();    // focus point in `world` space
  let zoomDist = 6;
  const box = new THREE.Box3(), bc = new THREE.Vector3(), bs = new THREE.Vector3();

  function openBranch(id) {
    if (!branchUI || zoomId || (postcardUI && !pcEl.hidden)) return;
    world.updateMatrixWorld(true);
    box.makeEmpty(); branchObjs[id].forEach(o => box.expandByObject(o));
    box.getCenter(bc); box.getSize(bs);
    // pull the focus toward the visible leaves instead of the empty hit-tube
    zoomFocus.copy(world.worldToLocal(bc.clone()));
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const wide = camera.aspect >= 0.85;
    const hFit = bs.y / 2 / (tanH * (wide ? 0.85 : 0.5)) * 1.15;
    const wFit = bs.x / 2 / (tanH * camera.aspect * (wide ? 0.55 : 0.92)) * 1.15;
    zoomDist = THREE.MathUtils.clamp(Math.max(hFit, wFit, 4.2), 4.2, 16);

    const cfg = Object.assign({ title: BRANCH_LABEL[id] || 'A message', text: '', image: null }, (N.branches || {})[id] || {});
    document.getElementById('brTag').textContent = cfg.tag || BRANCH_LABEL[id] || 'Branch';
    document.getElementById('brTitle').textContent = fmt(cfg.title);
    document.getElementById('brText').textContent = fmt(cfg.text);
    brCard.dataset.branch = id;   // lets style.css size one branch's card on its own
    const img = document.getElementById('brImg');
    if (cfg.image) { img.src = cfg.image; img.alt = cfg.imageAlt || ''; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }

    pop(false); blip(0); hint.classList.add('hide');
    lastFocus = document.activeElement;
    goFront(); hoverBranch = null; pcHover = false;
    zoomId = id; zoomGoal = 1; brShown = false; brClosing = false;
    hero.classList.add('zoomed');
    const origin = world.localToWorld(zoomFocus.clone());
    for (let i = 0; i < 8; i++) makeFallingLeaf(origin.clone().add(new THREE.Vector3(rand(-0.6, 0.6), rand(0, 0.8), 0.5)));
  }
  function showBranchCard() {
    brShown = true;
    brEl.hidden = false; brCard.classList.remove('out'); void brCard.offsetWidth; brCard.classList.add('in');
    brClose.focus({ preventScroll: true });
  }
  function closeBranch() {
    if (!zoomId || brClosing) return;
    brClosing = true; zoomGoal = 0;
    hero.classList.remove('zoomed');
    if (brShown) {
      brCard.classList.remove('in'); brCard.classList.add('out');
      setTimeout(() => { if (brClosing) brEl.hidden = true; }, 300);
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  if (branchUI) {
  brClose.addEventListener('click', closeBranch);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && zoomId) closeBranch(); });
  // trap Tab on the close button while the card is open
  brEl.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); brClose.focus(); } });
  }

  /* ---------- envelope jar: shake + zoom -> blur -> draw 5 envelopes -> pick one -> card ---------- */
  // Card content lives in notes.js (KOALA_NOTES.jar.cards). These are only fallbacks.
  const JAR_CFG = Object.assign({
    hint: 'Pick an envelope',
    sub: 'one of them is meant for you today',
    cards: [
      { image: null, title: 'A little note', text: ['Edit the jar cards in notes.js.'] },
    ],
  }, N.jar || {});
  const JAR_DRAW = Math.min(5, JAR_CFG.cards.length);
  const JR = { mode: 'idle', p: 0, goal: 0, shakeT: 0, shakeDur: 1.7, els: [], last: null };
  let jarHover = false, jarHoverK = 0;
  const jarZoomDur = reduceMotion ? 0.001 : 1.9;
  const paras = t => (Array.isArray(t) ? t : String(t || '').split(/\n\s*\n/)).filter(Boolean);
  function shuffled(a) {                        // Fisher–Yates: every order equally likely
    for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // overlay markup is built here so index.html stays untouched
  const jarUI = document.createElement('div');
  jarUI.className = 'jar-ui'; jarUI.hidden = true;
  jarUI.innerHTML = `
    <div class="jar-veil"></div>
    <div class="jar-head"><h2 class="jar-title"></h2><p class="jar-sub"></p></div>
    <div class="jar-stage"></div>
    <button class="jar-x" type="button" aria-label="Put the envelopes back">&times;</button>
    <article class="jar-card" role="dialog" aria-modal="true" aria-label="Your card" hidden>
      <div class="jc-glow" aria-hidden="true"></div>
      <button class="jar-card-x" type="button" aria-label="Close card">&times;</button>
      <div class="jar-card-in">
        <img class="jar-card-img" alt="" hidden>
        <h2 class="jar-card-title"></h2>
        <div class="jar-card-text"></div>
        <p class="jar-card-sign" aria-hidden="true">&#10047;</p>
      </div>
    </article>`;
  document.body.appendChild(jarUI);
  const jarStage = jarUI.querySelector('.jar-stage'), jarCard = jarUI.querySelector('.jar-card');
  const jarX = jarUI.querySelector('.jar-x'), jarCardX = jarUI.querySelector('.jar-card-x');
  jarUI.querySelector('.jar-title').textContent = fmt(JAR_CFG.hint);
  jarUI.querySelector('.jar-sub').textContent = fmt(JAR_CFG.sub || '');

  const jarTmp = new THREE.Vector3();
  function jarMouthPx() {                       // where the jar's mouth is on screen, in viewport px
    const r = canvas.getBoundingClientRect();
    jar.localToWorld(jarTmp.set(0, 0.9, 0)).project(camera);
    return { x: r.left + (jarTmp.x * 0.5 + 0.5) * r.width, y: r.top + (-jarTmp.y * 0.5 + 0.5) * r.height };
  }
  function jarSlots(n) {                        // a gentle fan on wide screens, 3 + 2 rows on narrow ones
    const vw = innerWidth, vh = innerHeight, narrow = vw < 720;
    const out = [];
    if (!narrow) {
      const w = Math.min(220, (vw - 100) / (n + 0.8)), gap = w * 0.16;
      for (let i = 0; i < n; i++) {
        const k = i - (n - 1) / 2;
        out.push({ x: vw / 2 + k * (w + gap), y: vh * 0.54 + Math.abs(k) * w * 0.07, r: k * 3.5, w });
      }
    } else {
      const w = Math.min(150, (vw - 40) / 3.3), gap = w * 0.12, h = w * 0.7;
      for (let i = 0; i < n; i++) {
        const row = i < 3 ? 0 : 1, inRow = row ? n - 3 : Math.min(3, n), k = (row ? i - 3 : i) - (inRow - 1) / 2;
        out.push({ x: vw / 2 + k * (w + gap), y: vh * 0.5 + (row - 0.5) * (h + gap * 2.2), r: k * 4, w });
      }
    }
    return out;
  }
  function placeEnv(el, s) {
    el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
    el.style.width = s.w + 'px'; el.style.setProperty('--w', s.w + 'px'); el.style.setProperty('--r', s.r + 'deg');
  }
  window.addEventListener('resize', () => {
    if (JR.mode === 'pick') { const sl = jarSlots(JR.els.length); JR.els.forEach((el, i) => placeEnv(el, sl[i])); }
    if (glowOn) buildCardGlow();
  });

  function openJar() {
    if (JR.mode !== 'idle' || zoomId || (postcardUI && !pcEl.hidden) || fx.phase !== 'idle') return;
    JR.mode = 'zoom'; JR.goal = 1; JR.shakeT = reduceMotion ? JR.shakeDur : 0;
    JR.last = document.activeElement;
    pop(false); blip(0); hint.classList.add('hide');
    goFront(); jarHover = false; hoverBranch = null; pcHover = false;
    canvas.style.cursor = '';
  }
  // called from the loop once the camera is close enough
  function showJarOverlay() {
    JR.mode = 'pick';
    jarUI.hidden = false; void jarUI.offsetWidth; jarUI.classList.add('on');
    const order = shuffled(JAR_CFG.cards.map((c, i) => i)).slice(0, JAR_DRAW);   // new order on every refresh and every draw
    const slots = jarSlots(JAR_DRAW), from = jarMouthPx();
    jarStage.innerHTML = ''; JR.els = [];
    order.forEach((ci, i) => {
      const card = JAR_CFG.cards[ci];
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'jenv';
      el.setAttribute('aria-label', `Envelope ${i + 1} of ${JAR_DRAW}`);
      el.innerHTML = `<span class="jenv-lift"><span class="jenv-flip">
          <span class="jenv-face jenv-front">
            <span class="jenv-flap"></span>
            <span class="jenv-slip"></span>
            <span class="jenv-twine"></span><span class="jenv-bow"><b></b><b></b></span>
          </span>
          <span class="jenv-face jenv-back"><img alt=""><span class="jenv-peek"></span></span>
        </span></span>`;
      const img = el.querySelector('.jenv-back img');
      if (card.image) img.src = card.image; else img.remove();
      el.querySelector('.jenv-peek').textContent = fmt(card.title || paras(card.text)[0] || '').slice(0, 42);
      el.dataset.card = ci;
      placeEnv(el, slots[i]);
      jarStage.appendChild(el); JR.els.push(el);
      const dx = from.x - slots[i].x, dy = from.y - slots[i].y;
      el.animate([
        { transform: `translate(-50%,-50%) translate(${dx}px, ${dy}px) rotate(${rand(-40, 40)}deg) scale(.12)`, opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: `translate(-50%,-50%) translate(${dx * 0.3}px, ${dy * 0.3 - 90}px) rotate(${slots[i].r * -2}deg) scale(.8)`, offset: 0.6 },
        { transform: `translate(-50%,-50%) rotate(${slots[i].r}deg)`, opacity: 1 },
      ], { duration: reduceMotion ? 1 : 1000, delay: reduceMotion ? 0 : 500 + i * 170, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'backwards' });
      setTimeout(() => { const m = jarEnvs[jarEnvs.length - 1 - i]; if (m && JR.mode !== 'idle') m.visible = false; }, reduceMotion ? 0 : 500 + i * 170);
      el.addEventListener('click', () => chooseEnv(el));
    });
    setTimeout(() => { if (JR.els[0] && JR.mode === 'pick') JR.els[0].focus({ preventScroll: true }); }, reduceMotion ? 0 : 900);
  }

  function flyBack(el, delay) {                  // an envelope drops back into the jar
    const r = el.getBoundingClientRect(), to = jarMouthPx();
    const dx = to.x - (r.left + r.width / 2), dy = to.y - (r.top + r.height / 2);
    const rot = getComputedStyle(el).getPropertyValue('--r') || '0deg';
    const a = el.animate([
      { transform: `translate(-50%,-50%) rotate(${rot})`, opacity: 1 },
      { transform: `translate(-50%,-50%) translate(${dx * 0.35}px, ${dy * 0.35 - 70}px) rotate(${rand(-30, 30)}deg) scale(.7)`, opacity: 1, offset: 0.45 },
      { transform: `translate(-50%,-50%) translate(${dx}px, ${dy}px) rotate(${rand(-60, 60)}deg) scale(.1)`, opacity: 0 },
    ], { duration: reduceMotion ? 1 : 900, delay: reduceMotion ? 0 : delay, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
    a.onfinish = () => {
      el.remove();
      const m = jarEnvs.find(e => !e.visible); if (m) m.visible = true;
    };
  }

  function chooseEnv(chosen) {
    if (JR.mode !== 'pick') return;
    JR.mode = 'reveal'; blip(1);
    jarUI.classList.add('chosen');
    const others = JR.els.filter(el => el !== chosen);
    others.forEach((el, i) => { el.disabled = true; el.style.setProperty('--d', (i * 0.09) + 's'); el.classList.add('revealed'); });
    others.forEach((el, i) => flyBack(el, 1250 + i * 120));   // seen face-up first, then home to the jar
    chosen.disabled = true; chosen.classList.add('opening');
    setTimeout(() => openJarCard(chosen), reduceMotion ? 0 : 1100);
  }

  function openJarCard(fromEl) {
    if (JR.mode !== 'reveal') return;           // closed in the meantime
    const card = JAR_CFG.cards[+fromEl.dataset.card] || {};
    const img = jarCard.querySelector('.jar-card-img');
    if (card.image) { img.src = card.image; img.alt = card.imageAlt || ''; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }
    const title = jarCard.querySelector('.jar-card-title');
    title.textContent = fmt(card.title || ''); title.hidden = !card.title;
    const box = jarCard.querySelector('.jar-card-text'); box.innerHTML = '';
    for (const t of paras(card.text)) { const p = document.createElement('p'); p.textContent = fmt(t); box.appendChild(p); }
    jarCard.classList.remove('ready');
    jarCard.hidden = false; jarCard.scrollTop = 0;
    // FLIP: grow from the envelope's rectangle to the whole screen
    const r = fromEl.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    const sx = r.width / vw, sy = r.height / vh, dx = r.left + r.width / 2 - vw / 2, dy = r.top + r.height / 2 - vh / 2;
    jarCard.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: '40px', opacity: 0.4 },
      { opacity: 1, offset: 0.3 },
      { transform: 'none', borderRadius: '0px', opacity: 1 },
    ], { duration: reduceMotion ? 1 : 850, easing: 'cubic-bezier(.2,.8,.2,1)' });
    fromEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduceMotion ? 1 : 350, fill: 'forwards' });
    setTimeout(() => {
      if (JR.mode !== 'reveal') return;
      jarCard.classList.add('ready'); JR.mode = 'card';
      startCardGlow();
      jarCardX.focus({ preventScroll: true });
      fromEl.remove(); JR.els = [];
    }, reduceMotion ? 0 : 650);
  }

  /* ---------- clover glow around the open card ---------- */
  // An SVG overlay fixed to the card's edge (pointer-events: none, below the close button).
  // Comet trails = stacked translucent strokes on one dashed path; the dash pattern repeats
  // every 500 of pathLength=1000 and the animation moves exactly 1000, so the loop is seamless.
  // Motes ride the same path with SMIL <animateMotion>, also endlessly.
  const cardGlow = jarCard.querySelector('.jc-glow');
  let glowOn = false, glowOff = 0;
  const LEAF = 'M0 0C-1.2-1.4-3.6-1.6-3.6-3.6C-3.6-5-2.2-5.9-1-5.3C-.4-5-.1-4.6 0-4.2C.1-4.6.4-5 1-5.3C2.2-5.9 3.6-5 3.6-3.6C3.6-1.6 1.2-1.4 0 0Z';
  function buildCardGlow() {
    const w = innerWidth, h = innerHeight;                   // the open card always fills the screen (it may still be mid-grow right now)
    const b = parseFloat(getComputedStyle(jarCard).borderTopWidth) || 12;
    const i = b + 1, r = Math.min(22, b * 1.6);                 // follows the seam between kraft border and paper
    const d = `M${i + r} ${i}H${w - i - r}A${r} ${r} 0 0 1 ${w - i} ${i + r}V${h - i - r}A${r} ${r} 0 0 1 ${w - i - r} ${h - i}` +
              `H${i + r}A${r} ${r} 0 0 1 ${i} ${h - i - r}V${i + r}A${r} ${r} 0 0 1 ${i + r} ${i}Z`;
    const trail = c => `<path class="jc-t ${c}" d="${d}" pathLength="1000"/>`;
    const ride = (dur, begin, body, k) => `<g class="jc-mote" style="--k:${k}"><animateMotion dur="${dur}s" begin="-${begin}s" repeatCount="indefinite"><mpath href="#jcPath"/></animateMotion><g class="jc-bob"><g class="jc-spin">${body}</g></g></g>`;
    const clover = `<g class="jc-clover">${[0, 90, 180, 270].map(a => `<path d="${LEAF}" transform="rotate(${a})"/>`).join('')}<circle r="1.1" fill="#fff4cf"/></g>`;
    const spark = '<path class="jc-spark" d="M0-5L1.2-1.2 5 0 1.2 1.2 0 5-1.2 1.2-5 0-1.2-1.2Z"/>';
    cardGlow.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <defs><path id="jcPath" d="${d}"/></defs>
      <path class="jc-base" d="${d}"/>
      ${trail('jc-wide')}${trail('jc-mid')}${trail('jc-core')}${trail('jc-head')}
      ${reduceMotion ? '' : [
        ride(34, 2, clover, 0), ride(34, 13.5, clover, 1), ride(34, 25, clover, 2),
        ride(23, 4, spark, 3), ride(23, 9.7, spark, 4), ride(23, 15.4, spark, 5), ride(23, 21, spark, 6),
      ].join('')}
    </svg>`;
  }
  function startCardGlow() {
    clearTimeout(glowOff);
    glowOn = true; buildCardGlow();
    void cardGlow.offsetWidth; cardGlow.classList.add('on');
  }
  function stopCardGlow() {
    if (!glowOn) return;
    glowOn = false; cardGlow.classList.remove('on');
    glowOff = setTimeout(() => { cardGlow.innerHTML = ''; }, 600);    // fully torn down once faded
  }

  function closeJar() {
    if (JR.mode === 'idle' || JR.mode === 'closing') return;
    const wasZooming = JR.mode === 'zoom';
    JR.mode = 'closing';
    stopCardGlow();
    if (!jarCard.hidden) {
      jarCard.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96) translateY(14px)' }],
        { duration: reduceMotion ? 1 : 380, easing: 'ease-in', fill: 'forwards' })
        .onfinish = () => { jarCard.hidden = true; jarCard.getAnimations().forEach(a => a.cancel()); };
    }
    [...jarStage.querySelectorAll('.jenv')].forEach((el, i) => { el.disabled = true; if (!el.classList.contains('opening')) flyBack(el, i * 80); });
    jarUI.classList.remove('on');
    setTimeout(() => {
      jarUI.hidden = true; jarUI.classList.remove('chosen'); jarStage.innerHTML = ''; JR.els = [];
      jarEnvs.forEach(m => { m.visible = true; });
      JR.goal = 0;                                // camera glides back once the veil has lifted
    }, wasZooming || reduceMotion ? 0 : 650);
    if (JR.last && JR.last.focus) JR.last.focus({ preventScroll: true });
  }
  jarX.addEventListener('click', closeJar);
  jarCardX.addEventListener('click', closeJar);
  document.addEventListener('keydown', e => {
    if (JR.mode === 'idle') return;
    if (e.key === 'Escape') closeJar();
  });

  // per-frame: hover glow, shake, zoom progress. Returns nothing; the camera block reads JR.
  function updateJar(dt, t) {
    jarHoverK += ((jarHover && JR.mode === 'idle' ? 1 : 0) - jarHoverK) * Math.min(1, dt * 8);
    const glint = reduceMotion ? 0 : Math.pow(Math.max(0, Math.sin(t * 0.7)), 24) * 0.35;   // a soft "I'm clickable" shimmer now and then
    glassMat.uniforms.uHover.value = Math.max(jarHoverK, glint * (JR.mode === 'idle' ? 1 : 0));
    jar.scale.setScalar(JAR_SCALE * (1 + jarHoverK * 0.045));
    // shake: a gentle rumble that swells and fades
    let env = 0;
    if (JR.shakeT < JR.shakeDur) { JR.shakeT += dt; env = Math.pow(Math.sin(Math.PI * Math.min(1, JR.shakeT / JR.shakeDur)), 0.8); }
    JR.shake = env;
    jarBody.rotation.z = (Math.sin(t * 17) * 0.6 + Math.sin(t * 26 + 1) * 0.4) * 0.05 * env + Math.sin(t * 3) * 0.02 * jarHoverK;
    jarBody.rotation.x = Math.sin(t * 13 + 2) * 0.03 * env;
    jarEnvs.forEach((m, i) => {
      m.position.y = m.userData.base.y + Math.abs(Math.sin(t * 19 + i * 1.7)) * 0.02 * env + Math.sin(t * 2.4 + i) * 0.004 * jarHoverK;
    });
    // zoom progress
    const dz = JR.goal - JR.p;
    JR.p += Math.sign(dz) * Math.min(Math.abs(dz), dt / (JR.goal ? jarZoomDur : jarZoomDur * 0.8));
    if (JR.mode === 'zoom' && JR.p > 0.82) showJarOverlay();
    if (JR.mode === 'closing' && JR.goal === 0 && JR.p <= 0) JR.mode = 'idle';
  }

  /* ---------- mailbox animation: letters burst out, one postcard stays ---------- */
  /* ---------- 3D letter storm: blast -> race -> rain & pile up -> one main letter ---------- */
  scene.add(camera);                               // lets objects parented to the camera render
  const stormGrp = new THREE.Group(); stormGrp.visible = false; stormGrp.position.z = -7; camera.add(stormGrp);
  const ST = { D: 7, BLAST: 0.9, PILE0: 0.6, FILL: 1.3, TR: 2.9, END: 3.95, mesh: null, items: [], t: 0, vw: 1, vh: 1, L: 1, dim: 0 };
  const envCanvas = (w, h, folds) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), lw = Math.max(4, w * 0.024);
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8fa6c4'; g.lineWidth = lw; g.lineJoin = 'round'; g.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
    g.beginPath();
    if (folds !== 'main') { g.moveTo(lw / 2, lw / 2); g.lineTo(w / 2, h * 0.58); g.lineTo(w - lw / 2, lw / 2); }
    g.moveTo(lw / 2, h - lw / 2); g.lineTo(w * 0.4, h * 0.5); g.moveTo(w - lw / 2, h - lw / 2); g.lineTo(w * 0.6, h * 0.5);
    g.stroke();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  };
  const stEmis = 0x3c3c3c;
  const stFace = new THREE.MeshLambertMaterial({ map: envCanvas(256, 176), emissive: stEmis });
  const stSide = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: stEmis });
  const stGeo = new THREE.BoxGeometry(1, 0.69, 0.08);
  const ST_COLORS = [0xffffff, 0xffffff, 0xb9d9ff, 0xffc2cc, 0xc9e8b4, 0xfbdca0, 0xd4c6ff, 0xf7b690].map(c => new THREE.Color(c));
  const stM = new THREE.Matrix4(), stQ = new THREE.Quaternion(), stE = new THREE.Euler(), stP = new THREE.Vector3(), stS = new THREE.Vector3();
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const eBack = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  // the one main letter that gets revealed
  const mainEnv = new THREE.Group(); mainEnv.visible = false; camera.add(mainEnv);
  const mainFlapPivot = new THREE.Group();
  {
    const face = new THREE.MeshLambertMaterial({ map: envCanvas(512, 353, 'main'), emissive: stEmis });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 0.69, 0.05), [stSide, stSide, stSide, stSide, face, face]);
    const tri = new THREE.Shape(); tri.moveTo(-0.5, 0); tri.lineTo(0.5, 0); tri.lineTo(0, -0.42); tri.closePath();
    const flap = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshLambertMaterial({ color: 0xf1e6cc, emissive: stEmis, side: THREE.DoubleSide }));
    flap.position.z = 0.03;
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 28), new THREE.MeshLambertMaterial({ color: 0x4b7a45, emissive: 0x1d3a1a }));
    seal.rotation.x = Math.PI / 2; seal.position.set(0, -0.31, 0.045);
    mainFlapPivot.position.y = 0.345; mainFlapPivot.add(flap, seal);
    mainEnv.add(body, mainFlapPivot);
  }
  const mainDist = 4.8;
  let mainW = 1;

  function startStorm(ndcX, ndcY) {
    const vh = 2 * ST.D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), vw = vh * camera.aspect;
    const L = vw > vh ? Math.max(vw / 12, vh / 8.5) : vw / 8;
    ST.vw = vw; ST.vh = vh; ST.L = L; ST.t = 0; ST.dim = Math.hypot(vw, vh);
    const items = [];
    const ox = ndcX * vw / 2, oy = ndcY * vh / 2;
    for (let i = 0; i < 150; i++) {                // blast: full speed, bouncing around the screen
      const a = rand(0, Math.PI * 2), sp = vw * rand(0.9, 2.1);
      items.push({ k: 0, x: ox, y: oy, z: rand(-0.2, 0.5), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + vh * 0.4,
        rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), vrx: rand(-14, 14), vry: rand(-14, 14), vrz: rand(-14, 14),
        sc: L * rand(0.8, 1.15), ph: rand(0, 6.28), d: rand(0, 0.05), col: pick(ST_COLORS) });
    }
    const cw = L * 0.52, chh = L * 0.69 * 0.4;     // dense grid so the screen ends up completely covered
    const cols = Math.ceil(vw / cw) + 2, rows = Math.ceil(vh / chh) + 2;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u = r / (rows - 1);
      items.push({ k: 1, tx: -vw / 2 + (c - 0.5 + rand(-0.35, 0.35)) * cw, ty: -vh / 2 + (r - 0.5) * chh + rand(-0.2, 0.2) * chh,
        tz: u * 0.9 + rand(0, 0.35), trx: rand(-0.3, 0.3), try: rand(-0.3, 0.3), trz: rand(-0.7, 0.7),
        spin: rand(-7, 7), sway: rand(0.2, 0.7) * L, ph: rand(0, 6.28), sc: L * rand(0.85, 1.1),
        t0: ST.PILE0 + u * ST.FILL + rand(0, 0.25), fall: rand(0.55, 0.8), col: pick(ST_COLORS) });
    }
    if (ST.mesh) { stormGrp.remove(ST.mesh); ST.mesh.dispose(); }
    const mesh = new THREE.InstancedMesh(stGeo, [stSide, stSide, stSide, stSide, stFace, stFace], items.length);
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    items.forEach((it, i) => mesh.setColorAt(i, it.col));
    mesh.instanceColor.needsUpdate = true;
    stormGrp.add(mesh); ST.mesh = mesh; ST.items = items; stormGrp.visible = true;
    const vhM = 2 * mainDist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    mainW = Math.min(vhM * camera.aspect * 0.62, vhM * 0.5 * 1.45);
    mainEnv.position.set(0, 0, -mainDist); mainEnv.rotation.set(0.08, -0.12, -0.05);
    mainFlapPivot.rotation.x = 0; mainEnv.scale.setScalar(0.001);
  }
  function put(i, x, y, z, rx, ry, rz, sc) {
    stE.set(rx, ry, rz); stQ.setFromEuler(stE); stP.set(x, y, z); stS.setScalar(Math.max(0.0001, sc));
    stM.compose(stP, stQ, stS); ST.mesh.setMatrixAt(i, stM);
  }
  function stormUpdate(dt) {
    const t = ST.t, { vw, vh, L } = ST, hw = vw / 2 - L * 0.45, hh = vh / 2 - L * 0.3;
    const G = vh * 2.4, floor = -vh / 2 + L * 0.15;
    for (let i = 0; i < ST.items.length; i++) {
      const it = ST.items[i];
      let x, y, z, rx, ry, rz, sc;
      if (it.k === 0) {
        if (t > it.d) {
          if (t < ST.BLAST) {
            it.x += it.vx * dt; it.y += it.vy * dt;
            const ang = dt * 2.2; const cx = Math.cos(ang), sx = Math.sin(ang);   // curl so they swirl around
            const nvx = it.vx * cx - it.vy * sx, nvy = it.vx * sx + it.vy * cx; it.vx = nvx; it.vy = nvy;
            if (it.x > hw) { it.x = hw; it.vx = -Math.abs(it.vx); } else if (it.x < -hw) { it.x = -hw; it.vx = Math.abs(it.vx); }
            if (it.y > hh) { it.y = hh; it.vy = -Math.abs(it.vy); } else if (it.y < -hh) { it.y = -hh; it.vy = Math.abs(it.vy); }
          } else {
            it.vy -= G * dt; it.vx *= Math.pow(0.4, dt); it.x += it.vx * dt; it.y += it.vy * dt;
            if (it.x > hw) { it.x = hw; it.vx *= -0.4; } else if (it.x < -hw) { it.x = -hw; it.vx *= -0.4; }
            if (it.y < floor) { it.y = floor; it.vy = Math.abs(it.vy) * 0.3; it.vrx *= 0.5; it.vry *= 0.5; it.vrz *= 0.5; }
          }
          it.rx += it.vrx * dt; it.ry += it.vry * dt; it.rz += it.vrz * dt;
        }
        x = it.x; y = it.y; z = it.z + Math.sin(t * 6 + it.ph) * 0.25; rx = it.rx; ry = it.ry; rz = it.rz;
        sc = it.sc * eBack(clamp01((t - it.d) / 0.12));
        if (t < it.d) sc = 0;
      } else {
        const k = (t - it.t0) / it.fall;
        if (k <= 0) { put(i, 0, 0, 0, 0, 0, 0, 0); continue; }
        const f = clamp01(k), e = Math.pow(f, 1.7), top = vh / 2 + L * 1.2;
        y = top + (it.ty - top) * e;
        const bounce = k > 1 ? Math.exp(-(k - 1) * 9) * Math.sin((k - 1) * 22) * L * 0.07 : 0;
        y += bounce;
        x = it.tx + Math.sin(f * 9 + it.ph) * it.sway * (1 - f);
        z = it.tz; const left = 1 - e;
        rx = it.trx + left * it.spin * 0.9; ry = it.try + left * it.spin * 0.6; rz = it.trz + left * it.spin * 0.4;
        sc = it.sc;
      }
      if (t > ST.TR) {                                 // reveal: everything is blown away from the centre
        const dist = Math.hypot(x, y), delay = Math.min(0.35, dist / (ST.dim / 2) * 0.35);
        const u = clamp01((t - ST.TR - delay) / 0.5), dx = dist > 0.01 ? x / dist : 1, dy = dist > 0.01 ? y / dist : 0;
        const o = u * u * ST.dim * 0.9;
        x += dx * o; y += dy * o; z += u * 1.5; rx += u * 5; rz += u * 3; sc *= 1 - u * 0.85;
      }
      put(i, x, y, z, rx, ry, rz, sc);
    }
    ST.mesh.instanceMatrix.needsUpdate = true;
  }
  function endStorm() {
    stormGrp.visible = false; mainEnv.visible = false;
    if (ST.mesh) { stormGrp.remove(ST.mesh); ST.mesh.dispose(); ST.mesh = null; }
  }
  const heroCard = new THREE.Mesh(pcMesh.geometry, pcMesh.material);   // the one postcard that stays
  heroCard.visible = false; heroCard.castShadow = false; scene.add(heroCard);
  const fx = { phase: 'idle', t: 0, then: null, toScale: 1 };
  let mbX = 0, mbV = 0, flagWig = 0;
  const RETURN_T = 0.8;
  const eOut = x => 1 - Math.pow(1 - x, 3), eIn = x => x * x * x;
  const fwd = new THREE.Vector3(), slotV = new THREE.Vector3(), heroTo = new THREE.Vector3();
  const spinQ = new THREE.Quaternion(), mouthQ = new THREE.Quaternion(), UPY = new THREE.Vector3(0, 1, 0);
  const slotWorld = out => mailbox.localToWorld(out.set(0, MB_Y + 0.43, MB_D - 0.05));
  function heroTarget() {                          // a spot in front of the camera, sized to fit any screen
    camera.getWorldDirection(fwd);
    heroTo.copy(camera.position).addScaledVector(fwd, 3.4);
    const viewH = 2 * 3.4 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    fx.toScale = Math.min(1, (viewH * camera.aspect * 0.78) / 1.65);
  }

  function openPostcardFx() {
    if (!postcardUI || !pcEl.hidden || fx.phase !== 'idle' || zoomId) return;
    if (reduceMotion) { openPostcard(); return; }
    pop(false); blip(0); hint.classList.add('hide'); startWave(2.2);
    fx.phase = 'fire'; fx.t = 0;
    mbV += 4; flagWig = 1;
    slotWorld(slotV);
    mouthQ.setFromAxisAngle(UPY, mailbox.rotation.y);
    camera.updateMatrixWorld();
    const sp = slotV.clone().project(camera);
    startStorm(sp.x, sp.y);
    heroCard.visible = false;
    fx.then = openPostcard;
    pcMesh.visible = false;                         // the postcard "leaves" the mailbox
  }
  function startReturn() {
    if (fx.phase !== 'open') return;
    fx.phase = 'return'; fx.t = 0;
    heroTarget(); heroCard.visible = true; heroCard.position.copy(heroTo); heroCard.scale.setScalar(fx.toScale);
    camera.getWorldQuaternion(heroCard.quaternion);
  }
  function updateMailbox(dt, t) {
    // hover + click squash
    pcHover = pcHover && !dragging;
    mbV += (-140 * mbX - 9 * mbV) * dt; mbX += mbV * dt;
    const base = mbBase * (pcHover ? 1.05 : 1);
    mailbox.scale.x += (base * (1 + mbX * 0.05) - mailbox.scale.x) * Math.min(1, dt * 10);
    mailbox.scale.z = mailbox.scale.x;
    mailbox.scale.y += (base * (1 - mbX * 0.1) - mailbox.scale.y) * Math.min(1, dt * 10);
    // flag: up while there is unread mail, wiggles on click / hover
    flagWig *= Math.exp(-dt * 2.6);
    const hoverWig = pcHover ? 0.12 : 0;
    mbFlag.rotation.z += ((mailUnread ? 0 : -1.25) - mbFlag.rotation.z) * Math.min(1, dt * 5);
    mbFlag.rotation.z += Math.sin(t * 22) * (flagWig * 0.25 + hoverWig * 0.4) * dt * 6;

    if (fx.phase === 'fire') {
      fx.t += dt; ST.t = fx.t;
      camera.updateMatrixWorld();
      stormUpdate(dt);
      // the one main letter: pops in, opens, and the postcard rises out of it
      const pp = clamp01((fx.t - (ST.TR - 0.3)) / 0.4);
      mainEnv.visible = pp > 0;
      const gone = clamp01((fx.t - (ST.TR + 0.8)) / 0.3);      // tucks away once the postcard has left it
      if (pp > 0) mainEnv.scale.setScalar(Math.max(0.001, mainW * eBack(pp) * (1 - eIn(gone))));
      mainFlapPivot.rotation.x = eOut(clamp01((fx.t - (ST.TR + 0.05)) / 0.45)) * (Math.PI - 0.12);
      const hk = clamp01((fx.t - (ST.TR + 0.35)) / 0.7);
      if (hk > 0) {
        const e = eOut(hk);
        heroTarget();
        heroCard.visible = true;
        const s0 = 0.62 * mainW / 1.65;
        stP.set(0, 0, -mainDist); camera.localToWorld(stP);
        heroCard.position.lerpVectors(stP, heroTo, e);
        heroCard.scale.setScalar(s0 + (fx.toScale - s0) * e);
        camera.getWorldQuaternion(heroCard.quaternion);
        heroCard.quaternion.multiply(spinQ.setFromAxisAngle(UPY, (1 - e) * 0.5));
      }
      if (fx.t >= ST.END) {
        fx.phase = 'open';
        const go = fx.then; fx.then = null; if (go) go();
        setTimeout(() => { if (fx.phase === 'open') { heroCard.visible = false; } endStorm(); }, 380);
      }
    } else if (fx.phase === 'return') {
      fx.t += dt;
      const k = Math.min(1, fx.t / RETURN_T), e = eIn(k);
      slotWorld(slotV);
      heroCard.position.lerpVectors(heroTo, slotV, e);
      heroCard.position.y += Math.sin(Math.PI * k) * 0.9;
      heroCard.scale.setScalar(fx.toScale + (0.3 - fx.toScale) * e);
      camera.getWorldQuaternion(spinQ);
      mouthQ.setFromAxisAngle(UPY, mailbox.rotation.y);
      heroCard.quaternion.copy(spinQ).slerp(mouthQ, e);
      if (k >= 1) {
        fx.phase = 'idle'; heroCard.visible = false; pcMesh.visible = true;
        mbV += 3; flagWig = 0.6; blip(1);
      }
    }
  }

  /* touchpad / wheel scrolling for the message areas (3D-transformed cards can swallow native wheel scrolling) */
  document.querySelectorAll('.pc-msg, .leaf-in').forEach(el => {
    el.tabIndex = 0;
    el.addEventListener('wheel', e => {
      if (e.ctrlKey || el.scrollHeight <= el.clientHeight + 1) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * el.clientHeight : e.deltaY;
      const max = el.scrollHeight - el.clientHeight, before = el.scrollTop;
      el.scrollTop = Math.min(max, Math.max(0, before + dy));
      e.preventDefault(); e.stopPropagation();
    }, { passive: false });
  });

  // greet once the scene is up: wave + a bubble that goes away GREET.seconds after the visitor arrived
  const GREET = Object.assign({ text: 'Hi! How are you today?', seconds: 15 }, N.greeting || {});
  // ===== DEFAULT: WAVING START (active again: the koala sits and waves; the dance is commented out, see DEFAULT: DANCING) =====
  setTimeout(() => startWave(2.6), 1600);
  // ===== DEFAULT: WAVING END =====
  if (GREET.text) setTimeout(() => {
    if (bubbleOn || !pcEl.hidden || zoomId) return;
    say(fmt(GREET.text), null, { ms: Math.max(1500, GREET.seconds * 1000 - 1700), cta: 'click to wave back' });
  }, 1700);
  if (location.hash === '#demo') setTimeout(() => { react(); startWave(8); }, 1800);
  if (location.hash === '#postcard') setTimeout(openPostcard, 1000);
  if (location.hash === '#mailbox') setTimeout(openPostcardFx, 1000);
  { const bm = location.hash.match(/^#branch-(\w+)/); if (bm && branchObjs[bm[1]]) setTimeout(() => openBranch(bm[1]), 1200); }
  if (location.hash === '#postcard-back') setTimeout(() => { openPostcard(); flipCard(true); }, 1000);

  // keyboard accessibility: Enter/Space boops
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', e => {
    if (e.key === 'm' || e.key === 'M') { openPostcardFx(); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      boop(true, head.getWorldPosition(new THREE.Vector3()));
      react();
    }
  });

  /* ---------- resize ---------- */
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const dist = Math.max(12.5, 3.9 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    camera.userData.dist = dist;
    camera.userData.halfW = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    // side 2: far enough back that the box ... picnic ... roses span fits across the screen, then the smallest slide left
    const tanW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const RIGHTS = [[CAM.SIDE2_RIGHT, CAM.SIDE2_RIGHT_Z], [CAM.SIDE2_ROSES, CAM.SIDE2_ROSES_Z]];
    const fitDist = Math.max(...RIGHTS.map(([r, rz]) => ((r - CAM.SIDE2_LEFT) / tanW + CAM.SIDE2_LEFT_Z + rz) / 2));
    const backDist = Math.max(dist + CAM.BACK_ZOOM * Math.min(1, camera.aspect), fitDist);
    camera.userData.backDist = backDist;
    camera.userData.backX = THREE.MathUtils.clamp(camTarget.x,
      Math.max(...RIGHTS.map(([r, rz]) => r - (backDist - rz) * tanW)), CAM.SIDE2_LEFT + (backDist - CAM.SIDE2_LEFT_Z) * tanW) - camTarget.x;
    camera.userData.backY = CAM.SIDE2_PORTRAIT_RAISE * THREE.MathUtils.clamp((0.9 - camera.aspect) / 0.45, 0, 1);   // tall screens: centre the island
    placeMailbox();
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- meadow backdrop + sky that follows the time of day in Jakarta (Asia/Jakarta, WIB) ----------
     The sky gradient is painted on the hero behind the canvas (so the giant name stays between sky and scene)
     and its horizon line is moved to where the 3D horizon falls each frame. The rolling hills and valley live in
     `world`, so they turn with a swipe; sun, moon, clouds, birds, balloon and stars are placed by screen position
     (above the horizon) so they stay in frame on any screen shape. Nothing here casts shadows.
     States: morning 06:00-10:59, afternoon 11:00-16:59, evening 17:00-18:00, night 18:01-05:59.
     Debug: ?time=morning|afternoon|evening|night, or KOALA_TIME.set('night') / KOALA_TIME.set(null) in the console.
     ?time=newyear (or KOALA_TIME.set('newyear')) shows the night sky with the New Year's fireworks (see Fireworks). */
  const Sky = (() => {
    const STATES = ['morning', 'afternoon', 'evening', 'night'];
    const BLEND_S = 4;                 // seconds to cross-fade when the time of day changes
    const RECHECK_MS = 30000;          // how often the Jakarta clock is read again
    const PAL = {
      //           sky top     upper       lower      horizon    haze (fog / below horizon)
      morning:   { top: 0x8cc4ee, mid: 0xbcdcf1, low: 0xfbe3cc, hor: 0xffd8b4, haze: 0xf2dcc6, giant: 'rgba(150,118,108,.15)',
                   hemiSky: 0xfff0e0, hemiGround: 0xb9d6a0, hemiI: 0.56, sun: 0xffe2bf, sunI: 0.66, rim: 0xffe0c4, rimI: 0.42,
                   cloud: 0xfff4ec, cloudE: 0x8a6a5c },
      afternoon: { top: 0x4f9fe6, mid: 0x86c1f0, low: 0xc6e3f7, hor: 0xecf6fb, haze: 0xdcebf0, giant: 'rgba(255,255,255,.24)',
                   hemiSky: 0xffffff, hemiGround: 0xb9d6a0, hemiI: 0.58, sun: 0xfff6e6, sunI: 0.70, rim: 0xd6ebff, rimI: 0.5,
                   cloud: 0xffffff, cloudE: 0x7c8a9c },
      evening:   { top: 0x5a4c92, mid: 0xbb6a98, low: 0xf08868, hor: 0xffc068, haze: 0xeea47a, giant: 'rgba(255,228,206,.18)',
                   hemiSky: 0xffd6c2, hemiGround: 0xb0b888, hemiI: 0.46, sun: 0xffb46e, sunI: 0.80, rim: 0xff9450, rimI: 0.95,
                   cloud: 0xffc9a4, cloudE: 0xb05a5a },
      night:     { top: 0x0c1332, mid: 0x18234f, low: 0x2c386a, hor: 0x4a5386, haze: 0x2b345e, giant: 'rgba(205,214,255,.10)',
                   hemiSky: 0x9fb2ec, hemiGround: 0x45566a, hemiI: 0.52, sun: 0xbcccff, sunI: 0.36, rim: 0x8fa8ff, rimI: 0.5,
                   cloud: 0x5a6692, cloudE: 0x1c2446 },
    };
    // where the sun sits per state: ndc x, height as a fraction of horizon -> top edge, size as a fraction of screen height
    const SUN = {
      morning:   { x: 0.80,  f: 0.40, s: 0.078, core: 0xffe2a0, glow: 0xffb070, on: 1 },
      afternoon: { x: -0.80, f: 0.84, s: 0.068, core: 0xfffbe8, glow: 0xfff0b8, on: 1 },
      evening:   { x: 0.78,  f: 0.24, s: 0.140, core: 0xffb347, glow: 0xff7a3c, on: 1 },
      night:     { x: 0.78,  f: -0.3, s: 0.10,   core: 0xffb347, glow: 0xff7a3c, on: 0 },
    };
    const MOON = { x: 0.80, f: 0.70, s: 0.085 };

    /* ----- clock ----- */
    let fmtJ = null;
    try { fmtJ = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { fmtJ = null; }
    function jakartaMinutes() {
      if (fmtJ) {
        let h = 0, m = 0;
        for (const p of fmtJ.formatToParts(new Date())) { if (p.type === 'hour') h = +p.value; else if (p.type === 'minute') m = +p.value; }
        return (h % 24) * 60 + m;
      }
      return Math.floor((Date.now() / 60000 + 7 * 60) % 1440);   // fallback: WIB is UTC+7, no daylight saving
    }
    function stateAt(min) {
      if (min >= 6 * 60 && min < 11 * 60) return 'morning';
      if (min >= 11 * 60 && min < 17 * 60) return 'afternoon';
      if (min >= 17 * 60 && min <= 18 * 60) return 'evening';
      return 'night';
    }
    const q = new URLSearchParams(location.search).get('time');
    let forcedNY = q === 'newyear';                                // preview: night sky + fireworks at any hour
    let forced = STATES.includes(q) ? q : (forcedNY ? 'night' : null);
    let nowMin = jakartaMinutes();                                 // Jakarta clock, minutes since midnight (read every RECHECK_MS)
    let current = forced || stateAt(nowMin);
    const w = STATES.map(s => (s === current ? 1 : 0));          // blend weights, eased towards the current state
    function recheck() { nowMin = jakartaMinutes(); current = forced || stateAt(nowMin); }
    setInterval(recheck, RECHECK_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
    window.KOALA_TIME = {
      set(name) { forcedNY = name === 'newyear'; forced = STATES.includes(name) ? name : (forcedNY ? 'night' : null); recheck(); return current; },
      get state() { return current; },
      get jakarta() { const m = jakartaMinutes(); return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; },
    };

    /* ----- shared bits ----- */
    const col = {};                                                 // palette fields as THREE.Color, per state
    for (const s of STATES) {
      col[s] = {};
      for (const k in PAL[s]) if (typeof PAL[s][k] === 'number' && !/I$/.test(k)) col[s][k] = new THREE.Color(PAL[s][k]);
      col[s].sunCore = new THREE.Color(SUN[s].core); col[s].sunGlow = new THREE.Color(SUN[s].glow);
    }
    const mixC = (key, out) => {
      out.setRGB(0, 0, 0);
      STATES.forEach((s, i) => { if (w[i]) { const c = col[s][key]; out.r += c.r * w[i]; out.g += c.g * w[i]; out.b += c.b * w[i]; } });
      return out;
    };
    const mixN = (get) => STATES.reduce((a, s, i) => a + get(s) * w[i], 0);

    function glowTexture() {
      const s = 128, c = document.createElement('canvas');
      c.width = c.height = s;
      const g = c.getContext('2d');
      const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)');
      r.addColorStop(0.6, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, s, s);
      return new THREE.CanvasTexture(c);
    }
    const glowTex = glowTexture();
    const glowSprite = (color, opacity) => new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }));

    // the whole meadow (hills, haze, sky objects) is laid out at this scale: the side-2 phone camera sits up to ~51 back
    const MS = 1.45;
    /* ----- fog: only reaches the far meadow (the island is always nearer than FOG_NEAR, even on phones) ----- */
    const FOG_NEAR = 50 * MS, FOG_FAR = 240 * MS;
    scene.fog = new THREE.Fog(PAL[current].haze, FOG_NEAR, FOG_FAR);

    /* ----- valley floor + layered rolling hills (in `world`, so they turn with the view) ----- */
    const VALLEY_Y = -10.5 * MS;
    const meadow = new THREE.Group();
    world.add(meadow);
    const valley = new THREE.Mesh(new THREE.CircleGeometry(330 * MS, 64), new THREE.MeshLambertMaterial({ color: 0x8dba6e }));
    valley.rotation.x = -Math.PI / 2; valley.position.y = VALLEY_Y;
    meadow.add(valley);

    // periodic 1D noise round the ring (integer frequencies, so it closes up seamlessly)
    function ringNoise(seed) {
      const terms = [];
      let s = seed * 9301 + 49297;
      const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (const [k, a] of [[2, 0.5], [3, 0.35], [5, 0.25], [8, 0.16], [13, 0.1], [21, 0.06]]) terms.push([k, a, rnd() * Math.PI * 2]);
      const norm = terms.reduce((a, t) => a + t[1], 0);
      return th => terms.reduce((a, [k, amp, ph]) => a + amp * Math.sin(k * th + ph), 0) / norm;   // about -1..1
    }
    const HILLS = [
      { r0: 52,  r1: 84,  lo: -5, hi: 2.2, seed: 3, c: 0x8fc06c, top: 0xb4d488 },
      { r0: 74,  r1: 118, lo: -2, hi: 5.5, seed: 7, c: 0x86b670, top: 0xaacd8a },
      { r0: 104, r1: 158, lo: 1,  hi: 10,  seed: 11, c: 0x8db488, top: 0xa9c99c },
      { r0: 146, r1: 220, lo: 5,  hi: 18,  seed: 17, c: 0x9db8a6, top: 0xb4cdb8 },
    ];
    const hillMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const ridgeAt = [];                                             // per ring: (theta, t) -> height, for placing trees
    HILLS.forEach(H => { H.r0 *= MS; H.r1 *= MS; H.lo *= MS; H.hi *= MS; });   // listed at scale 1
    HILLS.forEach((H, hi) => {
      const SEG = 220, ROWS = 10, n = ringNoise(H.seed);
      const h = (th, t) => {
        const ridge = H.lo + (H.hi - H.lo) * (0.5 + 0.5 * n(th));
        const hump = Math.pow(Math.sin(Math.PI * t), 0.75);
        return VALLEY_Y + (ridge - VALLEY_Y) * hump;
      };
      ridgeAt.push((th, t) => h(th, t));
      const pos = [], cols = [], idx = [];
      const cBase = new THREE.Color(H.c), cTop = new THREE.Color(H.top), cc = new THREE.Color();
      for (let j = 0; j <= ROWS; j++) {
        const t = j / ROWS, r = H.r0 + (H.r1 - H.r0) * t;
        for (let i = 0; i <= SEG; i++) {
          const th = i / SEG * Math.PI * 2, y = h(th, t);
          pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
          const k = THREE.MathUtils.clamp((y - VALLEY_Y) / (H.hi - VALLEY_Y), 0, 1);
          cc.copy(cBase).lerp(cTop, k * k);
          cols.push(cc.r, cc.g, cc.b);
        }
      }
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < SEG; i++) {
        const a = j * (SEG + 1) + i, b = a + SEG + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, hillMat);
      m.renderOrder = -2 - hi;
      meadow.add(m);
    });
    // round little trees dotted over the two nearest hill rows
    {
      const N = 90, TREE = new THREE.InstancedMesh(sphereLo, new THREE.MeshLambertMaterial({ color: 0x5f9a52 }), N);
      const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
      let s = 4242;
      const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      let k = 0;
      while (k < N) {
        const ring = rnd() < 0.6 ? 0 : 1, H = HILLS[ring];
        const cx = rnd() * Math.PI * 2, group = 2 + (rnd() * 4 | 0);
        for (let g = 0; g < group && k < N; g++, k++) {
          const th = cx + (rnd() - 0.5) * 0.06, t = 0.25 + rnd() * 0.5, r = H.r0 + (H.r1 - H.r0) * t;
          const sz = (ring ? 1.1 : 0.8) * (0.8 + rnd() * 0.6) * MS;
          pv.set(Math.cos(th) * r, ridgeAt[ring](th, t) + sz * 0.35, Math.sin(th) * r);
          sv.set(sz, sz * (1.1 + rnd() * 0.4), sz);
          TREE.setMatrixAt(k, m4.compose(pv, qq, sv));
        }
      }
      TREE.instanceMatrix.needsUpdate = true;
      meadow.add(TREE);
    }

    /* ----- sky rig: objects placed by screen position every frame ----- */
    const rig = new THREE.Group();
    scene.add(rig);

    // sun: glowing core + halo + wide glow
    const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, fog: false });
    const sunG = new THREE.Group();
    const sunCore = new THREE.Mesh(sphereMid, sunCoreMat);
    const sunHalo = glowSprite(0xffffff, 0.75), sunWide = glowSprite(0xffffff, 0.4);
    sunHalo.scale.setScalar(2.9); sunWide.scale.setScalar(7.5);
    sunG.add(sunWide, sunHalo, sunCore);
    rig.add(sunG);

    // crescent moon (extruded) + soft glow
    const crescent = new THREE.Shape();
    for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + Math.PI * i / 24; crescent.lineTo(Math.cos(a), Math.sin(a)); }
    const RI = Math.sqrt(1.25), AI = Math.atan2(1, 0.5);
    for (let i = 1; i < 24; i++) { const a = AI - 2 * AI * i / 24; crescent.lineTo(-0.5 + RI * Math.cos(a), RI * Math.sin(a)); }
    const moonGeo = new THREE.ExtrudeGeometry(crescent, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3, curveSegments: 6 });
    moonGeo.center();
    const moonMat = new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffe39a, emissiveIntensity: 0.75, roughness: 0.6, transparent: true, fog: false });
    const moonG = new THREE.Group();
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    const moonGlow = glowSprite(0xdfe6ff, 0.55);
    moonGlow.scale.setScalar(4.6);
    moonG.add(moonGlow, moonMesh);
    rig.add(moonG);

    // stars: twinkling points drawn straight in screen space (behind everything), plus a few chunky 3D stars
    const STAR_N = 150;
    const sPos = new Float32Array(STAR_N * 3), sTw = new Float32Array(STAR_N * 3);
    for (let i = 0; i < STAR_N; i++) {
      sPos[i * 3] = Math.random() * 2.1 - 1.05; sPos[i * 3 + 1] = Math.random() * 2.1 - 1.05;
      sTw[i * 3] = Math.random() * 6.28; sTw[i * 3 + 1] = 0.6 + Math.random() * 2.2; sTw[i * 3 + 2] = 2 + Math.random() * Math.random() * 5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    starGeo.setAttribute('tw', new THREE.BufferAttribute(sTw, 3));
    const starMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uHor: { value: 0 }, uOpacity: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: `
        attribute vec3 tw; uniform float uTime, uHor, uOpacity, uPR; varying float vA;
        void main() {
          float k = 0.5 + 0.5 * sin(uTime * tw.y + tw.x);
          vA = uOpacity * (0.35 + 0.65 * k) * smoothstep(uHor + 0.03, uHor + 0.3, position.y);
          gl_Position = vec4(position.xy, 0.99999, 1.0);
          gl_PointSize = tw.z * uPR * (0.75 + 0.5 * k);
        }`,
      fragmentShader: `
        varying float vA;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float core = smoothstep(1.0, 0.0, length(p));
          float spark = max(0.0, 1.0 - abs(p.x) * 5.0) * max(0.0, 1.0 - abs(p.y)) + max(0.0, 1.0 - abs(p.y) * 5.0) * max(0.0, 1.0 - abs(p.x));
          gl_FragColor = vec4(1.0, 0.97, 0.88, vA * min(1.0, core * core + spark * 0.5));
        }`,
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false; stars.renderOrder = -10;
    scene.add(stars);
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i & 1 ? 0.45 : 1; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const star3Geo = new THREE.ExtrudeGeometry(starShape, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 1 });
    star3Geo.center();
    const star3Mat = new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, fog: false });
    const bigStars = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(star3Geo, star3Mat);
      m.userData = { x: -0.9 + 1.8 * (i + Math.random() * 0.7) / 9, f: 0.35 + Math.random() * 0.6, s: 0.011 + Math.random() * 0.008, ph: Math.random() * 6.28, sp: 0.7 + Math.random() * 1.6, spin: (Math.random() - 0.5) * 0.4 };
      rig.add(m); bigStars.push(m);
    }

    // clouds: puffy blob clusters, one shared tinted material
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x7c8a9c, transparent: true, fog: false });
    const clouds = [];
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const puffs = 5 + (Math.random() * 3 | 0);
      for (let p = 0; p < puffs; p++) {
        const u = p / (puffs - 1) - 0.5;
        const r = 0.28 + (1 - Math.abs(u) * 1.6) * 0.22 + Math.random() * 0.06;
        const m = new THREE.Mesh(sphereLo, cloudMat);
        m.scale.set(r * 1.25, r, r * 0.9);
        m.position.set(u * 1.7, r * 0.45 + Math.random() * 0.06, (Math.random() - 0.5) * 0.3);
        g.add(m);
      }
      const base = new THREE.Mesh(sphereLo, cloudMat);                 // flat-ish bottom
      base.scale.set(1.05, 0.2, 0.5); base.position.y = 0.12;
      g.add(base);
      g.userData = { x: -1.3 + i * 0.52 + Math.random() * 0.2, f: 0.3 + ((i * 0.37) % 1) * 0.55, s: 0.16 + Math.random() * 0.1, sp: 0.004 + Math.random() * 0.004 };
      rig.add(g); clouds.push(g);
    }

    // morning birds: a loose V that glides across, wings flapping now and then
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x4d4a58, transparent: true, side: THREE.DoubleSide, fog: false });
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.04); wingShape.quadraticCurveTo(0.45, 0.22, 1, 0.02); wingShape.quadraticCurveTo(0.5, 0.02, 0, -0.06);
    const wingGeo = new THREE.ShapeGeometry(wingShape, 6);
    const birds = new THREE.Group();
    const BIRD_OFF = [[0, 0], [-1.3, -0.5], [1.3, -0.5], [-2.6, -1.0], [2.6, -1.05], [-3.8, -1.6], [0.4, -2.2]];
    const birdList = BIRD_OFF.map(([ox, oy], i) => {
      const b = new THREE.Group();
      const body = new THREE.Mesh(sphereLo, birdMat); body.scale.set(0.22, 0.09, 0.09);
      const wl = new THREE.Mesh(wingGeo, birdMat), wr = new THREE.Mesh(wingGeo, birdMat);
      wr.scale.x = -1;
      b.add(body, wl, wr);
      b.position.set(ox, oy, 0);
      b.userData = { wl, wr, ph: i * 1.3, sp: 7 + Math.random() * 2 };
      birds.add(b);
      return b;
    });
    rig.add(birds);

    // afternoon hot-air balloon
    const stripes = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 8;
      const g = c.getContext('2d'), cs = ['#f27c6b', '#fff1d6', '#f6c25b', '#6cc2b8'];
      for (let i = 0; i < 8; i++) { g.fillStyle = cs[i % 4]; g.fillRect(i * 32, 0, 32, 8); }
      return new THREE.CanvasTexture(c);
    })();
    const envPts = [[0.12, -0.86], [0.3, -0.62], [0.6, -0.22], [0.8, 0.18], [0.84, 0.5], [0.72, 0.86], [0.46, 1.08], [0.0, 1.18]].map(([x, y]) => new THREE.Vector2(x, y));
    const balloonMat = new THREE.MeshLambertMaterial({ map: stripes, emissive: 0x3a2a20, transparent: true, fog: false });
    const basketMat = new THREE.MeshLambertMaterial({ color: 0x9a6a42, emissive: 0x2a1a10, transparent: true, fog: false });
    const ropeMat = new THREE.LineBasicMaterial({ color: 0x6a5040, transparent: true, fog: false });
    const balloon = new THREE.Group();
    const env = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(envPts).getPoints(28), 28), balloonMat);
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.2, 12), basketMat);
    basket.position.y = -1.3;
    const ropePts = [];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ropePts.push(Math.cos(a) * 0.12, -0.86, Math.sin(a) * 0.12, Math.cos(a) * 0.15, -1.2, Math.sin(a) * 0.15); }
    const ropeGeo = new THREE.BufferGeometry();
    ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropePts, 3));
    balloon.add(env, basket, new THREE.LineSegments(ropeGeo, ropeMat));
    rig.add(balloon);

    /* ----- per-frame ----- */
    const fwd = new THREE.Vector3(), tv = new THREE.Vector3();
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const cA = new THREE.Color(), cB = new THREE.Color(), cC = new THREE.Color(), cD = new THREE.Color(), cE = new THREE.Color();
    let hy = 0;                                                      // horizon height in ndc
    let lastCss = '', lastGiant = '';
    const fadeMats = (mats, a) => mats.forEach(m => { m.opacity = a; });
    // a point at screen position (x, f between horizon and top edge), `R` away from the camera
    function place(obj, x, f, R) {
      const y = hy + (1 - hy) * f;
      obj.position.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(R).add(camera.position);
    }
    // tall screens: the canopy fills the top on the tree side (right from the front, left from behind), so round things
    // go to the open side, sliding across as the world turns (-cos(yaw): -1 at the front, +1 behind)
    const openX = (x, yaw) => (camera.aspect < 0.8 ? Math.abs(x) * -Math.cos(yaw) : x);
    const fitX = (x, frac) => { const m = Math.max(0.2, 1 - frac / camera.aspect * 1.25); return THREE.MathUtils.clamp(x, -m, m); };   // `frac` = size as a fraction of screen height
    const unitsFor = (frac, R) => frac * 2 * R * tanV * Math.min(1, 0.55 + 0.45 * camera.aspect);   // world size of `frac` of the screen height

    function update(dt, t, yaw) {
      const mt = reduceMotion ? 0 : t;
      const tgt = STATES.indexOf(current);
      const step = dt / BLEND_S;
      let sum = 0;
      for (let i = 0; i < 4; i++) { const g = i === tgt ? 1 : 0; w[i] += THREE.MathUtils.clamp(g - w[i], -step, step); sum += w[i]; }
      for (let i = 0; i < 4; i++) w[i] /= sum;

      camera.updateMatrixWorld();
      camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      hy = tv.copy(camera.position).addScaledVector(fwd, 1000).project(camera).y;
      const swayX = -Math.sin(yaw);                                  // the sky slides a little while the world swings round

      // sky gradient on the hero, its horizon where the 3D horizon is
      const H = THREE.MathUtils.clamp((1 - hy) * 50, 4, 96);
      const hex = c => '#' + c.getHexString();
      const css = `linear-gradient(to bottom, ${hex(mixC('top', cA))} 0%, ${hex(mixC('mid', cB))} ${(H * 0.5).toFixed(1)}%, ${hex(mixC('low', cC))} ${(H * 0.86).toFixed(1)}%, ${hex(mixC('hor', cD))} ${H.toFixed(1)}%, ${hex(mixC('haze', cE))} ${Math.min(100, H + 9).toFixed(1)}%, ${hex(cE)} 100%)`;
      if (css !== lastCss) { hero.style.background = css; lastCss = css; }
      scene.fog.color.copy(cE);
      const giantCol = PAL[STATES[w.indexOf(Math.max(...w))]].giant;
      if (giantCol !== lastGiant) { hero.style.setProperty('--giant', giantCol); lastGiant = giantCol; }

      // lights
      mixC('hemiSky', hemi.color); mixC('hemiGround', hemi.groundColor); hemi.intensity = mixN(s => PAL[s].hemiI);
      mixC('sun', sun.color); sun.intensity = mixN(s => PAL[s].sunI);
      mixC('rim', rim.color); rim.intensity = mixN(s => PAL[s].rimI);

      // sun
      const sunOn = mixN(s => SUN[s].on);
      sunG.visible = sunOn > 0.003;
      if (sunG.visible) {
        const R = 240 * MS, sf = mixN(s2 => SUN[s2].s), s = unitsFor(sf, R) / 2;
        place(sunG, fitX(openX(mixN(s2 => SUN[s2].x), yaw), sf * 1.1) + swayX * 0.25, mixN(s2 => SUN[s2].f), R);
        sunG.scale.setScalar(s * (1 + Math.sin(t * 0.8) * 0.015));
        mixC('sunCore', sunCoreMat.color); mixC('sunGlow', sunHalo.material.color); sunWide.material.color.copy(sunHalo.material.color);
        sunCoreMat.opacity = sunOn; sunHalo.material.opacity = 0.75 * sunOn; sunWide.material.opacity = (0.32 + 0.25 * w[2]) * sunOn;
      }

      // moon + stars
      const night = w[3];
      moonG.visible = night > 0.003;
      if (moonG.visible) {
        const R = 240 * MS;
        place(moonG, fitX(openX(MOON.x, yaw), MOON.s * 1.1) + swayX * 0.25, MOON.f + (1 - night) * -0.25, R);
        moonG.scale.setScalar(unitsFor(MOON.s, R) / 2);
        moonG.quaternion.copy(camera.quaternion);
        moonMesh.rotation.set(0.15, -0.35, -0.4 + Math.sin(t * 0.2) * 0.03);
        moonMat.opacity = night; moonGlow.material.opacity = 0.55 * night;
      }
      stars.visible = night > 0.003;
      starMat.uniforms.uTime.value = mt; starMat.uniforms.uHor.value = hy; starMat.uniforms.uOpacity.value = night;
      for (const m of bigStars) {
        m.visible = stars.visible;
        if (!m.visible) continue;
        const u = m.userData, R = 260 * MS, k = 0.5 + 0.5 * Math.sin(mt * u.sp + u.ph);
        place(m, u.x + swayX * 0.2, u.f, R);
        m.scale.setScalar(unitsFor(u.s, R) * (0.7 + 0.45 * k));
        m.quaternion.copy(camera.quaternion);
        m.rotateZ(mt * u.spin + u.ph);
      }
      star3Mat.opacity = night;

      // clouds
      mixC('cloud', cloudMat.color); mixC('cloudE', cloudMat.emissive);
      cloudMat.opacity = 0.96 - night * 0.42;
      for (const c of clouds) {
        const u = c.userData, R = 262 * MS, half = u.s / camera.aspect * 0.9 + 0.05, span = 2 * (1 + half);
        const x = ((u.x + mt * u.sp + swayX * 0.4 + 1 + half) % span + span) % span - 1 - half;
        place(c, x, u.f, R);
        c.scale.setScalar(unitsFor(u.s, R) / 1.9);
        c.quaternion.copy(camera.quaternion);
      }

      // birds (morning)
      const bw = w[0];
      birds.visible = bw > 0.003;
      if (birds.visible) {
        const R = 95, half = 0.12 / camera.aspect + 0.1, span = 2 * (1 + half);
        const x = ((mt * 0.022 + 1 + half) % span + span) % span - 1 - half;
        place(birds, x + swayX * 0.3, 0.58 + Math.sin(mt * 0.35) * 0.05, R);
        birds.scale.setScalar(unitsFor(0.02, R));
        birds.quaternion.copy(camera.quaternion);
        birds.rotateZ(Math.sin(mt * 0.35 + 1) * 0.06);
        for (const b of birdList) {
          const u = b.userData, cyc = (mt * 0.25 + u.ph * 0.13) % 1;
          const flap = cyc < 0.55 ? Math.sin(mt * u.sp + u.ph) : 0.25;          // flap, then glide with wings up a little
          u.wl.rotation.z = 0.15 + flap * 0.55; u.wr.rotation.z = -(0.15 + flap * 0.55);
          b.position.y = BIRD_OFF[birdList.indexOf(b)][1] + Math.sin(mt * 1.3 + u.ph) * 0.12;
        }
        birdMat.opacity = bw;
      }

      // balloon (afternoon)
      const aw = w[1];
      balloon.visible = aw > 0.003;
      if (balloon.visible) {
        const R = 120;
        place(balloon, fitX(0.56 + Math.sin(mt * 0.025) * 0.2, 0.15 * 0.7) + swayX * 0.35, 0.45 + Math.sin(mt * 0.55) * 0.04 + (1 - aw) * -0.3, R);
        balloon.scale.setScalar(unitsFor(0.15, R) / 2.45);
        balloon.rotation.set(0, mt * 0.08, Math.sin(mt * 0.4) * 0.03);
        fadeMats([balloonMat, basketMat, ropeMat], aw);
      }
    }
    hero.classList.add('sky');
    return {
      update, get state() { return current; },
      get minutes() { return nowMin; }, get newYearPreview() { return forcedNY; },
      get horizon() { return hy; }, get night() { return w[3]; }, moon: moonG,
    };
  })();

  /* ---------- New Year's fireworks: 23:00-02:00 Jakarta time (Asia/Jakarta, WIB, UTC+7) ----------
     Rockets rise with a sparkling, slightly curved trail and a glowing head, then burst at the top into a
     chrysanthemum, a golden weeping willow, a glittering ring or (now and then) a heart. Most go up far behind
     the meadow hills (the hills hide the launches); now and then a closer one pops beside the island, behind
     the tree, out at the sides of the screen, so it never covers the koala's face or the page's buttons.
     Every spark comes from one fixed pool drawn as a single additive Points cloud (no per-frame allocation).
     Each big burst also flashes a soft glow in the sky and a coloured light over the hills, clouds and leaves.
     Hours: notes.js `newYearFireworks` (from / to, wrapping past midnight). Preview at any hour with
     ?time=newyear, KOALA_TIME.set('newyear'), or KOALA_TIME.fireworks(true / false / null = follow the clock).
     Off for visitors who ask for reduced motion. */
  const Fireworks = (() => {
    const CFG = Object.assign({ enabled: true, from: 23, to: 2 }, N.newYearFireworks || {});
    const POOL = 4500;                                     // sparks in the pool (trails + bursts)
    const FAR_EVERY = [0.45, 1.3], NEAR_EVERY = [4.5, 9];  // seconds between launches
    const COLS = [0xf7d58b, 0xf2f5ff, 0xff8fbf, 0xe8344f, 0x76a2ff, 0xc9a6ff].map(c => new THREE.Color(c));
    //            champagne gold, silver-white, rose pink, ruby red, sapphire, lilac
    const SILVER = COLS[1], ROSE = COLS[2], RUBY = COLS[3];
    const WILLOW = new THREE.Color(0xffc25a), TRAIL = new THREE.Color(0xffe2a8);
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

    /* ----- spark pool (struct of arrays) ----- */
    const P = new Float32Array(POOL * 3), C = new Float32Array(POOL * 3), S = new Float32Array(POOL), A = new Float32Array(POOL);
    const V = new Float32Array(POOL * 3), BC = new Float32Array(POOL * 3);
    const age = new Float32Array(POOL), maxAge = new Float32Array(POOL), drag = new Float32Array(POOL), grav = new Float32Array(POOL);
    const size0 = new Float32Array(POOL), amp = new Float32Array(POOL), strobe = new Float32Array(POOL), ph = new Float32Array(POOL);
    const trailEvery = new Float32Array(POOL), trailT = new Float32Array(POOL);
    const alive = new Uint8Array(POOL);
    const free = [];
    for (let i = POOL - 1; i >= 0; i--) free.push(i);
    // o: { life, drag, g, size, amp, strobe, trail } (sizes / gravity in world units)
    function spark(x, y, z, vx, vy, vz, col, o) {
      if (!free.length) return -1;
      const i = free.pop(), j = i * 3;
      P[j] = x; P[j + 1] = y; P[j + 2] = z; V[j] = vx; V[j + 1] = vy; V[j + 2] = vz;
      BC[j] = col.r; BC[j + 1] = col.g; BC[j + 2] = col.b;
      age[i] = 0; maxAge[i] = o.life; drag[i] = o.drag || 0; grav[i] = o.g || 0;
      size0[i] = o.size; amp[i] = o.amp === undefined ? 1 : o.amp; strobe[i] = o.strobe || 0; ph[i] = Math.random() * 6.28;
      trailEvery[i] = o.trail || 0; trailT[i] = Math.random() * (o.trail || 0);
      alive[i] = 1;
      return i;
    }

    const geo = new THREE.BufferGeometry();
    const attr = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
    const aP = attr(P, 3), aC = attr(C, 3), aS = attr(S, 1), aA = attr(A, 1);
    geo.setAttribute('position', aP); geo.setAttribute('aCol', aC); geo.setAttribute('aSize', aS); geo.setAttribute('aAlpha', aA);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uPx: { value: 400 } },
      vertexShader: `
        attribute vec3 aCol; attribute float aSize, aAlpha; uniform float uPx; varying vec3 vC; varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vC = aCol; vA = aAlpha;
          gl_PointSize = aAlpha > 0.003 ? clamp(aSize * uPx / -mv.z, 1.5, 40.0) : 0.0;
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = dot(p, p);
          if (r > 1.0) discard;
          float core = exp(-r * 6.0), glow = (1.0 - r) * 0.45;
          gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.55), vA * min(1.0, core + glow));
        }`,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false; points.visible = false;
    scene.add(points);

    /* ----- sky glow sprites + coloured flash lights (added once, so no shader recompiles later) ----- */
    const glowTex = (() => {
      const s = 128, c = document.createElement('canvas');
      c.width = c.height = s;
      const g = c.getContext('2d'), r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, s, s);
      return new THREE.CanvasTexture(c);
    })();
    const glows = [];
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.visible = false; sp.userData.a = 0; sp.userData.peak = 0;
      scene.add(sp); glows.push(sp);
    }
    const flashes = [];
    for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 0); scene.add(l); flashes.push(l); }

    /* ----- rockets ----- */
    const rockets = [];
    const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vM = new THREE.Vector3(), camR = new THREE.Vector3(), camU = new THREE.Vector3(), camF = new THREE.Vector3();
    // a world point at screen position (ndc x, ndc y), `R` from the camera
    const atScreen = (out, x, y, R) => out.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(R).add(camera.position);
    let nearSide = 1;
    function launch(near) {
      if (free.length < 400 || rockets.length > 7) return;
      camera.updateMatrixWorld();
      const hy = Sky.horizon;
      let x, f, R;
      if (near) {
        nearSide = -nearSide;
        x = nearSide * rand(0.58, 0.86); f = rand(0.5, 0.82);
        R = camera.position.length() + rand(9, 16);                  // just behind the island
      } else {
        x = rand(-0.9, 0.9); f = rand(0.32, 0.86); R = rand(250, 330);
        if (Sky.moon.visible) {                                       // keep clear of the moon
          Sky.moon.getWorldPosition(vM).project(camera);
          const y = hy + (1 - hy) * f;
          if (Math.abs(x - vM.x) < 0.24 && Math.abs(y - vM.y) < 0.3) x = vM.x - Math.sign(vM.x || 1) * rand(0.32, 0.7);
        }
      }
      const y = hy + (1 - hy) * f, U = 2 * R * tanV;               // U: screen height in world units at that distance
      const top = atScreen(new THREE.Vector3(), x, y, R);
      const start = near ? top.clone().add(vA.set(rand(-0.03, 0.03) * U, -1.0 * U, 0))          // from below the screen
        : atScreen(new THREE.Vector3(), x + rand(-0.04, 0.04), hy - 0.03, R);                     // from behind the hills
      camR.setFromMatrixColumn(camera.matrixWorld, 0);
      const roll = Math.random();
      const type = roll < 0.36 ? 'chrys' : roll < 0.6 ? 'willow' : roll < 0.88 ? 'ring' : 'heart';
      let c1 = COLS[Math.random() * COLS.length | 0], c2 = COLS[Math.random() * COLS.length | 0];
      if (type === 'heart') { c1 = Math.random() < 0.5 ? ROSE : RUBY; c2 = c1 === ROSE ? RUBY : ROSE; }
      rockets.push({ start, top, side: camR.clone(), curve: rand(-0.035, 0.035) * U, k: 0, T: near ? rand(1.0, 1.35) : rand(1.3, 1.9),
        U, near, type, c1, c2, pos: start.clone() });
    }

    function burst(r) {
      const { top: o, U, near, type, c1, c2 } = r;
      camera.updateMatrixWorld();
      camR.setFromMatrixColumn(camera.matrixWorld, 0); camU.setFromMatrixColumn(camera.matrixWorld, 1); camF.setFromMatrixColumn(camera.matrixWorld, 2);
      const k = near ? 0.65 : 1;                                       // closer bursts are a little smaller on screen
      const glitter = Math.random() < 0.5;
      let flashCol = c1;
      if (type === 'chrys') {
        const n = near ? 90 : 150, v = U * rand(0.3, 0.38) * k;
        for (let i = 0; i < n; i++) {                                // evenly spread over a sphere, a little jitter
          const yy = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - yy * yy), a = i * 2.39996 + Math.random() * 0.2;
          const sp = v * rand(0.93, 1.07);
          spark(o.x, o.y, o.z, Math.cos(a) * rr * sp, yy * sp, Math.sin(a) * rr * sp, Math.random() < 0.7 ? c1 : c2,
            { life: rand(1.7, 2.3), drag: 1.7, g: 0.08 * U * k, size: 0.012 * U, strobe: glitter ? 1 : 0 });
        }
      } else if (type === 'willow') {
        flashCol = WILLOW;
        const n = near ? 70 : 110, v = U * rand(0.2, 0.25) * k;
        for (let i = 0; i < n; i++) {
          const yy = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - yy * yy), a = i * 2.39996;
          const sp = v * rand(0.9, 1.08);
          spark(o.x, o.y, o.z, Math.cos(a) * rr * sp, yy * sp + v * 0.15, Math.sin(a) * rr * sp, WILLOW,
            { life: rand(3.1, 3.8), drag: 1.15, g: 0.14 * U * k, size: 0.011 * U, trail: 0.07, strobe: 0.4 });
        }
      } else if (type === 'ring') {
        // a ring in a plane tipped a little away from the screen, so it reads as a tilted hoop
        const n = near ? 64 : 96, v = U * 0.3 * k;
        vA.copy(camR).applyAxisAngle(camU, rand(-0.5, 0.5));
        vB.copy(camU).applyAxisAngle(camR, rand(0.25, 0.8) * (Math.random() < 0.5 ? -1 : 1));
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, ca = Math.cos(a) * v, sa = Math.sin(a) * v;
          spark(o.x, o.y, o.z, vA.x * ca + vB.x * sa, vA.y * ca + vB.y * sa, vA.z * ca + vB.z * sa, c1,
            { life: rand(1.7, 2.1), drag: 1.9, g: 0.05 * U * k, size: 0.012 * U, strobe: 1 });
        }
        for (let i = 0; i < (near ? 16 : 26); i++) {                 // a little sparkle in the middle
          vM.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(v * rand(0.1, 0.3));
          spark(o.x, o.y, o.z, vM.x, vM.y, vM.z, c2 === c1 ? SILVER : c2, { life: rand(1.0, 1.5), drag: 2, g: 0.04 * U * k, size: 0.01 * U, strobe: 1 });
        }
      } else {
        // heart, facing the screen (tilted a touch); high drag keeps the shape while it hangs
        const n = near ? 72 : 110, v = U * 0.3 * k, tilt = rand(-0.25, 0.25);
        vA.copy(camR).applyAxisAngle(camF, tilt); vB.copy(camU).applyAxisAngle(camF, tilt);
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, s = Math.sin(a);
          const hx = 16 * s * s * s / 17, hyy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17;
          spark(o.x, o.y, o.z, (vA.x * hx + vB.x * hyy) * v, (vA.y * hx + vB.y * hyy) * v, (vA.z * hx + vB.z * hyy) * v, i % 5 ? c1 : c2,
            { life: rand(1.9, 2.3), drag: 2.3, g: 0.03 * U * k, size: 0.012 * U, strobe: 0.6 });
        }
      }
      // flash: soft glow in the sky round the burst + a coloured light over the hills, clouds and canopy
      const gl = glows.reduce((a, b) => (b.userData.a < a.userData.a ? b : a));
      gl.position.copy(o); gl.scale.setScalar(U * (near ? 0.45 : 0.6)); gl.material.color.copy(flashCol);
      gl.userData.a = 1; gl.userData.peak = near ? 0.22 : 0.3; gl.visible = true;
      const fl = flashes.reduce((a, b) => (b.intensity < a.intensity ? b : a));
      vM.set(o.x, 0, o.z).normalize();
      fl.position.set(vM.x * 22, 24, vM.z * 22);                     // high over the island, toward the burst
      fl.color.copy(flashCol); fl.intensity = near ? 0.32 : 0.22;   // subtle: a tint, not a floodlight
    }

    /* ----- when ----- */
    let forceOn = null;                                              // KOALA_TIME.fireworks(...)
    const inWindow = () => {
      const h = Sky.minutes / 60 | 0;                                // Jakarta hour
      return CFG.from > CFG.to ? (h >= CFG.from || h < CFG.to) : (h >= CFG.from && h < CFG.to);   // 23-02 wraps past midnight
    };
    const active = () => !reduceMotion && (forceOn !== null ? forceOn : CFG.enabled && (Sky.newYearPreview || inWindow()));
    if (window.KOALA_TIME) {
      window.KOALA_TIME.fireworks = on => { forceOn = on === undefined ? !active() : on; return active(); };
      Object.defineProperty(window.KOALA_TIME, 'newYear', { get: active });
    }

    /* ----- per frame ----- */
    let nextFar = 0.8, nextNear = rand(3, 5), salvo = 0, salvoT = 0, live = 0;
    function update(dt, t) {
      if (active()) {
        if ((nextFar -= dt) <= 0) {
          launch(false);
          nextFar = rand(FAR_EVERY[0], FAR_EVERY[1]);
          if (Math.random() < 0.18) { salvo = 2 + (Math.random() * 2 | 0); salvoT = 0.18; }   // now and then a quick volley
        }
        if (salvo > 0 && (salvoT -= dt) <= 0) { launch(false); salvo--; salvoT = rand(0.12, 0.3); }
        if ((nextNear -= dt) <= 0) { launch(true); nextNear = rand(NEAR_EVERY[0], NEAR_EVERY[1]); }
      }

      let glowOn = false;
      for (const g of glows) {
        if (!g.visible) continue;
        g.userData.a *= Math.exp(-dt * 3.2);
        g.material.opacity = g.userData.peak * g.userData.a * Sky.night;
        if (g.userData.a < 0.01) { g.visible = false; g.userData.a = 0; } else glowOn = true;
      }
      for (const l of flashes) l.intensity = l.intensity > 0.005 ? l.intensity * Math.exp(-dt * 3.4) : 0;

      if (!rockets.length && !live && !glowOn) { points.visible = false; return; }
      points.visible = true;
      mat.uniforms.uPx.value = renderer.domElement.height / (2 * tanV);

      // rockets: ease out toward the top along a gentle curve, shedding sparks
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.k += dt / r.T;
        const k = Math.min(1, r.k), e = 1 - Math.pow(1 - k, 2.2);
        vA.copy(r.pos);
        r.pos.lerpVectors(r.start, r.top, e).addScaledVector(r.side, r.curve * Math.sin(Math.PI * k));
        const U = r.U, n = 2 + (Math.random() * 2 | 0);
        for (let s = 0; s < n; s++) {
          const q = Math.random();                                   // spread along this frame's path
          spark(vA.x + (r.pos.x - vA.x) * q, vA.y + (r.pos.y - vA.y) * q, vA.z + (r.pos.z - vA.z) * q,
            rand(-0.012, 0.012) * U, rand(-0.04, -0.01) * U, rand(-0.012, 0.012) * U, TRAIL,
            { life: rand(0.4, 0.7), drag: 2.2, g: 0.04 * U, size: 0.0075 * U, amp: 0.85, strobe: 0.5 });
        }
        spark(r.pos.x, r.pos.y, r.pos.z, 0, 0, 0, SILVER, { life: 0.07, size: 0.02 * U * (1 - k * 0.3) });   // glowing head
        if (k >= 1) { burst(r); rockets.splice(i, 1); }
      }

      // sparks: gravity, drag, twinkle, fade
      live = 0;
      for (let i = 0; i < POOL; i++) {
        if (!alive[i]) continue;
        const j = i * 3;
        age[i] += dt;
        const k = age[i] / maxAge[i];
        if (k >= 1) { alive[i] = 0; A[i] = 0; free.push(i); continue; }
        live++;
        const dr = Math.exp(-drag[i] * dt);
        V[j] *= dr; V[j + 1] = V[j + 1] * dr - grav[i] * dt; V[j + 2] *= dr;
        P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt;
        let a = amp[i] * Math.min(1, age[i] / 0.05) * (1 - sm((k - 0.35) / 0.65));
        const st = strobe[i] * sm((k - 0.45) / 0.2);                // glitter late in life: flicker + whiten
        if (st > 0) { const fl = Math.sin(t * 30 + ph[i]); a *= 1 - st * 0.75 * (1 - fl * fl); }
        const wk = st * 0.6;
        C[j] = BC[j] + (1 - BC[j]) * wk; C[j + 1] = BC[j + 1] + (1 - BC[j + 1]) * wk; C[j + 2] = BC[j + 2] + (1 - BC[j + 2]) * wk;
        A[i] = a * Sky.night;
        S[i] = size0[i] * (1 - 0.45 * k);
        if (trailEvery[i] && (trailT[i] -= dt) <= 0) {               // willow: a faint drooping tail
          trailT[i] = trailEvery[i];
          const ti = spark(P[j], P[j + 1], P[j + 2], 0, 0, 0, WILLOW, { life: 0.7, drag: 3, g: grav[i] * 0.4, size: size0[i] * 0.6, amp: 0.45 * (1 - k) });
          if (ti >= 0) live++;
        }
      }
      aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = aA.needsUpdate = true;
    }
    return { update, get active() { return active(); } };
  })();

  /* ---------- side 2: a Polaroid glued to the trunk (upper left, under where the branches sprout) ----------
     Idle: bent flush round the bark with a soft blur and a slow shimmer on the photo. Click/tap: the scene dims,
     the Polaroid peels off, flattens and flies to the middle of the screen in sharp focus, and two stage
     spotlights (gold and rose) sweep over it with dust sparkling in the beams. The X, a click anywhere or Esc
     plays it all backwards and glues it back. Photo and caption come from notes.js (`polaroid`).
     While it is up it is drawn in its own small scene over a dark overlay (see renderStage), so nothing else
     in the scene is touched. */
  const Polaroid = (() => {
    const CFG = Object.assign({ image: null, caption: 'You & Me \u2764\uFE0F', alt: 'A photo of us' }, N.polaroid || {});
    const PL = {
      AT: 5.3,              // height along the trunk axis (branches sprout from ~3.9 to 5.2)
      AROUND: 0.4,          // rad round the trunk from straight at the side-2 camera, toward its left (world +x)
      TILT: -0.07,          // rad: a little crooked, like it was stuck on by hand
      W: 0.4,               // card width (a real Polaroid is 88 × 107 mm, photo 79 × 79)
      OPEN_S: 1.45, CLOSE_S: 1.15,   // tween lengths
      FILL_H: 0.66, FILL_W: 0.8,     // share of the screen height / width the card fills when up
      DIM: 0.8,             // overlay darkness
    };
    const MM = PL.W / 88, W = PL.W, H = 107 * MM, T = 0.008;
    const PHOTO = 79 * MM, PHOTO_Y = H / 2 - 6 * MM - PHOTO / 2;
    const ease = x => x * x * (3 - 2 * x), clamp01 = x => Math.min(1, Math.max(0, x));
    const span = (x, a, b) => clamp01((x - a) / (b - a));

    /* ----- where it sits on the trunk (world-group space) ----- */
    const axis = new THREE.Vector3(Math.sin(trunkTilt), Math.cos(trunkTilt), 0);
    const R0 = 0.9 + (0.36 - 0.9) * PL.AT / 9;                                       // trunk radius there
    const out = new THREE.Vector3(Math.sin(PL.AROUND), 0, -Math.cos(PL.AROUND));
    out.addScaledVector(axis, -out.dot(axis)).normalize();                          // straight out of the bark
    const normal = out.clone().addScaledVector(axis, (0.9 - 0.36) / 9).normalize();  // the trunk tapers, so the bark leans back a touch
    const up = axis.clone().addScaledVector(normal, -axis.dot(normal)).normalize();
    const mount = new THREE.Group();
    mount.position.copy(trunkPt(PL.AT)).addScaledVector(out, R0 + 0.003);
    mount.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, normal), up, normal))
      .multiply(new THREE.Quaternion().setFromAxisAngle(Z, PL.TILT));
    world.add(mount);

    /* ----- textures ----- */
    const texFrom = (c, mip = true) => { const t = new THREE.CanvasTexture(c); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = mip; if (!mip) t.minFilter = THREE.LinearFilter; return t; };
    // the white frame, drawn on a square canvas stretched over the 88 × 107 card (text is widened to make up for it)
    const fc = document.createElement('canvas'); fc.width = fc.height = 1024;
    const frameTex = texFrom(fc);
    function drawFrame() {
      const g = fc.getContext('2d'), sx = 1024 / 88, sy = 1024 / 107;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#f5f0e4'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 9000; i++) {                                              // matte paper grain
        const v = Math.random() < 0.5 ? 255 : 150;
        g.fillStyle = `rgba(${v},${v - 6},${v - 18},${(Math.random() * 0.07).toFixed(3)})`;
        g.fillRect(Math.random() * 1024, Math.random() * 1024, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
      const edge = g.createLinearGradient(0, 0, 0, 1024);                         // faint ageing toward the edges
      edge.addColorStop(0, 'rgba(190,170,130,.10)'); edge.addColorStop(0.08, 'rgba(0,0,0,0)'); edge.addColorStop(0.92, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(190,170,130,.12)');
      g.fillStyle = edge; g.fillRect(0, 0, 1024, 1024);
      g.fillStyle = '#ded6c6'; g.fillRect(4.5 * sx - 3, 6 * sy - 3, 79 * sx + 6, 79 * sy + 6);   // the photo's well (shows as a thin edge round it)
      g.save();                                                                     // handwritten caption, centred in the wide bottom border
      g.translate(44 * sx, 97 * sy); g.scale(sx / sy, 1);
      g.fillStyle = '#3b3a40'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '600 112px Caveat, "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
      g.rotate(-0.025);
      g.fillText(CFG.caption, 0, 0, 72 * sy);
      g.restore();
      frameTex.needsUpdate = true;
    }
    drawFrame();
    if (document.fonts && document.fonts.load) document.fonts.load('600 112px Caveat').then(drawFrame, () => {});
    // the photo: centre-cropped to a square (power of two, so the blur can use mipmaps)
    const pc = document.createElement('canvas'); pc.width = pc.height = 1024;
    const photoTex = texFrom(pc);
    function drawPhoto(img) {
      const g = pc.getContext('2d');
      if (img) {
        const s = Math.min(img.naturalWidth, img.naturalHeight);
        g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 1024, 1024);
        try { g.getImageData(0, 0, 1, 1); } catch (e) {                            // opened straight from disk (file://): the browser won't let WebGL use it
          console.warn('Polaroid: the browser blocks local photos when index.html is opened from disk. Serve the folder (npx serve .) or use the deployed site; a data: URL in notes.js also works.');
          drawPhoto(null); return;
        }
      } else {                                                                      // no photo set yet: a soft placeholder
        const bg = g.createLinearGradient(0, 0, 1024, 1024);
        bg.addColorStop(0, '#f7c9b6'); bg.addColorStop(0.55, '#f3b3c4'); bg.addColorStop(1, '#c9b6ec');
        g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,255,255,${(0.08 + Math.random() * 0.12).toFixed(2)})`; g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 1024, 40 + Math.random() * 120, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath();
        g.moveTo(512, 610); g.bezierCurveTo(330, 480, 380, 330, 512, 410); g.bezierCurveTo(644, 330, 694, 480, 512, 610); g.fill();
        g.fillStyle = 'rgba(80,50,70,.55)'; g.font = '600 54px Nunito, sans-serif'; g.textAlign = 'center';
        g.fillText('your photo here', 512, 720);
      }
      const v = g.createRadialGradient(512, 512, 380, 512, 512, 760);              // a soft film vignette
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,10,.28)');
      g.fillStyle = v; g.fillRect(0, 0, 1024, 1024);
      photoTex.needsUpdate = true;
    }
    drawPhoto(null);
    if (CFG.image) { const img = new Image(); img.onload = () => drawPhoto(img); img.src = CFG.image; }
    const shadowTex = (() => {                                                      // soft blurred rectangle for the drop shadow
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = '#000'; g.fillRect(22, 22, 84, 84);
      return texFrom(c);
    })();

    /* ----- shaders: the spotlights' pools of light, and the photo's blur + shimmer ----- */
    const U = {
      uBlur: { value: 1 }, uTime: { value: 0 }, uHover: { value: 0 },
      uPoolA: { value: new THREE.Vector3() }, uPoolB: { value: new THREE.Vector3() },
      uColA: { value: new THREE.Color(0xffc861) }, uColB: { value: new THREE.Color(0xff9fb8) },
      uPoolR: { value: 0.14 }, uPoolK: { value: 0 },
    };
    function lit(mat, photo) {
      mat.customProgramCacheKey = () => (photo ? 'polaroidPhoto' : 'polaroidFrame');
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = 'varying vec3 vPlW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPlW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        let f = 'varying vec3 vPlW;\nuniform vec3 uPoolA, uPoolB, uColA, uColB;\nuniform float uPoolR, uPoolK, uBlur, uTime, uHover;\n' + sh.fragmentShader;
        if (photo) f = f.replace('#include <map_fragment>', `
          vec4 texelColor;
          if (uBlur < 0.01) texelColor = texture2D(map, vUv);
          else {                                       // mip bias + a ring of taps: a soft, dreamy blur
            float r = 0.024 * uBlur, bias = 3.4 * uBlur;
            texelColor = texture2D(map, vUv, bias) * 0.2;
            for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; texelColor += texture2D(map, vUv + vec2(cos(a), sin(a)) * r, bias) * 0.1; }
            texelColor.rgb = mix(texelColor.rgb, vec3(1.0, 0.96, 0.93), 0.14 * uBlur);
          }
          texelColor = mapTexelToLinear(texelColor);
          diffuseColor *= texelColor;`);
        f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float pa = exp(-pow(distance(vPlW, uPoolA) / uPoolR, 2.0)), pb = exp(-pow(distance(vPlW, uPoolB) / uPoolR, 2.0));
          totalEmissiveRadiance += uPoolK * ((uColA * pa + uColB * pb) * 0.42 + vec3(0.08)) * diffuseColor.rgb;` + (photo ? `
          float band = fract(uTime * 0.16) * 2.6 - 0.8 - (vUv.x + vUv.y) * 0.5;   // a slow sheen sweeping across
          float sheen = smoothstep(0.09, 0.0, abs(band)) * (0.16 + 0.2 * uHover);
          float pulse = (0.5 + 0.5 * sin(uTime * 2.2)) * (0.035 + 0.05 * uHover);
          totalEmissiveRadiance += vec3(sheen + pulse) * uBlur;` : ''));
        sh.fragmentShader = f;
      };
      return mat;
    }

    /* ----- the card: built flat, bent round the bark when glued ----- */
    function bendable(geo, R) {
      const p = geo.attributes.position, n = geo.attributes.normal;
      const fP = p.array.slice(), fN = n.array.slice(), bP = new Float32Array(fP.length), bN = new Float32Array(fN.length);
      for (let i = 0; i < p.count; i++) {
        const x = fP[i * 3], z = fP[i * 3 + 2], th = x / R, rho = R + z, c = Math.cos(th), s = Math.sin(th);
        bP[i * 3] = rho * s; bP[i * 3 + 1] = fP[i * 3 + 1]; bP[i * 3 + 2] = rho * c - R;
        const nx = fN[i * 3], nz = fN[i * 3 + 2];
        bN[i * 3] = nx * c + nz * s; bN[i * 3 + 1] = fN[i * 3 + 1]; bN[i * 3 + 2] = -nx * s + nz * c;
      }
      return { geo, fP, fN, bP, bN };
    }
    function setBend(b, k) {
      const p = b.geo.attributes.position.array, n = b.geo.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { p[i] = b.fP[i] + (b.bP[i] - b.fP[i]) * k; n[i] = b.fN[i] + (b.bN[i] - b.fN[i]) * k; }
      b.geo.attributes.position.needsUpdate = true; b.geo.attributes.normal.needsUpdate = true;
      b.geo.computeBoundingSphere();
    }
    const cardGeo = new THREE.BoxGeometry(W, H, T, 24, 2, 1); cardGeo.translate(0, 0, T / 2);
    const photoGeo = new THREE.PlaneGeometry(PHOTO, PHOTO, 20, 1); photoGeo.translate(0, PHOTO_Y, T + 0.0006);
    const shadowGeo = new THREE.PlaneGeometry(W * 1.3, H * 1.24, 20, 1); shadowGeo.translate(0.012, -0.016, 0.0008);
    const bends = [bendable(cardGeo, R0), bendable(photoGeo, R0)];
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xebe3d2, roughness: 0.95 });
    const frontMat = lit(new THREE.MeshStandardMaterial({ map: frameTex, roughness: 0.92 }), false);
    const backMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc1, roughness: 0.95 });
    const photoMat = lit(new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), true);
    const card = new THREE.Group();
    const cardMesh = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
    const photoMesh = new THREE.Mesh(photoGeo, photoMat);
    cardMesh.userData.polaroid = photoMesh.userData.polaroid = true;
    card.add(cardMesh, photoMesh);
    mount.add(card);
    // an invisible, roomier tap target round it (on a phone the card itself is only a few pixels wide)
    const hitPad = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.4, H * 2), hitMat);
    hitPad.position.z = 0.03; hitPad.userData.polaroid = true;
    mount.add(hitPad);
    const shadowB = bendable(shadowGeo, R0); setBend(shadowB, 1);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    mount.add(shadow);
    let bend = -1;
    const bendTo = k => { if (Math.abs(k - bend) < 1e-4) return; bend = k; bends.forEach(b => setBend(b, k)); };
    bendTo(1);

    /* ----- the stage: its own scene, drawn over a dark overlay while the card is up ----- */
    const stage = new THREE.Scene();
    const sHemi = new THREE.HemisphereLight(0xffffff, 0xb9d6a0, 0.55), sDir = new THREE.DirectionalLight(0xffffff, 0.5);
    stage.add(sHemi, sDir, sDir.target);
    const ovScene = new THREE.Scene(), ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const ovMat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uK: { value: 0 }, uAspect: { value: 1 }, uDim: { value: PL.DIM } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform float uK, uAspect, uDim; varying vec2 vP;
        void main() { float v = smoothstep(0.3, 1.45, length(vP * vec2(uAspect, 1.0)));   // darker toward the corners
          gl_FragColor = vec4(0.03, 0.025, 0.055, uK * (uDim - 0.08 + 0.18 * v)); }`,
    });
    ovScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ovMat));

    // two stage spotlights: soft cone beams (brightest at the edges facing you, fading down the beam) + dust in them
    const coneGeo = new THREE.ConeGeometry(1, 1, 40, 1, true); coneGeo.translate(0, -0.5, 0);   // apex at the origin, opening down -y
    const beamMat = col => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uK: { value: 0 }, uCol: { value: new THREE.Color(col) } },
      vertexShader: `varying float vT; varying vec3 vN, vV;
        void main() { vT = -position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uK; uniform vec3 uCol; varying float vT; varying vec3 vN, vV;
        void main() { float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);
          float along = smoothstep(0.0, 0.12, vT) * (1.0 - 0.6 * vT);
          gl_FragColor = vec4(uCol, uK * 0.24 * edge * along); }`,
    });
    const dustMat = col => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uK: { value: 0 }, uTime: { value: 0 }, uCol: { value: new THREE.Color(col) }, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute vec3 aR; attribute vec3 aS; uniform float uTime, uPR; varying float vA;
        void main() {
          float t = 0.15 + 0.85 * fract(aR.x + uTime * aS.x * 0.04);                 // drifts down the beam and starts again
          float a = aR.y + uTime * 0.25 * (aS.y - 0.5), r = t * aR.z * 0.85;
          vec3 p = vec3(cos(a) * r, -t, sin(a) * r);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = (0.4 + 0.6 * (0.5 + 0.5 * sin(uTime * (1.5 + aS.y * 3.0) + aR.y * 7.0))) * smoothstep(0.15, 0.3, t) * (1.0 - smoothstep(0.85, 1.0, t));
          gl_PointSize = aS.z * uPR * 3.2 / max(0.3, -mv.z);
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uK; uniform vec3 uCol; varying float vA;
        void main() { float d = length(gl_PointCoord * 2.0 - 1.0); gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.5), uK * vA * smoothstep(1.0, 0.0, d)); }`,
    });
    const spots = [0xffc861, 0xffb0c4].map((col, i) => {
      const beam = new THREE.Mesh(coneGeo, beamMat(col));
      const N2 = 70, aR = new Float32Array(N2 * 3), aS = new Float32Array(N2 * 3);
      for (let k = 0; k < N2; k++) { aR.set([Math.random(), Math.random() * 6.28, Math.sqrt(Math.random())], k * 3); aS.set([0.5 + Math.random(), Math.random(), 2 + Math.random() * 4], k * 3); }
      const dg = new THREE.BufferGeometry();
      dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N2 * 3), 3));
      dg.setAttribute('aR', new THREE.BufferAttribute(aR, 3)); dg.setAttribute('aS', new THREE.BufferAttribute(aS, 3));
      const dust = new THREE.Points(dg, dustMat(col)); dust.frustumCulled = false;
      beam.add(dust); beam.frustumCulled = false; beam.renderOrder = 2; beam.visible = false;
      stage.add(beam);
      return { beam, dust, side: i ? 1 : -1 };
    });

    /* ----- close button (and Esc) ----- */
    const closeBtn = document.createElement('button');
    closeBtn.className = 'pl-close'; closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', 'Close photo'); closeBtn.innerHTML = '&times;';
    closeBtn.hidden = true;
    hero.appendChild(closeBtn);
    closeBtn.addEventListener('click', e => { e.stopPropagation(); close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && state !== 'idle') close(); });

    /* ----- state + tween ----- */
    let state = 'idle', p = 0, hover = 0, hoverOn = false;
    const V = () => new THREE.Vector3();
    const gPos = V(), gQ = new THREE.Quaternion(), lift = V(), tPos = V(), tQ = new THREE.Quaternion(), ctrl = V(), wN = V(), camF = V(), camU = V(), camR = V();
    const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = V(), tmpV2 = V();
    function open() {
      if (state === 'open' || state === 'opening') return;
      if (state === 'idle') { stage.add(card); closeBtn.hidden = false; hero.classList.add('pl-open'); }
      state = 'opening';
    }
    function close() { if (state === 'opening' || state === 'open') state = 'closing'; }

    function update(dt, t) {
      U.uTime.value = t;
      hover += ((hoverOn && state === 'idle' ? 1 : 0) - hover) * Math.min(1, dt * 6);
      U.uHover.value = hover;
      if (state === 'idle') {                                                       // keep the tap target at least ~48 px wide on screen
        mount.getWorldPosition(tmpV);
        const px = W * 2.4 * hero.clientHeight / (2 * tmpV.distanceTo(camera.position) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
        hitPad.scale.setScalar(Math.max(1, 48 / px));
        return;
      }
      if (state === 'opening') { p = Math.min(1, p + dt / (reduceMotion ? 0.35 : PL.OPEN_S)); if (p >= 1) state = 'open'; }
      else if (state === 'closing') { p = Math.max(0, p - dt / (reduceMotion ? 0.3 : PL.CLOSE_S)); }

      // poses: glued (from the mount, live), lifted off the bark, and up in front of the camera
      mount.updateMatrixWorld();
      mount.matrixWorld.decompose(gPos, gQ, tmpV);
      wN.set(0, 0, 1).applyQuaternion(gQ);
      lift.copy(gPos).addScaledVector(wN, 0.3);
      camera.getWorldDirection(camF); camU.set(0, 1, 0).applyQuaternion(camera.quaternion); camR.crossVectors(camF, camU);
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const d = Math.max(H / (PL.FILL_H * 2 * tanV), W / (PL.FILL_W * 2 * tanV * camera.aspect));
      const bob = state === 'open' && !reduceMotion ? 1 : 0;
      tPos.copy(camera.position).addScaledVector(camF, d).addScaledVector(camU, Math.sin(t * 1.1) * 0.006 * bob);
      tQ.copy(camera.quaternion).multiply(tmpQ.setFromAxisAngle(Z, Math.sin(t * 0.8) * 0.025 * bob));

      // peel off and flatten first, then fly in on a gentle arc, turning to face you
      const a = ease(span(p, 0, 0.22)), b = ease(span(p, 0.12, 1));
      bendTo(1 - ease(span(p, 0, 0.3)));
      ctrl.copy(lift).lerp(tPos, 0.5).addScaledVector(camU, 0.35);
      tmpV.copy(gPos).lerp(lift, a);
      const u = b, iu = 1 - u;
      card.position.set(0, 0, 0).addScaledVector(tmpV, iu * iu).addScaledVector(ctrl, 2 * iu * u).addScaledVector(tPos, u * u);
      card.quaternion.copy(gQ).slerp(tQ, b);
      card.rotateZ(Math.sin(Math.PI * b) * 0.12);                                   // a little flutter mid-flight
      shadowMat.opacity = 0.42 * (1 - a);
      U.uBlur.value = 1 - ease(span(p, 0.3, 0.85));

      // dim the rest, light the stage
      const k = ease(span(p, 0.05, 0.7)), sk = ease(span(p, 0.35, 1));
      ovMat.uniforms.uK.value = k; ovMat.uniforms.uAspect.value = camera.aspect;
      sHemi.color.copy(hemi.color).lerp(tmpCol.set(0xffffff), k); sHemi.groundColor.copy(hemi.groundColor).lerp(tmpCol.set(0x9a8f88), k);
      sHemi.intensity = THREE.MathUtils.lerp(hemi.intensity, 0.55, k);
      sDir.color.copy(rim.color).lerp(tmpCol.set(0xfff4e6), k); sDir.intensity = THREE.MathUtils.lerp(rim.intensity, 0.45, k);
      sDir.target.position.copy(card.position);
      sDir.position.copy(card.position).add(tmpV2.copy(rim.position).normalize().lerp(tmpV.copy(camU).add(camF.clone().negate()).normalize(), k).multiplyScalar(5));
      U.uPoolK.value = sk;

      // spotlights from the top corners, swaying and crossing over the card
      const hh = d * tanV, hw = hh * camera.aspect;
      for (const s of spots) {
        s.beam.visible = sk > 0.002;
        if (!s.beam.visible) continue;
        const ph = s.side > 0 ? 1.9 : 0, sw = reduceMotion ? 0 : 1;
        const src = tmpV.copy(camera.position).addScaledVector(camF, d * 1.15)        // beyond the top corners, about as far away as the card
          .addScaledVector(camR, s.side * (hw * 1.3 + Math.sin(t * 0.5 + ph) * 0.05 * hw * sw)).addScaledVector(camU, hh * 1.45);
        const aim = tmpV2.copy(card.position)
          .addScaledVector(camR, (-s.side * 0.07 + Math.sin(t * 0.73 + ph) * 0.11 * sw) * W / 0.4)
          .addScaledVector(camU, (0.02 + Math.cos(t * 0.91 + ph * 1.3) * 0.08 * sw) * H / 0.486);
        (s.side < 0 ? U.uPoolA : U.uPoolB).value.copy(aim);
        const dir = aim.clone().sub(src), L = dir.length() * 1.18;
        s.beam.position.copy(src);
        s.beam.quaternion.setFromUnitVectors(DOWN, dir.normalize());
        s.beam.scale.set(0.2 * W / 0.4 * 1.18, L, 0.2 * W / 0.4 * 1.18);   // about half the card wide where it lands
        s.beam.material.uniforms.uK.value = sk;
        s.dust.material.uniforms.uK.value = sk; s.dust.material.uniforms.uTime.value = t;
      }

      if (state === 'closing' && p <= 0) {                                         // back on the tree
        state = 'idle';
        mount.add(card); card.position.set(0, 0, 0); card.quaternion.identity();
        bendTo(1); U.uBlur.value = 1; U.uPoolK.value = 0; shadowMat.opacity = 0.42;
        closeBtn.hidden = true; hero.classList.remove('pl-open');
      }
    }
    const tmpCol = new THREE.Color(), DOWN = new THREE.Vector3(0, -1, 0);

    // called right after the main render: dark overlay, then the stage on top
    function renderStage() {
      if (state === 'idle') return;
      renderer.autoClear = false;
      renderer.render(ovScene, ovCam);
      renderer.clearDepth();
      renderer.render(stage, camera);
      renderer.autoClear = true;
    }
    // a hit on the card counts only if the trunk isn't in front of it (seen from the other side)
    function visibleHit(ray, dist) { const h = ray.intersectObject(trunk, false)[0]; return !h || h.distance > dist - 0.02; }

    return {
      hit: [cardMesh, photoMesh, hitPad], open, close, update, renderStage, visibleHit,
      active: () => state !== 'idle',
      setHover(on) { hoverOn = on; },
      moving: () => state === 'opening' || state === 'closing',
    };
  })();

  /* ---------- reveal cards on scroll ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach((en, i) => {
      if (en.isIntersecting) { setTimeout(() => en.target.classList.add('in'), i * 90); io.unobserve(en.target); }
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.card').forEach(c => io.observe(c));

  /* ---------- side 2: wooden box holding a porcelain heart ----------
     Click it (from side 2) and the koala walks over, opens it, lifts the heart out, carries it to the
     middle and throws it at you piece by piece (8 pieces), then closes the box with a fresh heart inside.
     The heart is built as 8 pie slices of one height field, so before throwing it looks seamless. */
  const boxHit = [];
  const HeartBox = (() => {
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const BW = HBOX.w, BD = HBOX.d, BH = 0.85, WT = 0.08;      // outer width (x), depth (z), wall height, wall thickness
    const STAND_OFF = 1.3;                                         // koala origin this far in front of the box when it reaches in
    const HOLD_Z = 1.45;                                            // heart centre this far in front of the koala origin when carried

    // --- materials ---
    function woodTexture(rows) {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d'), ph = 256 / rows;
      for (let r = 0; r < rows; r++) {
        g.fillStyle = `hsl(${rand(23, 29)}, 50%, ${rand(32, 40)}%)`; g.fillRect(0, r * ph, 256, ph);
        for (let k = 0; k < 14; k++) {                               // grain
          g.strokeStyle = `rgba(60,30,12,${rand(0.08, 0.22)})`; g.lineWidth = rand(0.6, 1.6);
          const y = r * ph + rand(3, ph - 3); g.beginPath(); g.moveTo(0, y);
          for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + k) * rand(0.5, 2));
          g.stroke();
        }
        g.fillStyle = 'rgba(38,18,6,0.6)'; g.fillRect(0, r * ph, 256, 3);           // gap between planks
        g.fillStyle = 'rgba(255,215,160,0.14)'; g.fillRect(0, r * ph + 3, 256, 1.5);
      }
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
    }
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture(5), roughness: 0.85 });
    const woodLid = new THREE.MeshStandardMaterial({ map: woodTexture(7), roughness: 0.8, side: THREE.DoubleSide });
    const iron = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.5, metalness: 0.4 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd4a646, roughness: 0.32, metalness: 0.8 });
    const velvet = new THREE.MeshStandardMaterial({ color: 0x9e3438, roughness: 1 });
    const add = (geo, mat, x, y, z, parent) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };

    // --- the box (local +z = its front, which faces the picnic) ---
    const box = new THREE.Group(); box.position.set(HBOX.x, -2.5, HBOX.z); box.rotation.y = HBOX.rot; world.add(box);
    const inner = new THREE.Group(); box.add(inner);                 // rattles and wobbles; the box itself stays put
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    add(B(BW, WT, BD), wood, 0, WT / 2, 0, inner);                                  // bottom
    for (const s of [1, -1]) {
      add(B(BW, BH, WT), wood, 0, BH / 2, s * (BD / 2 - WT / 2), inner);             // front / back
      add(B(WT, BH, BD - 2 * WT), wood, s * (BW / 2 - WT / 2), BH / 2, 0, inner);    // ends
      for (const t of [1, -1]) add(B(0.14, BH + 0.02, 0.14), iron, s * (BW / 2 - 0.05), BH / 2, t * (BD / 2 - 0.05), inner);   // corner fittings
      for (const x of [-0.6, 0.6]) add(B(0.12, BH, 0.03), iron, x, BH / 2, s * (BD / 2 + 0.012), inner);                        // straps
      for (const y of [0.05, BH - 0.04]) {
        add(B(BW + 0.02, 0.07, 0.03), iron, 0, y, s * (BD / 2 + 0.012), inner);                                                  // rim bands
        add(B(0.03, 0.07, BD + 0.02), iron, s * (BW / 2 + 0.012), y, 0, inner);
      }
    }
    add(B(BW - 2 * WT, 0.12, BD - 2 * WT), velvet, 0, WT + 0.06, 0, inner);         // velvet bed
    add(B(0.24, 0.16, 0.03), brass, 0, BH - 0.15, BD / 2 + 0.028, inner);            // clasp plate
    const loop = add(new THREE.TorusGeometry(0.05, 0.016, 6, 14), brass, 0, BH - 0.2, BD / 2 + 0.05, inner); loop.rotation.y = Math.PI / 2;
    // domed lid on a hinge along the top of the back wall
    const lid = new THREE.Group(); lid.position.set(0, BH, -BD / 2); inner.add(lid);
    const dome = (r, len) => new THREE.CylinderGeometry(r, r, len, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0, BD / 2);
    add(dome(BD / 2, BW), woodLid, 0, 0, 0, lid);
    for (const x of [-0.6, 0.6, -BW / 2 + 0.05, BW / 2 - 0.05]) add(new THREE.CylinderGeometry(BD / 2 + 0.02, BD / 2 + 0.02, 0.1, 28, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0, BD / 2), iron, x, 0, 0, lid);
    add(B(BW + 0.02, 0.06, 0.04), iron, 0, 0.03, BD, lid);                           // front edge band
    add(B(0.2, 0.24, 0.035), brass, 0, -0.07, BD + 0.03, lid);                      // hasp hanging over the clasp
    // click target (invisible, a little bigger than the box)
    const hit = new THREE.Mesh(B(BW + 0.2, BH + BD / 2 + 0.25, BD + 0.2), hitMat);
    hit.position.y = (BH + BD / 2 + 0.25) / 2; hit.userData.heartBox = true; box.add(hit); boxHit.push(hit);

    // --- the heart: 8 interlocking pie slices ---
    const HS = 1.85 / 32;                                            // classic heart curve, 1.85 wide (about half the koala's height)
    const K = 12, J = 8 * K;                                         // outline points per slice, all round
    const FR = [0, 0.2, 0.38, 0.53, 0.66, 0.76, 0.84, 0.9, 0.945, 0.975, 0.993, 1], NR = FR.length - 1;
    const EDGE = 0.055, PUFF = 0.34;                                 // thin rounded rim, puffed centre (0.8 thick)
    const hgt = f => EDGE + PUFF * Math.sqrt(Math.max(0, 1 - f * f));
    const OL = [];
    for (let j = 0; j < J; j++) {
      const t = j / J * Math.PI * 2;
      OL.push(new THREE.Vector2(16 * Math.sin(t) ** 3 * HS, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * HS));
    }
    const cy = (Math.max(...OL.map(o => o.y)) + Math.min(...OL.map(o => o.y))) / 2;
    OL.forEach(o => { o.y -= cy; });                                 // centre the heart on its origin
    const CTR = new THREE.Vector2(0, 0.5 * HS - cy);                 // pie centre (every slice meets here)
    const oAt = j => OL[((j % J) + J) % J];
    const ptAt = (f, j) => { const o = oAt(j); return V3(CTR.x + f * (o.x - CTR.x), CTR.y + f * (o.y - CTR.y), hgt(f)); };
    // smooth normals over the whole front surface (so slices share them along their cuts: no seams)
    const NF = []; for (let i = 0; i <= NR; i++) { NF.push([]); for (let j = 0; j < J; j++) NF[i].push(V3()); }
    const e1 = V3(), e2 = V3(), cr = V3();
    for (let i = 0; i < NR; i++) for (let j = 0; j < J; j++) {
      const a = ptAt(FR[i], j), b = ptAt(FR[i], j + 1), c = ptAt(FR[i + 1], j), d = ptAt(FR[i + 1], j + 1);
      for (const [p, q, r, ids] of [[a, b, c, [[i, j], [i, j + 1], [i + 1, j]]], [b, d, c, [[i, j + 1], [i + 1, j + 1], [i + 1, j]]]]) {
        cr.crossVectors(e1.subVectors(q, p), e2.subVectors(r, p)); if (cr.z < 0) cr.negate();
        for (const [ii, jj] of ids) NF[ii][jj % J].add(cr);
      }
    }
    NF.forEach(row => row.forEach(n => n.normalize()));
    const rimN = j => {                                               // outward normal of the rim
      const t = oAt(j + 1).clone().sub(oAt(j - 1)), n = new THREE.Vector2(t.y, -t.x).normalize();
      if (n.dot(oAt(j).clone().sub(CTR)) < 0) n.negate();
      return V3(n.x, n.y, 0);
    };
    const flipZ = (v, s) => (s > 0 ? v : V3(v.x, v.y, -v.z));
    function tri(P, N, A, Bv, Cv, nA, nB, nC, want) {
      cr.crossVectors(e1.subVectors(Bv, A), e2.subVectors(Cv, A));
      if (cr.lengthSq() < 1e-12) return;
      if (cr.dot(want) < 0) { [Bv, Cv] = [Cv, Bv]; [nB, nC] = [nC, nB]; }
      P.push(A.x, A.y, A.z, Bv.x, Bv.y, Bv.z, Cv.x, Cv.y, Cv.z); N.push(nA.x, nA.y, nA.z, nB.x, nB.y, nB.z, nC.x, nC.y, nC.z);
    }
    const appendGeo = (P, N, g) => {                                  // merge decoration geometry into a slice
      const ng = g.index ? g.toNonIndexed() : g;
      P.push(...ng.attributes.position.array); N.push(...ng.attributes.normal.array); g.dispose(); if (ng !== g) ng.dispose();
    };
    const UP = V3(0, 0, 1), DOWN = V3(0, 0, -1);
    function slice(p) {
      const P = [], N = [], j0 = p * K, j1 = j0 + K;
      for (const s of [1, -1]) for (let i = 0; i < NR; i++) for (let j = j0; j < j1; j++) {    // front and back faces
        const v = (f, jj) => flipZ(ptAt(f, jj), s), n = (ii, jj) => flipZ(NF[ii][jj % J], s);
        const want = s > 0 ? UP : DOWN;
        tri(P, N, v(FR[i], j), v(FR[i], j + 1), v(FR[i + 1], j), n(i, j), n(i, j + 1), n(i + 1, j), want);
        tri(P, N, v(FR[i], j + 1), v(FR[i + 1], j + 1), v(FR[i + 1], j), n(i, j + 1), n(i + 1, j + 1), n(i + 1, j), want);
      }
      for (let j = j0; j < j1; j++) {                                // rim
        const a = ptAt(1, j), b = ptAt(1, j + 1), a2 = flipZ(a, -1), b2 = flipZ(b, -1), na = rimN(j), nb = rimN(j + 1);
        const want = na.clone().add(nb);
        tri(P, N, a, b, a2, na, nb, na, want); tri(P, N, b, b2, a2, nb, nb, na, want);
      }
      for (const [jw, inside] of [[j0, j0 + 1], [j1, j1 - 1]]) {     // the two cut faces (hidden while the heart is whole)
        const r = oAt(jw).clone().sub(CTR), perp = V3(r.y, -r.x, 0).normalize();
        const into = oAt(inside).clone().sub(CTR);
        if (perp.x * into.x + perp.y * into.y > 0) perp.negate();
        for (let i = 0; i < NR; i++) {
          const a = ptAt(FR[i], jw), b = ptAt(FR[i + 1], jw), a2 = flipZ(a, -1), b2 = flipZ(b, -1);
          tri(P, N, a, b, a2, perp, perp, perp, perp); tri(P, N, b, b2, a2, perp, perp, perp, perp);
        }
      }
      // embossed trim: a raised inner heart line, scroll curls and little beads round the border
      const ridge = []; for (let j = j0; j <= j1; j++) { const q = ptAt(0.8, j); q.z += 0.004; ridge.push(q); }
      appendGeo(P, N, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ridge), K * 2, 0.022, 6, false));
      const onBorder = (f, jf) => {                                  // surface point + frame at a fractional outline index
        const ja = Math.floor(jf), w = jf - ja, a = ptAt(f, ja), b = ptAt(f, ja + 1), q = a.lerp(b, w);
        const n = NF[7][ja % J].clone().lerp(NF[7][(ja + 1) % J], w).normalize();
        const u = ptAt(f, ja + 1).sub(ptAt(f, ja)).projectOnPlane(n).normalize(), v = V3().crossVectors(n, u);
        return { q, n, u, v };
      };
      [[0.28, 1], [0.72, -1]].forEach(([at, dir]) => {
        const { q, n, u, v } = onBorder(0.905, j0 + K * at), pts = [];
        for (let k = 0; k <= 3; k++) pts.push(q.clone().addScaledVector(u, -0.13 + k * 0.03 - 0.0).addScaledVector(v, 0.035 * dir * (1 - k / 3)).addScaledVector(n, 0.01));
        for (let k = 1; k <= 22; k++) {
          const s = k / 22, ang = dir * s * Math.PI * 2.6, rr = 0.06 * (1 - 0.82 * s);
          pts.push(q.clone().addScaledVector(u, Math.cos(ang) * rr - 0.02).addScaledVector(v, Math.sin(ang) * rr).addScaledVector(n, 0.012));
        }
        appendGeo(P, N, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.014, 5, false));
      });
      const bead = onBorder(0.955, j0 + K * 0.5);
      appendGeo(P, N, new THREE.SphereGeometry(0.026, 8, 6).translate(bead.q.x + bead.n.x * 0.012, bead.q.y + bead.n.y * 0.012, bead.q.z + bead.n.z * 0.012));
      // centre the slice on its own middle so it tumbles about itself when thrown
      const cx = V3(); for (let i = 0; i < P.length; i += 3) cx.add(V3(P[i], P[i + 1], P[i + 2])); cx.divideScalar(P.length / 3);
      for (let i = 0; i < P.length; i += 3) { P[i] -= cx.x; P[i + 1] -= cx.y; P[i + 2] -= cx.z; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.computeBoundingSphere();
      return { g, home: cx };
    }
    // glossy porcelain: a soft sky/grass reflection plus clearcoat
    const envTex = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 64;
      const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#c9d6e2'); gr.addColorStop(0.5, '#8d9aa6'); gr.addColorStop(0.56, '#7d7b74'); gr.addColorStop(1, '#55524c');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 64);
      const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping;
      const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
      return env;
    })();
    const porcelain = new THREE.MeshPhysicalMaterial({ color: 0xe8e4dd, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, envMap: envTex, envMapIntensity: 0.55 });
    const heart = new THREE.Group(), pieces = [], WP = [], WN = [];
    for (let p = 0; p < 8; p++) {
      const { g, home } = slice(p), m = new THREE.Mesh(g, porcelain);
      m.position.copy(home); m.userData.home = home; m.castShadow = true; m.receiveShadow = true;
      heart.add(m); pieces.push(m);
      const a = g.attributes.position.array;                          // also gather a whole heart (for the little thrown ones)
      for (let i = 0; i < a.length; i += 3) WP.push(a[i] + home.x, a[i + 1] + home.y, a[i + 2] + home.z);
      WN.push(...g.attributes.normal.array);
    }
    const wholeGeo = new THREE.BufferGeometry();
    wholeGeo.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wholeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(WN, 3));
    wholeGeo.computeBoundingSphere();
    // soft radial glow (white core, a faint cool rim so it still reads against the pale sky)
    const radial = stops => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [at, col] of stops) gr.addColorStop(at, col);
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
    };
    const glowTex = radial([[0, 'rgba(255,255,255,0.95)'], [0.35, 'rgba(255,255,255,0.55)'], [0.65, 'rgba(236,242,255,0.2)'], [1, 'rgba(230,238,255,0)']]);
    const haloTex = radial([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,0.85)'], [0.62, 'rgba(250,252,255,0.45)'], [0.82, 'rgba(240,245,255,0.14)'], [1, 'rgba(240,245,255,0)']]);   // the big heart's halo: strongest just outside its rim
    const glowSprite = (size, opacity, tex = glowTex) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity }));
      sp.scale.set(size, size, 1); return sp;
    };
    const HEART_GLOW = 3.6, heartGlow = glowSprite(HEART_GLOW, 0, haloTex);  // behind the big heart, follows it everywhere
    heartGlow.position.z = -0.12; heart.add(heartGlow);
    const ORDER = [1, 2, 3, 4, 5, 6, 7, 0];                          // bites go round the heart, starting at its upper right
    const IN_BOX_POS = V3(0, 0.42, 0.05), IN_BOX_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.15, 0, 0));
    const putInBox = () => { inner.add(heart); heart.position.copy(IN_BOX_POS); heart.quaternion.copy(IN_BOX_Q); heart.scale.setScalar(1); };
    putInBox();

    // --- held in the koala's hands (koala-local) ---
    const HOLD = V3(0, 0.12, HOLD_Z), HOLD_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0));
    const tV = V3(), tQ = new THREE.Quaternion(), liftFrom = V3(), liftFromQ = new THREE.Quaternion();
    let heartMode = 'box', liftT = 0, liftD = 1;
    function handTarget() {
      world.updateMatrixWorld(true);
      tV.copy(HOLD).applyMatrix4(koala.matrixWorld); world.worldToLocal(tV);
      tQ.copy(koala.quaternion).multiply(HOLD_Q);
    }

    // --- thrown pieces and sparkles ---
    const FLIGHT = 1.0, flights = [];
    const sparkTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,250,240,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c);
    })();
    const sparks = [];
    for (let i = 0; i < 64; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false; scene.add(s); sparks.push({ s, life: 0, max: 1, v: V3() });
    }
    function burstAt(p, count, size) {
      let n = 0;
      for (const sp of sparks) {
        if (sp.s.visible) continue;
        sp.s.visible = true; sp.s.position.copy(p); sp.life = 0; sp.max = rand(0.45, 0.85);
        sp.v.set(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)).multiplyScalar(rand(0.6, 1.4));
        const sc = size * rand(0.6, 1.4); sp.s.scale.set(sc, sc, 1);
        if (++n >= count) break;
      }
    }
    const burst = p => burstAt(p, 16, 0.14);
    const MINI = 0.36;                                               // a thrown heart is about a third of the big one
    const minis = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(wholeGeo, porcelain); m.visible = false; scene.add(m);
      m.add(glowSprite(3.6, 0.9)); minis.push(m);
    }
    const trail = [];                                                // falling-star trail: soft dots left behind each heart
    for (let i = 0; i < 220; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false; scene.add(s); trail.push({ s, life: 0, max: 1, size: 0.1 });
    }
    let trailNext = 0, trailLive = 0;
    const emitTrail = (pos, size) => {
      const d = trail[trailNext]; trailNext = (trailNext + 1) % trail.length;
      if (!d.s.visible) trailLive++;
      d.s.visible = true; d.s.position.copy(pos); d.life = 0; d.max = rand(0.4, 0.6); d.size = size;
    };
    const camF = V3(), camR = V3(), tP = V3();
    function throwPiece(n) {
      const m = pieces[ORDER[n]];
      if (!m.visible || m.parent !== heart) return;
      world.updateMatrixWorld(true);
      const p0 = m.getWorldPosition(V3());
      burst(p0);
      m.visible = false;                                             // the wedge leaves the big heart...
      const h = minis[n]; h.visible = true; h.position.copy(p0);     // ...and flies off as a little heart of its own
      heart.getWorldQuaternion(h.quaternion); h.scale.setScalar(0.01);
      camera.getWorldDirection(camF); camR.crossVectors(camF, camera.up).normalize();
      const side = n % 2 ? 1 : -1;
      const p2 = camera.position.clone().addScaledVector(camR, side * rand(1.4, 1.9)).addScaledVector(camera.up, rand(0.1, 0.6)).addScaledVector(camF, -0.4);   // just past the edge of the view
      const p1 = p0.clone().lerp(p2, 0.4); p1.y += rand(1.1, 1.6);   // a lob that rushes in at the end
      flights.push({ m: h, t: 0, p0, p1, p2, last: p0.clone(), axis: V3(rand(-0.35, 0.35), rand(-0.35, 0.35), 1).normalize(), spin: side * rand(3.5, 5) });   // spins mostly flat, so it reads as a heart
    }
    function reset() {                                                 // all pieces home, heart back in the box
      flights.length = 0;
      for (const m of pieces) { heart.add(m); m.position.copy(m.userData.home); m.quaternion.identity(); m.scale.setScalar(1); m.visible = true; m.castShadow = true; }
      for (const m of minis) m.visible = false;
      for (const d of trail) d.s.visible = false; trailLive = 0;
      putInBox(); heartMode = 'box';
    }

    // --- box animation state ---
    let lidGoal = 0, lidBase = 0, rattleIn = 3, rattleT = -1, hover = 0, hoverGoal = 0, throwT = -1;
    const clickable = () => sideSign() < 0 && !flip.on && !reduceMotion && !KB.heartBusy();
    function update(dt) {
      // a playful rattle every 3 s while it sits closed
      let wob = 0, kick = 0;
      if (lidGoal === 0 && heartMode === 'box' && lidBase > -0.02 && !reduceMotion) {
        rattleIn -= dt;
        if (rattleIn <= 0) { rattleT = 0; rattleIn = 3; }
      }
      if (rattleT >= 0) {
        rattleT += dt; const d = Math.exp(-rattleT * 6);
        wob = Math.sin(rattleT * 42) * d; kick = Math.abs(Math.sin(rattleT * 30)) * d;
        if (rattleT > 0.7) rattleT = -1;
      }
      inner.rotation.z = wob * 0.045; inner.rotation.x = Math.sin(rattleT * 37 + 1) * 0.015 * Math.abs(wob);
      inner.position.y = Math.abs(wob) * 0.03;
      lidBase += ((lidGoal ? -1.95 : 0) - lidBase) * Math.min(1, dt * 4);
      lid.rotation.x = lidBase - kick * 0.12;
      hover += ((hoverGoal && clickable() ? 1 : 0) - hover) * Math.min(1, dt * 8);
      inner.scale.setScalar(1 + hover * 0.035);
      // heart: lifted out, then carried
      if (heartMode === 'lift' || heartMode === 'held') {
        handTarget();
        if (heartMode === 'lift') {
          liftT += dt; const k = Math.min(1, liftT / liftD), e = k * k * (3 - 2 * k);
          heart.position.lerpVectors(liftFrom, tV, e); heart.quaternion.copy(liftFromQ).slerp(tQ, e);
          if (k >= 1) heartMode = 'held';
        } else { heart.position.copy(tV); heart.quaternion.copy(tQ); }
      }
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]; f.t += dt;
        const k = Math.min(1, f.t / FLIGHT), e = Math.pow(k, 1.5), u = 1 - e;
        f.m.position.set(0, 0, 0).addScaledVector(f.p0, u * u).addScaledVector(f.p1, 2 * u * e).addScaledVector(f.p2, e * e);
        f.m.rotateOnAxis(f.axis, f.spin * dt);
        const sc = MINI * Math.min(1, f.t / 0.15) * (1 + 2.2 * e * e);   // pops out, then swells as it rushes in
        f.m.scale.setScalar(sc);
        for (let j = 1; j <= 3; j++) emitTrail(tP.lerpVectors(f.last, f.m.position, j / 3), sc * 0.75);   // 3 dots a frame: no gaps
        f.last.copy(f.m.position);
        if (Math.random() < dt * 14) burstAt(f.m.position, 1, sc * 0.5);   // a few twinkles shed from the tail
        if (k >= 1) { f.m.visible = false; flights.splice(i, 1); }
      }
      for (const d of trail) {
        if (!d.s.visible) continue;
        d.life += dt; d.s.position.y -= 0.35 * dt;                   // the tail sinks a little, like a falling star
        const a = 1 - d.life / d.max, w = d.size * (0.25 + 0.75 * a);
        d.s.scale.set(w, w, 1); d.s.material.opacity = Math.max(0, a * 0.95);
        if (d.life >= d.max) { d.s.visible = false; trailLive--; }
      }
      // the big heart's glow: shows once the lid is open, shrinks as the pieces go
      let left = 0; for (const m of pieces) if (m.visible) left++;
      const open = heartMode === 'box' ? Math.min(1, lidBase / -1.4) : 1;
      heartGlow.material.opacity = 0.85 * open * Math.min(1, left / 3);
      const gs = HEART_GLOW * (0.45 + 0.55 * left / 8) * (1 + Math.sin(performance.now() * 0.0024) * 0.05);
      heartGlow.scale.set(gs, gs, 1); heartGlow.visible = heartGlow.material.opacity > 0.01;
      for (const sp of sparks) {
        if (!sp.s.visible) continue;
        sp.life += dt; sp.v.y -= 2.2 * dt; sp.s.position.addScaledVector(sp.v, dt);
        sp.s.material.opacity = Math.max(0, 1 - sp.life / sp.max);
        if (sp.life >= sp.max) sp.s.visible = false;
      }
      if (throwT >= 0) { throwT += dt; if (throwT > 0.5) throwT = -1; }
    }
    return {
      FRONT: V3(HBOX.x + Math.sin(HBOX.rot) * (BD / 2 + STAND_OFF), 0, HBOX.z + Math.cos(HBOX.rot) * (BD / 2 + STAND_OFF)),   // where the koala stands to reach in
      FACE: Math.atan2(-Math.sin(HBOX.rot), -Math.cos(HBOX.rot)),                // yaw that faces the box front
      update, clickable, reset,
      click() { if (clickable()) KB.requestHeart(); },
      setHover(on) { hoverGoal = on ? 1 : 0; },
      openLid() { lidGoal = 1; rattleT = -1; },
      closeLid() { lidGoal = 0; },
      lidClosed: () => lidBase > -0.03,
      startLift(d) {
        world.attach(heart); liftFrom.copy(heart.position); liftFromQ.copy(heart.quaternion);
        liftT = 0; liftD = d; heartMode = 'lift';
      },
      throwPiece, throwAnim() { throwT = 0; },
      throwPose: () => (throwT >= 0 ? throwT / 0.5 : 0),
      flightsDone: () => flights.length === 0,
      abort() { lidGoal = 0; reset(); throwT = -1; },
      moving: () => rattleT >= 0 || Math.abs(lidBase - (lidGoal ? -1.95 : 0)) > 0.003 || heartMode !== 'box' || flights.length > 0 || trailLive > 0 || throwT >= 0 || hover > 0.002 && hover < 0.998,
    };
  })();

  /* ---------- blown kisses: puffy red hearts that float from the paw toward the camera ---------- */
  const KissHearts = (() => {
    const sh = new THREE.Shape();                                   // classic heart outline, about 1 wide
    sh.moveTo(0, -0.42);
    sh.bezierCurveTo(-0.12, -0.3, -0.5, -0.05, -0.5, 0.17);
    sh.bezierCurveTo(-0.5, 0.42, -0.2, 0.52, 0, 0.3);
    sh.bezierCurveTo(0.2, 0.52, 0.5, 0.42, 0.5, 0.17);
    sh.bezierCurveTo(0.5, -0.05, 0.12, -0.3, 0, -0.42);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 4, curveSegments: 16 });
    geo.center();
    const pool = [];
    for (let i = 0; i < 120; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe8334f, emissive: 0x4a0010, roughness: 0.35, transparent: true }));
      m.visible = false; scene.add(m);
      pool.push({ m, life: 0, max: 1, size: 0.2, from: new THREE.Vector3(), to: new THREE.Vector3(), wob: 0, spin: 0 });
    }
    let next = 0, live = 0;
    const rt = new THREE.Vector3(), q = new THREE.Quaternion(), Zax = new THREE.Vector3(0, 0, 1);
    const camF = new THREE.Vector3(), camU = new THREE.Vector3();
    function spawn(at, count = 44) {
      camera.getWorldDirection(camF);
      rt.crossVectors(camF, camera.up).normalize(); camU.crossVectors(rt, camF);
      const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      for (let i = 0; i < count; i++) {
        const h = pool[next]; next = (next + 1) % pool.length;
        if (!h.m.visible) live++;
        h.m.visible = true; h.from.copy(at).addScaledVector(rt, rand(-0.15, 0.15)).addScaledVector(camU, rand(-0.12, 0.12));   // a small cluster round the paw
        const d = rand(1.0, 2.2), hh = tanH * d, hw = hh * camera.aspect;   // ends just in front of the lens, spread over the whole view
        h.to.copy(camera.position).addScaledVector(camF, d).addScaledVector(rt, rand(-1.15, 1.15) * hw).addScaledVector(camU, rand(-1.15, 1.15) * hh);
        h.m.position.copy(h.from);
        h.life = -i * 0.014;                                        // a quick stream rather than one clump
        h.max = rand(1.5, 2.1); h.size = rand(0.15, 0.34);
        h.wob = rand(0, Math.PI * 2); h.spin = rand(-2.5, 2.5);
        h.m.scale.setScalar(0.001);
      }
    }
    function update(dt) {
      if (!live) return;
      for (const h of pool) {
        if (!h.m.visible) continue;
        h.life += dt;
        if (h.life < 0) continue;                                   // still waiting its turn in the stream
        const k = Math.min(1, h.life / h.max), pop = Math.min(1, h.life / 0.18);
        h.m.position.lerpVectors(h.from, h.to, Math.pow(k, 1.3));     // gathers speed as it comes at you (it grows by perspective)
        h.m.scale.setScalar(h.size * pop * (1.15 - 0.15 * pop));
        h.m.quaternion.copy(camera.quaternion).multiply(q.setFromAxisAngle(Zax, Math.sin(h.life * 4 + h.wob) * 0.35 + h.spin * h.life * 0.2));
        h.m.material.opacity = k < 0.86 ? 1 : Math.max(0, 1 - (k - 0.86) / 0.14);   // the screen fills, then they melt away
        if (h.life >= h.max) { h.m.visible = false; live--; }
      }
    }
    return { spawn, update, moving: () => live > 0 };
  })();

  /* ---------- koala behaviours: a small state machine ----------
     DEFAULT (sitting on the low branch, dancing in its seat; it used to wave, see DEFAULT: WAVING) always plays first.
     NOTE: the side-1 behaviour rounds below are switched off for now (see SIDE 1 BEHAVIOURS): the koala stays home and dances. After it, the three
     behaviours play in a Fisher–Yates shuffled order, with a short DEFAULT rest at home
     between them; each finished round draws a new order. A behaviour is a list of steps
     (hop, walk, hold) that each start from wherever the koala is, so it never teleports.
     All spots come from the real branch / ground coordinates above.
     Testing: ?koala=hide | hop | walk makes that behaviour come first (add &kspeed=3 to run faster). */
  const KB = (() => {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const GROUND_Y = ground.position.y;
    const STAND_Y = GROUND_Y + Math.max(legL.drop, legR.drop);     // koala origin height when standing on the grass
    const HOME = V(0, 0.05, 0);                                     // the original sitting spot
    // top of a tapered branch (cylinderBetween(a, b, r0, r1)) at fraction u from its base
    const branchTop = (a, b, r0, r1, u) => new THREE.Vector3().lerpVectors(a, b, u).add(V(0, r0 + (r1 - r0) * u, 0));
    const U_HOME = (branchStart.x - HOME.x) / (branchStart.x - branchEnd.x);
    const SIT = HOME.clone().sub(branchTop(branchStart, branchEnd, 0.3, 0.14, U_HOME));   // koala origin relative to the bark it sits on
    // a spot on the sitting branch, x along it (the scene has no other perch that is clear of the
    // leafy twigs, the jar, the mailbox and the trunk, so all hopping stays on this branch)
    const onBranch = x => branchTop(branchStart, branchEnd, 0.3, 0.14, (branchStart.x - x) / (branchStart.x - branchEnd.x)).add(SIT);
    // the furthest it can shuffle along it and stay clear on every screen size, even when a gust swings
    // the tall left twig toward it (measured; at -0.15 that twig already brushes the koala)
    const SIDE_SEAT = onBranch(-0.1);
    const WALK_Z = -3.1;                         // lane behind the tree: open grass, clear of the trunk even sideways on
    const BACK_LANE = V(-1.0, STAND_Y, WALK_Z);  // landing spot behind both branches
    const HIDE_SPOT = V(1.4, STAND_Y, -4.2);     // straight behind the trunk as seen from the camera
    const FLOOR_SIT_LEGS = 0.55;                 // rad the legs lift forward on the flat carpet: paws rest on the cloth (measured)
    const SEAT_ABOVE = 1.34;                     // origin height above the cloth when sitting: lowest body point is 1.36 below it, so it sinks 0.02 into the cloth

    const pose = {
      pos: HOME.clone(), yaw: 0, yawGoal: 0, roll: 0.04, rollGoal: 0.04,
      stand: 0, standGoal: 0, walk: 0, walkGoal: 0, phase: 0,
      squash: 0, squeeze: 0, squeezeGoal: 0, lean: 0, leanGoal: 0,
      sit: 0, sitGoal: 0,          // 1 = sitting on the flat picnic carpet (legs raised forward instead of dangling)
      glance: 0, glanceGoal: 0,    // 1 = head turned toward the side-2 camera (over the shoulder if it has its back to it)
      bow: 0, bowGoal: 0,          // forward bend from the feet (reaching into the box)
      hold: 0, holdGoal: 0,        // 1 = both arms forward, carrying the heart
    };
    koala.rotation.order = 'YXZ';  // turn, then bow forward, then roll (same as before while bow is 0)
    const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    const tmpD = new THREE.Vector3();

    /* steps: each factory returns a fresh step object when the step begins */
    const set = props => () => ({ update() { Object.assign(pose, props); return true; } });
    const hold = (sec, fn) => () => { let t = 0; return { pausable: true, update(dt) { t += dt; if (fn) fn(t, dt); return t >= sec; } }; };
    const face = yaw => () => ({ pausable: true, update() { pose.yawGoal = yaw; return Math.abs(angDiff(pose.yaw, yaw)) < 0.08; } });
    // parabolic hop: anticipation squash, stretched take-off, arc, squashed landing that springs back
    function hop(to, o = {}) {
      return () => {
        const from = pose.pos.clone(), dist = from.distanceTo(to);
        const h = o.h != null ? o.h : 0.55 + dist * 0.14;
        const prep = 0.34, air = o.air || 0.4 + Math.sqrt(dist) * 0.17 + h * 0.08, land = 0.5;
        // turn toward the jump (o.turn < 1: only partly; 0 keeps facing the same way)
        const dir = Math.hypot(to.x - from.x, to.z - from.z) > 0.3 ? Math.atan2(to.x - from.x, to.z - from.z) : pose.yaw;
        const heading = pose.yaw + angDiff(pose.yaw, dir) * (o.turn != null ? o.turn : 1);
        const sq = o.squash != null ? o.squash : 1;          // squash & stretch strength (smaller on the branch: there is little room)
        const yawEnd = o.yawEnd != null ? o.yawEnd : heading;
        let t = 0;
        return {
          lock: false,                                        // once airborne a side switch waits until it has landed
          ownsSquash: true,
          update(dt) {
            t += dt;
            this.lock = t >= prep;                            // the crouch before take-off can still be called off
            if (t < prep) {                                   // crouch and turn toward the jump
              const k = t / prep;
              pose.squash = -0.2 * sq * Math.sin(k * Math.PI * 0.5);
              pose.yawGoal = heading;
              return false;
            }
            if (t < prep + air) {                             // in the air
              const s = (t - prep) / air;
              pose.pos.lerpVectors(from, to, s);
              pose.pos.y += 4 * h * s * (1 - s);
              pose.squash = 0.15 * sq * Math.cos(Math.PI * s);  // stretched on the way up, tucking for the landing
              if (s > 0.45) { pose.standGoal = o.stand != null ? o.stand : pose.standGoal; pose.yawGoal = yawEnd; }
              return false;
            }
            const k = Math.min(1, (t - prep - air) / land);   // landing bounce (damped spring)
            pose.pos.copy(to);
            pose.squash = -0.24 * sq * Math.exp(-5 * k) * Math.cos(k * 11);
            if (k >= 1) { pose.squash = 0; return true; }
            return false;
          },
        };
      };
    }
    // walk on the grass: turn on the spot (stepping) until facing the target, then walk, easing in and out
    function walkTo(to, speed = 1.5) {
      return () => ({
        pausable: true,
        update(dt) {
          pose.standGoal = 1;
          tmpD.subVectors(to, pose.pos); tmpD.y = 0;
          const dist = tmpD.length();
          if (dist < 0.03) { pose.pos.x = to.x; pose.pos.z = to.z; pose.walkGoal = 0; return true; }
          pose.walkGoal = 1;
          const want = Math.atan2(tmpD.x, tmpD.z), turn = angDiff(pose.yaw, want);
          // a U-turn goes round by facing the viewer (a happy glance) instead of showing its back
          pose.yawGoal = Math.abs(turn) > 2.3 && Math.abs(pose.yaw) < 2 ? 0 : want;
          if (Math.abs(turn) < 0.6) {
            const v = speed * pose.walk * Math.min(1, 0.3 + dist / 0.6);
            pose.pos.addScaledVector(tmpD, Math.min(dist, v * dt) / dist);
          }
          pose.pos.y += (STAND_Y - pose.pos.y) * Math.min(1, dt * 10);
          return false;
        },
      });
    }
    // hiding: peek out to one side or the other every couple of seconds
    function peek() {
      let next = rand(0.8, 1.4), side = Math.random() < 0.5 ? -1 : 1, out = false;
      return (t) => {
        if (t < next) return;
        out = !out;
        if (out) side = Math.random() < 0.7 ? -side : side;
        pose.leanGoal = out ? side : 0;
        next = t + (out ? rand(1.0, 1.5) : rand(1.2, 2.2));
      };
    }

    /* ---------- side 2: the picnic ----------
       When the view swings round behind the tree the koala notices (2 s), turns round to face you
       (hopping down off the back of the branch if it is up there, turning as it goes: turning on the
       branch itself would push its arms into the trunk), waves (3 s), walks onto the carpet and sits
       until you swing back. Then it stands up, walks back, hops home and carries on as usual. */
    const FACE_BACK = Math.atan2(Math.sin(PICNIC.rot), Math.cos(PICNIC.rot));   // facing the side-2 camera
    const picnicPt = (lx, lz, y) => {                     // picnic design coords → world
      const c = Math.cos(PICNIC.rot), sn = Math.sin(PICNIC.rot), S = PICNIC.size;
      return V(PICNIC.x + (lx * c + lz * sn) * S, y, PICNIC.z + (-lx * sn + lz * c) * S);
    };
    const SEAT = picnicPt(-0.57, -0.2, STAND_Y);          // left part of the carpet; seated it fills x -2.0…0.7, z -1.4…1.4 of the 4.5 × 3.3 cloth, clear of the food
    const SEAT_Y = GROUND_Y + 0.018 * PICNIC.size + SEAT_ABOVE;   // origin height sitting on the cloth
    const APPROACH = V(0.3, STAND_Y, -3.6);               // waypoint between the lane and the seat, well right of the basket
    // stop and notice the camera arriving: ears flick, a little surprised perk, head turns to look
    const notice = sec => () => {
      let t = 0, flicked = false;
      return { pausable: true, ownsSquash: true, update(dt) {
        pose.walkGoal = 0; pose.glanceGoal = 1;
        if (!flicked) { earWiggle.v = 1; flicked = true; }
        if (flip.on) { pose.squash *= Math.exp(-10 * dt); return false; }   // the 2 s start once the camera has arrived
        t += dt;
        pose.squash = t < 0.4 ? 0.07 * Math.sin(Math.PI * t / 0.4) : 0;
        return t >= sec;
      } };
    };
    // turn on the spot (little steps if standing)
    const turnTo = yaw => () => ({ pausable: true, update() {
      const d = Math.abs(angDiff(pose.yaw, yaw));
      pose.yawGoal = yaw; pose.walkGoal = pose.stand > 0.5 && d > 0.15 ? 0.6 : 0;
      return d < 0.08 && pose.walk < 0.15;
    } });
    const wave = sec => () => { let t = 0; return { pausable: true, update(dt) {
      if (t === 0) startWave(sec);
      pose.glanceGoal = 0; pose.walkGoal = 0; t += dt;
      return t >= sec;
    } }; };
    // sit down onto the carpet (toSit 1) or stand up from it (0): height, legs and posture move together, eased
    const posture = (toSit, D) => () => {
      let t = 0; const y0 = pose.pos.y, st0 = pose.stand, si0 = pose.sit, y1 = toSit ? SEAT_Y : STAND_Y;
      return { update(dt) {
        t += dt; const k = Math.min(1, t / D), e = k * k * (3 - 2 * k);
        pose.walkGoal = 0;
        pose.pos.y = y0 + (y1 - y0) * e;
        pose.stand = pose.standGoal = st0 + ((toSit ? 0 : 1) - st0) * e;
        pose.sit = pose.sitGoal = si0 + (toSit - si0) * e;
        return k >= 1;
      } };
    };
    const settle = () => () => { let t = 0; return { ownsSquash: true, update(dt) {   // soft squash as it plops down
      t += dt; pose.squash = -0.06 * Math.exp(-6 * t) * Math.cos(t * 12);
      if (t >= 0.5) { pose.squash = 0; return true; } return false;
    } }; };
    // seated at the picnic: 4 s later it starts blowing kisses to the camera, one every 3 s for 30 s,
    // then just sits. kissT is the time into the current kiss (KISS.DUR long), -1 between kisses.
    const sitStay = () => () => { let t = 0; return { pausable: true, idle: true, kissT: -1, kissOn: false, update(dt) {
      Object.assign(pose, { standGoal: 0, sitGoal: 1, walkGoal: 0, glanceGoal: 0, yawGoal: FACE_BACK });
      if (pose.sit > 0.95) t += dt;                                 // the clock starts once it is properly seated
      const s = t - KISS.DELAY, prev = this.kissT;
      const k = Math.floor(s / KISS.EVERY), into = s - k * KISS.EVERY;   // which kiss, and how far into it
      this.kissOn = s >= 0 && s < KISS.FOR;
      this.kissT = s >= 0 && k * KISS.EVERY < KISS.FOR && into < KISS.DUR ? into : -1;
      if (this.kissT >= KISS.FLING && (prev < KISS.FLING || prev > this.kissT)) {   // the paw swings out: hearts!
        kissBurst = true;                                             // the render loop releases them from the paw
      }
      return false;
    } }; };
    const onBranchNow = () => pose.pos.y > STAND_Y + 0.2;
    /* the heart box: walk over, open it, lift the heart out, carry it to the middle, throw it in 8 pieces */
    const BOX_FRONT = V(HeartBox.FRONT.x, STAND_Y, HeartBox.FRONT.z);
    const CENTER = V(SEAT.x, STAND_Y, SEAT.z);            // middle of the picnic, middle of the side-2 view
    const boxReach = () => () => { let t = 0; return { update(dt) {
      if (t === 0) HeartBox.openLid();
      t += dt; pose.walkGoal = 0; pose.yawGoal = HeartBox.FACE;
      if (t > 0.35) { pose.bowGoal = 0.42; pose.holdGoal = 0.8; }   // lid swings open, then it leans in and reaches down
      return t >= 1.4;
    } }; };
    const boxLift = () => () => { let t = 0; return { update(dt) {
      if (t === 0) HeartBox.startLift(0.9);
      t += dt; pose.bowGoal = 0; pose.holdGoal = 1;           // straightens up with the heart in both hands
      return t >= 1.0;
    } }; };
    const THROW_AT = [0.5, 1.7, 2.9, 4.1, 5.0, 5.9, 6.8, 7.7];   // pieces 1-4 every 1.2 s, then 5-8 a little quicker (0.9 s)
    const throwAll = () => () => { let t = 0, n = 0, a = 0; return { update(dt) {
      t += dt; pose.walkGoal = 0; pose.holdGoal = 1; pose.yawGoal = FACE_BACK;
      while (a < 8 && t >= THROW_AT[a] - 0.22) { HeartBox.throwAnim(); a++; }   // the arm swings just before each piece leaves
      while (n < 8 && t >= THROW_AT[n]) { HeartBox.throwPiece(n); n++; }
      return n >= 8 && HeartBox.flightsDone() && t >= THROW_AT[7] + 0.5;
    } }; };
    const boxReset = () => () => { let t = 0, closing = false; return { update(dt) {
      t += dt; pose.holdGoal = 0;
      if (t >= 0.6 && !closing) { HeartBox.closeLid(); closing = true; }   // a short pause, then the lid shuts
      if (closing && HeartBox.lidClosed()) { HeartBox.reset(); return true; }    // a fresh heart waits inside for next time
      return false;
    } }; };
    let heartReq = false;
    let kissBurst = false;
    const KISS = { DELAY: 4, EVERY: 3, FOR: 30, DUR: 2.0, FLING: 1.12 };   // FLING: hearts leave once the paw has swung out   // seconds
    const toSeat = () => (pose.pos.x < 0.3 ? [walkTo(APPROACH), walkTo(SEAT)] : [walkTo(SEAT)]);   // from the left, go round so it never brushes the basket
    const PLANS = {
      PICNIC: () => {
        Object.assign(pose, { rollGoal: 0.04, leanGoal: 0, squeezeGoal: 0, walkGoal: 0, yawGoal: pose.yaw, bowGoal: 0, holdGoal: 0 });   // stop whatever it was doing (let go of the trunk if hiding)
        const sitDown = [turnTo(FACE_BACK), posture(1, 0.9), settle()];
        if (!onBranchNow() && Math.hypot(pose.pos.x - SEAT.x, pose.pos.z - SEAT.z) < 0.3)   // already at the carpet (swung back and forth)
          return [...sitDown, wave(3), sitStay()];
        const s = [notice(2)];
        if (onBranchNow()) s.push(hop(BACK_LANE, { h: 1.5, stand: 1, yawEnd: FACE_BACK }));   // turn round while hopping down
        else s.push(turnTo(FACE_BACK));
        s.push(wave(3), ...toSeat(), ...sitDown, sitStay());
        return s;
      },
      HEART: () => {
        Object.assign(pose, { rollGoal: 0.04, leanGoal: 0, squeezeGoal: 0, walkGoal: 0, glanceGoal: 0, yawGoal: pose.yaw });
        const s = [];
        if (pose.sit > 0.02 || pose.pos.y < STAND_Y - 0.02) s.push(posture(0, 0.8));   // stand up off the carpet
        if (pose.pos.x < -1.5) s.push(walkTo(APPROACH));                              // never brush the basket
        s.push(walkTo(BOX_FRONT), turnTo(HeartBox.FACE), boxReach(), boxLift(), hold(0.25),
          walkTo(CENTER), turnTo(FACE_BACK), throwAll(), boxReset());
        return s;
      },
      RETURN: () => {
        Object.assign(pose, { glanceGoal: 0, rollGoal: 0.04, leanGoal: 0, squeezeGoal: 0, yawGoal: pose.yaw, bowGoal: 0, holdGoal: 0 });
        if (onBranchNow()) return pose.pos.distanceTo(HOME) > 0.05 ? [hop(HOME, { h: 0.25, turn: 0, squash: 0.35, yawEnd: 0 })] : [face(0)];
        const s = [];
        if (pose.sit > 0.02 || pose.pos.y < STAND_Y - 0.02) s.push(posture(0, 0.8));   // stand up first
        if (pose.pos.z < -4.2) s.push(walkTo(APPROACH));                    // off the carpet on the side away from the basket
        s.push(walkTo(BACK_LANE), hop(HOME, { h: 1.5, stand: 0, yawEnd: 0 }));
        return s;
      },
    };

    /* the behaviours (built fresh each time, so random parts differ every visit) */
    const BEHAVIOURS = {
      HIDE_BEHIND_TREE: () => [
        hop(BACK_LANE, { h: 1.5, stand: 1 }),          // hop down off the back of the branch
        walkTo(HIDE_SPOT, 1.3),
        face(0),
        set({ rollGoal: -0.22, squeezeGoal: 1 }),      // press against the leaning trunk, suck in the tummy
        hold(rand(7, 9.5), peek()),
        set({ leanGoal: 0, rollGoal: 0.04, squeezeGoal: 0 }),
        hold(0.6),
        walkTo(BACK_LANE, 1.3),
        hop(HOME, { h: 1.5, stand: 0, yawEnd: 0 }),
      ],
      BRANCH_HOP: () => {
        // happy hopping on its own branch, in a random order: a big jump, little shuffle hops along
        // the branch and back, and a few quick bounces. It keeps facing you (turning in the air would
        // swing the floppy hat into the twigs) and jumps stay low enough to keep the hat on screen.
        const S = 0.35;                                  // gentle squash & stretch keeps it clear of the leaves and the screen top
        const moves = shuffled([
          () => [hop(HOME, { h: 0.38, air: 0.62, squash: S })],
          () => [hop(SIDE_SEAT, { h: 0.3, turn: 0, squash: S }), hold(rand(0.4, 0.8)), hop(HOME, { h: 0.3, turn: 0, squash: S }),
                 hold(rand(0.3, 0.6)), hop(SIDE_SEAT, { h: 0.25, turn: 0, squash: S }), hop(HOME, { h: 0.25, turn: 0, squash: S })],
          () => [hop(HOME, { h: 0.25, squash: S }), hop(HOME, { h: 0.32, squash: S }), hop(HOME, { h: 0.25, squash: S })],
        ]);
        const steps = [];
        for (const m of moves) steps.push(...m(), hold(rand(0.6, 1.2)));
        return steps;
      },
      HAPPY_WALK: () => {
        // a stroll along the open grass behind the tree, left to right and back. The trunk and the
        // low branch hide it now and then as it passes behind them. Both ends stay on screen on
        // every aspect ratio (the left one just reaches the low bush behind the lane).
        const d = camera.userData.dist || 12.5;
        const edge = (camera.userData.halfW || 6) * (d - WALK_Z) / d - 1.6;
        const left = V(-THREE.MathUtils.clamp(edge, 1.4, 2.6), STAND_Y, WALK_Z), right = V(THREE.MathUtils.clamp(edge, 1.4, 2.7), STAND_Y, WALK_Z);
        return [
          hop(BACK_LANE, { h: 1.5, stand: 1 }),        // hop down off the back of the branch
          walkTo(left), walkTo(right), walkTo(left), walkTo(BACK_LANE),
          hop(HOME, { h: 1.5, stand: 0, yawEnd: 0 }),
        ];
      },
    };
    const ALIAS = { hide: 'HIDE_BEHIND_TREE', hop: 'BRANCH_HOP', walk: 'HAPPY_WALK' };

    let queue = [], qi = 0, last = null;
    function newRound() {
      queue = shuffled(Object.keys(BEHAVIOURS));
      if (queue[0] === last) queue.push(queue.shift());   // never the same behaviour twice in a row
      qi = 0;
    }
    newRound();
    const forced = ALIAS[(location.search.match(/[?&]koala=(\w+)/) || [])[1]];
    if (forced) { queue.splice(queue.indexOf(forced), 1); queue.unshift(forced); }
    const DBG = forced ? (window.KOALA_DEBUG = { freeze: false, get state() { return state; }, get step() { return si; }, pose,
      advance(sec) { const f = this.freeze; this.freeze = false; for (let i = 0; i < sec * 30; i++) { update(1 / 30); HeartBox.update(1 / 30); KissHearts.update(1 / 30); } this.freeze = f; } }) : null;
    const SPEED = forced ? +(location.search.match(/[?&]kspeed=([\d.]+)/) || [])[1] || 1 : 1;   // testing only: run the behaviours faster

    let state = 'DEFAULT', steps = null, si = 0, cur = null;
    let homeLeft = 6;                                     // seconds the koala sits and waves before the first behaviour

    function begin(name) {
      state = name; steps = (BEHAVIOURS[name] || PLANS[name])(); si = 0; cur = steps[0]();
    }
    function goHome() {
      if (BEHAVIOURS[state]) last = state;
      state = 'DEFAULT'; steps = cur = null; homeLeft = rand(5, 7);
      Object.assign(pose, { standGoal: 0, walkGoal: 0, yawGoal: 0, rollGoal: 0.04, leanGoal: 0, squeezeGoal: 0, sitGoal: 0, glanceGoal: 0, bowGoal: 0, holdGoal: 0 });
    }

    let pokedAt = -1e9;                                   // last time the koala was clicked (react())
    function update(dt) {
      if (DBG && DBG.freeze) return;
      dt *= SPEED;
      const talking = performance.now() - pokedAt < 3500;  // just clicked: stop and wave back for a moment
      const busy = talking || zoomId || JR.mode !== 'idle' || (postcardUI && !pcEl.hidden) || dragging || flip.on;
      // which side is the camera on? side 2 → go to the picnic; back to side 1 → come home.
      // A hop in progress always finishes first; every other step can hand over at any moment.
      if (!reduceMotion && !(cur && cur.lock)) {
        const wantPicnic = sideSign() < 0;
        if (wantPicnic && state !== 'PICNIC' && state !== 'HEART') begin('PICNIC');
        else if (!wantPicnic && (state === 'PICNIC' || state === 'HEART')) {
          if (state === 'HEART') HeartBox.abort();               // swung away mid-way: put the heart back, shut the box
          heartReq = false; begin('RETURN');
        } else if (wantPicnic && heartReq && state === 'PICNIC' && !onBranchNow()) { heartReq = false; begin('HEART'); }
      }
      if (!(sideSign() < 0)) heartReq = false;
      if (state === 'DEFAULT') {
        // ===== SIDE 1 BEHAVIOURS START (commented out: on side 1 the koala just dances the whole time) =====
        // To bring back the shuffled hop (BRANCH_HOP), happy walk (HAPPY_WALK) and hide (HIDE_BEHIND_TREE)
        // rounds, uncomment these lines. The side-2 picnic / notice / heart plans are not affected.
        // if (!busy && !reduceMotion) homeLeft -= dt;
        // if (homeLeft <= 0) {
        //   if (qi >= queue.length) newRound();
        //   begin(queue[qi++]);
        // }
        // ===== SIDE 1 BEHAVIOURS END =====
      } else if (cur.pausable && talking && state !== 'HEART') {
        // someone clicked the koala: stop, turn to them and wave, then carry on
        pose.walkGoal = 0; pose.yawGoal = sideSign() > 0 ? 0 : Math.PI;
      } else if (cur.update(dt)) {
        si++;
        if (si < steps.length) cur = steps[si](); else if (state === 'HEART') begin('PICNIC'); else goHome();   // after the heart: back to the picnic
      }

      // smooth everything toward its goal so switching states never snaps
      const k = n => Math.min(1, dt * n);
      pose.yaw += angDiff(pose.yaw, pose.yawGoal) * k(6);
      pose.yaw = Math.atan2(Math.sin(pose.yaw), Math.cos(pose.yaw));   // keep it in -π..π (same rotation, no drift over many rounds)
      pose.roll += (pose.rollGoal - pose.roll) * k(4);
      pose.stand += (pose.standGoal - pose.stand) * k(5);
      pose.walk += (pose.walkGoal - pose.walk) * k(6);
      pose.squeeze += (pose.squeezeGoal - pose.squeeze) * k(3);
      pose.lean += (pose.leanGoal - pose.lean) * k(4);
      pose.sit += (pose.sitGoal - pose.sit) * k(4);
      if (!(cur && cur.ownsSquash)) pose.squash *= Math.exp(-10 * dt);   // a called-off crouch springs back instead of sticking
      pose.glance += (pose.glanceGoal - pose.glance) * k(4);
      pose.bow += (pose.bowGoal - pose.bow) * k(3);
      pose.hold += (pose.holdGoal - pose.hold) * k(4);
      if (pose.walk > 0.01) pose.phase += dt * Math.PI * 2 * 1.55 * pose.walk;   // ~1.5 strides per second
    }

    function poseLeg(L, stand, swing, sit) {
      const r = L.stand * stand + swing - FLOOR_SIT_LEGS * sit;   // floor sitting: legs raised forward off the cloth
      L.leg.rotation.x = r;
      L.foot.rotation.x = -r * 0.85;                      // keep the sole roughly flat
    }
    // write the pose into the koala's transforms (b = the click bounce spring)
    function apply(b) {
      const p = pose, sw = Math.sin(p.phase);
      const legAmp = 0.5 * p.walk;
      // body bob: feet stay planted as the legs spread, plus a cheerful hop in each step
      const bob = (-0.95 * (1 - Math.cos(legAmp * sw)) + Math.abs(Math.cos(p.phase)) * 0.09) * p.walk;
      const sy = 1 + p.squash;
      const feet = -THREE.MathUtils.lerp(1.4, legL.drop, p.stand);       // lowest point under the origin
      const bowF = -feet * Math.sin(p.bow), bowY = feet * (1 - Math.cos(p.bow));   // bend about the feet, so they stay planted
      koala.position.set(
        p.pos.x + p.lean * 0.55 + Math.sin(p.yaw) * bowF,
        p.pos.y + bob + feet * (1 - sy) + Math.max(0, b) * 0.12 + Math.abs(p.lean) * 0.06 + bowY,
        p.pos.z + Math.cos(p.yaw) * bowF);
      koala.rotation.set(p.bow, p.yaw, p.roll + sw * 0.05 * p.walk - p.lean * 0.2);
      const sx = (1 - b * 0.035 - p.squash * 0.45) * (1 - p.squeeze * 0.12);
      koala.scale.set(sx, (1 + b * 0.07) * sy, 1 - b * 0.035 - p.squash * 0.45);

      poseLeg(legL, p.stand, sw * legAmp, p.sit);
      poseLeg(legR, p.stand, -sw * legAmp, p.sit);
      head.rotation.z += Math.sin(p.phase * 0.5) * 0.09 * p.walk - p.lean * 0.18;   // happy head tilt, lean into the peek
    }

    return {
      update, apply, pose,
      poke() { pokedAt = performance.now(); },
      atHome: () => state === 'DEFAULT' && pose.pos.distanceToSquared(HOME) < 0.01,
      atPicnic: () => state === 'PICNIC' && !!cur && !!cur.idle,
      kiss: () => (state === 'PICNIC' && cur && cur.kissT >= 0 ? cur.kissT : -1),   // time into the current blown kiss, or -1
      kissing: () => state === 'PICNIC' && !!cur && !!cur.kissOn,
      takeKissBurst() { const b = kissBurst; kissBurst = false; return b; },
      requestHeart() { if (!heartReq && state !== 'HEART') heartReq = true; },
      heartBusy: () => heartReq || state === 'HEART',
      // head turn toward the side-2 camera while noticing it (as far as a neck can turn)
      glance: () => pose.glance * THREE.MathUtils.clamp(angDiff(pose.yaw, FACE_BACK), -1.1, 1.1),
      // still moving or still settling into a pose?
      moving: () => {
        const e = 0.002, p = pose;
        return (state !== 'DEFAULT' && !(cur && cur.idle)) || (cur && cur.kissT >= 0) || p.walk > 0.01 || Math.abs(p.squash) > e
          || Math.abs(p.sit - p.sitGoal) > e || Math.abs(p.glance - p.glanceGoal) > e
          || Math.abs(p.bow - p.bowGoal) > e || Math.abs(p.hold - p.holdGoal) > e
          || Math.abs(angDiff(p.yaw, p.yawGoal)) > e || Math.abs(p.roll - p.rollGoal) > e || Math.abs(p.stand - p.standGoal) > e
          || Math.abs(p.squeeze - p.squeezeGoal) > e || Math.abs(p.lean - p.leanGoal) > e;
      },
      get state() { return state; },
    };
  })();

  // arm rotations that put each paw on a side of the carried heart (shoulder -> paw, aimed at the heart's rim)
  const armAim = (paw, shoulder, target) => new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(
    paw.clone().normalize(), target.clone().sub(shoulder).normalize()));
  const HOLD_ARM_L = armAim(new THREE.Vector3(-0.35, -0.9, -0.25), armL.position, new THREE.Vector3(-0.93, 0.08, 1.4));
  const HOLD_ARM_R = armAim(new THREE.Vector3(0.35, -0.9, -0.25), armR.position, new THREE.Vector3(0.93, 0.08, 1.4));
  // blown kiss: the (hanging-shape) left paw at the mouth, then flung out to the side toward the camera
  const ARM_L_BASE = armL.position.clone(), ARM_R_BASE = armR.position.clone();
  const KISS_JOINT_S = 0.9;                                        // the kiss's shoulder joint: this far up the sleeve's axis (deep in the sweater)
  const KISS_OUT_DIR = new THREE.Vector3(-0.55, 0.7, 0.5).normalize();   // flung up, out and toward the camera (body space)
  const KISS_LIPS = (() => {                                       // middle of the smile, a paw's half-depth in front of it (head-local)
    const y = -0.34, z = HC * Math.sqrt(1 - (y / HB) ** 2), n = new THREE.Vector3(0, y / HB ** 2, z / HC ** 2).normalize();   // the smile (∪) hangs below y -0.24: its middle is about here
    return new THREE.Vector3(0, y, z).addScaledVector(n, 0.2);
  })();
  const KISS_HEAD = { x: 0.15, y: -0.3, z: 0.12 };                 // nod, turn and tilt into the paw (radians)
  const kissTgt = new THREE.Vector3(), kissDir = new THREE.Vector3(), kissQ = new THREE.Quaternion(), kissQ2 = new THREE.Quaternion();
  const kissJ = new THREE.Vector3(), kissJb = new THREE.Vector3(), kissArm = new THREE.Vector3();
  const kissE = new THREE.Euler();
  let kissAmt = 0, kissFling = 0;
  // DEFAULT: DANCING (see the loop). bpm: beats per minute; the rest are radians / units of each move
  const DANCE = { bpm: 112, sway: 0.07, twist: 0.1, bounce: 0.06, nod: 0.16, tilt: 0.08, kick: 0.35 };
  const danceTgt = new THREE.Vector3(), danceTgt2 = new THREE.Vector3(), danceUp = new THREE.Vector3(), dancePaw = new THREE.Vector3();
  let danceAmt = 0;
  // dancing arms turn about the same joint as the blown kiss: a point on the sleeve's axis deep inside the sweater,
  // so the sleeve's root stays tucked into the body however high the paw goes (left: read live from sleeveL)
  const DANCE_JR = ARM_R.wrist.clone().addScaledVector(ARM_R.shoulder.clone().sub(ARM_R.wrist).normalize(), KISS_JOINT_S);
  const danceJ = new THREE.Vector3(), danceJb = new THREE.Vector3();
  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let first = true, frameNo = 0;
  const lastHeadRot = new THREE.Euler();
  let lastShadowYaw = 0;
  const tmp = new THREE.Vector3();
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), zPos = new THREE.Vector3(), zLook = new THREE.Vector3();
  const jarPos = new THREE.Vector3(), jarLook = new THREE.Vector3();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const scroll = Math.min(window.scrollY / window.innerHeight, 1.2);
    if (scroll > 1.1) return; // hero off-screen

    // pointer smoothing
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 5);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 5);

    // camera side: the 180° swing between front and back, otherwise drag-yaw with spring back to the side's centre
    if (flip.on) {
      flip.t += dt / CAM.FLIP_DURATION;
      const fk = Math.min(1, flip.t);
      yaw = flip.from + (flip.to - flip.from) * easeIO(fk);
      if (fk >= 1) { flip.on = false; yaw = yawTarget = flip.to; }
    } else {
      if (!dragging && performance.now() - wheelLast > CAM.WHEEL_IDLE_MS) yawTarget = side + (yawTarget - side) * Math.pow(0.35, dt);
      yaw += (yawTarget - yaw) * Math.min(1, dt * 8);
    }
    world.rotation.y = yaw;
    const sk = sideSign();                         // from behind, "pointer to the left" is the koala's other side

    // bounce spring
    bounceV += (-130 * bounce - 7 * bounceV) * dt;
    bounce += bounceV * dt;
    const b = bounce;

    // behaviour state machine (sit / hide / hop / walk)
    KB.update(dt);
    const walkK = 1 - KB.pose.walk * 0.6;              // look around less while walking

    // idle breathing
    const br = Math.sin(t * 1.7);
    body.scale.set(1 + br * 0.008, 1 + br * 0.014, 1 + br * 0.008);
    head.position.y = 1.5 + br * 0.018;

    // blown kiss: paw up to the mouth, a little "mwah", then flung out toward the camera
    const kt = KB.kiss();
    let kissGoal = 0, kissOut = kissFling;
    if (kt >= 0) {
      const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      kissGoal = sm(kt / 0.45) * (1 - sm((kt - 1.4) / 0.6));
      kissOut = sm((kt - 0.9) / 0.3);
    }
    kissAmt += (kissGoal * (1 - waveAmt) - kissAmt) * Math.min(1, dt * 12);   // eased, so an interruption never snaps
    kissFling = kissOut;
    const kissW = kissAmt * (1 - kissFling);                         // how much the paw is at the mouth
    // head looks at pointer (and, blowing a kiss, nods and turns a little into its paw)
    const ry = (THREE.MathUtils.clamp(pointer.x * 0.55, -0.6, 0.6) * sk - (yaw - side) * 0.25) * walkK * (1 - kissW);
    const rx = THREE.MathUtils.clamp(pointer.y * 0.3, -0.3, 0.3) * walkK * (1 - kissW) + KISS_HEAD.x * kissW
      + Math.cos(2 * Math.PI * t * DANCE.bpm / 60) * DANCE.nod * danceAmt;   // DEFAULT: DANCING nod (the head eases toward this, about half comes through)
    const ryG = ry + KB.glance() + KISS_HEAD.y * kissW;            // noticing the side-2 camera: look over at it
    head.rotation.y += (ryG - head.rotation.y) * Math.min(1, dt * 6);
    head.rotation.x += (rx - head.rotation.x) * Math.min(1, dt * 6);
    head.rotation.z = Math.sin(t * 0.8) * 0.02 - pointer.x * 0.05 + KISS_HEAD.z * kissW;
    body.rotation.y += (pointer.x * 0.12 * sk * walkK - body.rotation.y) * Math.min(1, dt * 4);
    KB.apply(b);

    // ears
    earWiggle.v = Math.max(0, earWiggle.v - dt * 1.2);
    for (const e of ears) {
      e.ear.rotation.z = e.baseZ + Math.sin(t * 1.3 + e.sx) * 0.02 + Math.sin(t * 28) * earWiggle.v * 0.18 * e.sx;
    }

    updateMailbox(dt, t);
    updateJar(dt, t);

    // waving (greeting, after clicks, and every so often on its own)
    // (the automatic wave only happens while sitting at home; clicks wave anywhere)
    // ===== DEFAULT: WAVING START (active: sitting at home or at the picnic it waves every so often) =====
    if (N.autoWave && !dragging && !bubbleOn && (KB.atHome() || KB.atPicnic()) && !KB.kissing() && t > nextAutoWave) { startWave(2.4); nextAutoWave = t + rand(14, 22); }
    // ===== DEFAULT: WAVING END =====
    // ===== DEFAULT: DANCING (commented out; to dance again, use this line and comment the WAVING line above) =====
    // if (N.autoWave && !dragging && !bubbleOn && KB.atPicnic() && !KB.kissing() && t > nextAutoWave) { startWave(2.4); nextAutoWave = t + rand(14, 22); }   // picnic only (DEFAULT: DANCING)
    waveTimer = Math.max(0, waveTimer - dt);
    waveAmt += ((waveTimer > 0 ? 1 : 0) - waveAmt) * Math.min(1, dt * 7);
    const idleL = Math.sin(t * 1.1) * 0.03;
    // standing: the left arm reshapes to mirror the right (and back to raised for a wave);
    // walking: both arms swing opposite the legs
    const armSwing = Math.sin(KB.pose.phase) * 0.7 * KB.pose.walk;
    shapeArmL(Math.max(KB.pose.stand * (1 - waveAmt * (1 - KB.pose.hold)), kissAmt, danceAmt * (1 - waveAmt)));   // carrying the heart wins over a wave; dancing uses the hanging shape
    armL.rotation.z = (idleL + KB.pose.stand * 0.25) * (1 - waveAmt) + waveAmt * (0.75 + Math.sin(t * 13) * 0.3);
    armL.rotation.x = -armSwing * (1 - waveAmt) + waveAmt * -0.15;
    head.rotation.z += waveAmt * 0.07;
    armR.rotation.z = Math.sin(t * 1.1 + 1) * -0.02 - KB.pose.stand * 0.25 + KB.pose.stand * RK.STAND_ARM_OUT * (ROCKET.enabled ? rocket.scale.x : 0);   // holding the rocket out while standing
    armR.rotation.x = armSwing;
    // carrying the heart: both arms forward round it; the right one swings up for each throw
    const hk = KB.pose.hold;
    for (const [arm, e] of [[armL, HOLD_ARM_L], [armR, HOLD_ARM_R]]) {
      arm.rotation.x += (e.x - arm.rotation.x) * hk; arm.rotation.y = e.y * hk; arm.rotation.z += (e.z - arm.rotation.z) * hk;
    }
    armL.position.copy(ARM_L_BASE);
    armR.position.copy(ARM_R_BASE);
    if (kissAmt > 0.001) {
      // The arm turns about a shoulder joint inside the sweater (a point on the sleeve's axis), so
      // its root never pulls out of the body. At the mouth the sleeve stretches a touch from that
      // joint so the paw lands on the middle of the lips, wherever the head is right now.
      koala.updateMatrixWorld(true);
      kissJ.set(0, KISS_JOINT_S, 0).applyQuaternion(sleeveL.quaternion).add(sleeveL.position);   // armL-local, unrotated
      kissArm.subVectors(pawL.position, kissJ); const armLen = kissArm.length(); kissArm.normalize();
      kissTgt.copy(KISS_LIPS); head.localToWorld(kissTgt); body.worldToLocal(kissTgt);
      kissDir.subVectors(kissTgt, kissJb.addVectors(ARM_L_BASE, kissJ)); const reach = kissDir.length(); kissDir.normalize();
      kissQ.setFromUnitVectors(kissArm, kissDir).slerp(kissQ2.setFromUnitVectors(kissArm, KISS_OUT_DIR), kissFling);
      kissE.setFromQuaternion(kissQ);
      armL.rotation.x += (kissE.x - armL.rotation.x) * kissAmt; armL.rotation.y += (kissE.y - armL.rotation.y) * kissAmt; armL.rotation.z += (kissE.z - armL.rotation.z) * kissAmt;
      const f = 1 + (THREE.MathUtils.clamp(reach / armLen, 0.9, 1.2) - 1) * kissW * kissW;   // measured: about 3% at the lips, relaxing as it flings
      sleeveL.scale.y = f;
      sleeveL.position.sub(kissJ).multiplyScalar(f).add(kissJ);
      pawL.position.sub(kissJ).multiplyScalar(f).add(kissJ);
      kissJb.copy(kissJ).applyEuler(armL.rotation);                   // keep the joint where it is in the body
      armL.position.addScaledVector(kissJb.sub(kissJ), -kissAmt);
    }
    if (KB.takeKissBurst()) {                                       // hearts burst from the flung paw and fill the screen
      koala.updateMatrixWorld(true);
      KissHearts.spawn(pawL.getWorldPosition(new THREE.Vector3()));
    }
    const tp = HeartBox.throwPose();
    if (tp > 0) armR.rotation.x -= Math.sin(Math.PI * tp) * 1.1;

    // ===== DEFAULT: DANCING START (commented out: the koala sits and waves again; to dance again, uncomment the lines
    //       below and use the DEFAULT: DANCING auto-wave line instead of the WAVING one) =====
    // At home on its branch the koala dances in its seat to a steady beat: sways and bounces, nods, kicks its
    // feet in turn, and swaps every 8 beats between pumping both paws in front of its chest and pointing one
    // paw up and out (left, right, left ...). Every move stays in front of / beside the body, clear of the
    // leaves, the jar and the hat. A click still waves back: the left paw hands over to the wave, then returns.
    // danceAmt += ((KB.atHome() && !reduceMotion ? 1 : 0) - danceAmt) * Math.min(1, dt * 4);
    // if (danceAmt > 0.001) {
      // const d = danceAmt, PI = Math.PI, beat = t * DANCE.bpm / 60;
      // const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      // const sway = Math.sin(PI * beat), hit = sway * sway;          // sway: one side per beat; hit: a bounce on every beat
      // koala.rotation.z += sway * DANCE.sway * d;
      // koala.rotation.y += Math.sin(PI * beat + 0.6) * DANCE.twist * d;
      // koala.position.y += hit * DANCE.bounce * d;
      // head.rotation.z -= sway * DANCE.tilt * d;
      // for (const [L, k] of [[legL, Math.max(0, sway)], [legR, Math.max(0, -sway)]]) {   // feet kick forward in turn
        // L.leg.rotation.x -= k * DANCE.kick * d; L.foot.rotation.x += k * DANCE.kick * d * 0.85;
      // }
      // arms: targets for each paw in body space, aimed from the shoulder (both arms in the hanging shape)
      // const phrase = (beat / 8) % 2;                                  // 0..1 pump, 1..2 point
      // const m = sm((phrase - 1) / 0.25) * (1 - sm((phrase - 1.75) / 0.25));
      // const u = sm(0.5 + Math.sin(PI * beat / 2) * 1.5);              // which paw points: 1 left, 0 right (every 2 beats)
      // for (const [arm, sx, up, base] of [[armL, -1, u, ARM_L_BASE], [armR, 1, 1 - u, ARM_R_BASE]]) {
        // const pump = sx < 0 ? sway : -sway;
        // danceTgt.set(sx * 0.72, 0.55 + pump * 0.35, 1.45);
        // danceTgt2.set(sx * 0.85, -0.05, 1.35).lerp(danceUp.set(sx * 1.9, 0.95, 1.05), up);
        // danceTgt.lerp(danceTgt2, m);
        // const e = armAim(dancePaw.set(sx * 0.35, -0.9, -0.25), base, danceTgt);
        // const da = d * (sx < 0 ? 1 - waveAmt : 1);
        // arm.rotation.x += (e.x - arm.rotation.x) * da; arm.rotation.y += (e.y - arm.rotation.y) * da; arm.rotation.z += (e.z - arm.rotation.z) * da;
        // keep the joint where it is in the body (instead of swinging about the shoulder group's origin)
        // if (sx < 0) danceJ.set(0, KISS_JOINT_S, 0).applyQuaternion(sleeveL.quaternion).add(sleeveL.position); else danceJ.copy(DANCE_JR);
        // danceJb.copy(danceJ).applyEuler(arm.rotation).sub(danceJ);
        // arm.position.copy(base).addScaledVector(danceJb, -da);
      // }
    // }
    // ===== DEFAULT: DANCING END =====
    if (!(window.KOALA_DEBUG && KOALA_DEBUG.freeze)) { HeartBox.update(dt); KissHearts.update(dt); }   // (the debug stepper drives them while frozen)

    // wind: canopy, limbs, bushes and stems all read the same state
    updateWind(t);
    if (!reduceMotion) for (const w of windNodes) windSway(w.node, t, w.o);

    // leaves sway (wind lean + flutter; hover still makes a branch wiggle)
    for (const s of sways) {
      s.hov += ((s.id && s.id === hoverBranch ? 1 : 0) - s.hov) * Math.min(1, dt * 8);
      const ws = windAt(s.x, t - 0.3);
      s.g.rotation.z = s.base + (reduceMotion ? 0 : -wind.dir.x * ws * 0.045
        + Math.sin(t * 0.9 + s.phase) * s.amp * (0.55 + ws * 0.6) * (1 + s.hov * 2.5));
      s.g.scale.setScalar(1 + s.hov * 0.05);
    }

    // branch zoom progress (linear, eased when blended into the camera)
    const dz = zoomGoal - zoomP;
    zoomP += Math.sign(dz) * Math.min(Math.abs(dz), dt / zoomDur);
    if (zoomId && !brShown && !brClosing && zoomP > 0.62) showBranchCard();
    if (zoomId && brClosing && zoomP <= 0) { zoomId = null; brClosing = false; brShown = false; brEl.hidden = true; }

    // falling leaves
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i];
      if (f.burst) {
        f.vyb -= 3.2 * dt;
        f.m.position.x += f.vx * dt; f.m.position.y += f.vyb * dt; f.m.position.z += f.vz * dt;
        f.vx *= 0.99;
        f.life -= dt;
        if (f.life <= 0 || f.m.position.y < -2.4) { scene.remove(f.m); falling.splice(i, 1); continue; }
      } else {
        // drift with the wind: gusts push sideways and hold leaves up a little longer
        const p = f.m.position, ws = windAt(p.x, t), hw = (camera.userData.halfW || 6) + 1.2;
        p.y -= f.vy * (1 - ws * 0.35) * dt;
        // ===== WINDY WEATHER: START (turned off, kept for later) =====
        // p.x += (Math.sin(t * f.sway + f.ph) * 0.35 + wind.dir.x * (0.3 + ws * (f.gust ? 2.6 : 1.9))) * dt;
        // ===== WINDY WEATHER: END =====
        // ===== SUNNY WEATHER: START (active) =====
        p.x += (Math.sin(t * f.sway + f.ph) * 0.35 + wind.dir.x * (0.12 + ws * (f.gust ? 1.3 : 0.85))) * dt;
        // ===== SUNNY WEATHER: END =====
        p.z += (wind.dir.y * ws * 0.3 + Math.cos(t * f.sway * 0.7 + f.ph) * 0.08) * dt;
        p.z = Math.max(-2, Math.min(3, p.z));
        const out = p.y < -2.4 || p.x > hw;
        if (out && f.gust) { scene.remove(f.m); falling.splice(i, 1); gustLeaves--; continue; }
        if (p.y < -2.4) p.set(rand(-hw, hw * 0.6), 5.2, rand(-1.5, 2.5));
        else if (p.x > hw) p.set(-hw, rand(0, 4.5), rand(-1.5, 2.5));
      }
      const spinK = f.burst ? 1 : 1 + windAt(f.m.position.x, t) * 0.8;
      f.m.rotation.x += f.spin.x * dt * spinK; f.m.rotation.y += f.spin.y * dt * spinK; f.m.rotation.z += f.spin.z * dt * spinK;
    }
    // ===== WINDY WEATHER: START (turned off, kept for later) =====
    // // severe wind: leaves are ripped from the crown all the time, in bursts during gusts
    // if (!reduceMotion && gustLeaves < 20 && Math.random() < dt * (0.8 + wind.gust * 4)) tearLeaf();

    // // wind streaks: always some in the air, a rush of them when a gust slams through
    // if (!reduceMotion && streaks.length < 18 && Math.random() < dt * (3 + wind.gust * 5)) spawnStreak();
    // for (let i = streaks.length - 1; i >= 0; i--) {
      // const st = streaks[i];
      // st.life += dt;
      // const k = st.life / st.max;
      // st.s.position.x += wind.dir.x * (2.5 + wind.strength * 3.5) * dt;
      // st.s.position.y += Math.sin(st.life * 2.1) * 0.06 * dt;
      // st.s.material.opacity = Math.sin(Math.PI * Math.min(1, k)) * st.peak;
      // if (k >= 1) { scene.remove(st.s); st.s.material.dispose(); streaks.splice(i, 1); }
    // }
    // if (DUST_N) updateDust(dt, t);
    // ===== WINDY WEATHER: END =====
    // ===== SUNNY WEATHER: START (active) =====
    if (!reduceMotion && gustLeaves < 6 && Math.random() < dt * wind.gust * wind.gust * 0.9) tearLeaf();

    // breeze streaks: rare in calm air, a few more when a gust rolls through
    if (!reduceMotion && streaks.length < 4 && Math.random() < dt * (0.04 + wind.gust * 0.45)) spawnStreak();
    for (let i = streaks.length - 1; i >= 0; i--) {
      const st = streaks[i];
      st.life += dt;
      const k = st.life / st.max;
      st.s.position.x += wind.dir.x * (1.1 + wind.strength * 1.6) * dt;
      st.s.position.y += Math.sin(st.life * 2.1) * 0.06 * dt;
      st.s.material.opacity = Math.sin(Math.PI * Math.min(1, k)) * st.peak;
      if (k >= 1) { scene.remove(st.s); st.s.material.dispose(); streaks.splice(i, 1); }
    }
    // ===== SUNNY WEATHER: END =====

    // hearts
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.life += dt;
      const k = h.life / h.max;
      h.s.position.x += h.vx * dt; h.s.position.y += h.vy * dt;
      h.s.material.opacity = 1 - k * k;
      if (k >= 1) { scene.remove(h.s); h.s.material.dispose(); hearts.splice(i, 1); }
    }

    // camera: gentle drift + scroll parallax, blended with the branch close-up
    const backK = (1 - Math.cos(yaw)) / 2;                                    // 0 on the front, 1 on the back, eased through the swing
    const d = THREE.MathUtils.lerp(camera.userData.dist, camera.userData.backDist, backK);   // further back behind the tree (enough to fit box + picnic)
    const bx = camera.userData.backX * backK;                                  // phones: slide over so the heart box is in view too
    const by = camera.userData.backY * backK;
    camPos.set(camTarget.x + bx + pointer.x * 0.35, camTarget.y + 0.7 - pointer.y * 0.2 - scroll * 1.2 + CAM.BACK_LIFT * backK + by, d);
    camLook.copy(camTarget); camLook.x += bx; camLook.y += by - scroll * 0.6 - CAM.BACK_LOOK_DROP * backK;
    if (zoomId && zoomP > 0) {
      const e = easeIO(zoomP);
      const F = world.localToWorld(tmp.copy(zoomFocus));
      const viewH = 2 * zoomDist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      zLook.copy(F);
      if (camera.aspect >= 0.85) zLook.x += viewH * camera.aspect * 0.2; else zLook.y -= viewH * 0.2;
      zPos.set(zLook.x + pointer.x * 0.12, zLook.y + 0.05 - pointer.y * 0.08, F.z + zoomDist);
      camPos.lerp(zPos, e); camLook.lerp(zLook, e);
      camPos.y += Math.sin(Math.PI * e) * 0.35;      // small arc so the move feels cinematic
    }
    // jar close-up: a slow glide down to the jar, slightly from above so you look into it
    if (JR.p > 0) {
      const e = easeIO(JR.p);
      jar.localToWorld(jarLook.set(0, 0.5, 0));
      const jd = camera.aspect < 0.85 ? 4.8 : 3.3;
      jarPos.set(jarLook.x + 0.3 + pointer.x * 0.08, jarLook.y + 0.75 - pointer.y * 0.05, jarLook.z + jd);
      camPos.lerp(jarPos, e); camLook.lerp(jarLook, e);
      camPos.y += Math.sin(Math.PI * e) * 0.25;
    }
    if (JR.shake > 0) {                              // the gentle "earthquake"
      const a = 0.04 * JR.shake;
      camPos.x += (Math.sin(t * 21) * 0.6 + Math.sin(t * 33 + 1.3) * 0.4) * a;
      camPos.y += (Math.sin(t * 27 + 2) * 0.6 + Math.sin(t * 38) * 0.4) * a * 0.7;
      camLook.x += Math.sin(t * 24 + 0.5) * a * 0.4;
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    Sky.update(dt, t, yaw);
    Fireworks.update(dt, t);
    Polaroid.update(dt, t);
    updateHat(dt, t);
    updateRocket(dt, t, KB.pose.hold);

    giant.style.transform = `translate(calc(-50% + ${(-pointer.x * 18).toFixed(1)}px), calc(-50% + ${(scroll * 80).toFixed(1)}px))`;

    // shadows are redrawn every other frame to save work, but every frame while the koala moves:
    // a stale map draws the koala's shadow where it was a frame earlier, and that shadow then
    // blinks on and off across its own back (most visible when it faces away from the sun).
    const hr = head.rotation;
    const headTurning = Math.abs(hr.x - lastHeadRot.x) + Math.abs(hr.y - lastHeadRot.y) + Math.abs(hr.z - lastHeadRot.z) > 0.002;
    lastHeadRot.copy(hr);
    const koalaMoving = KB.moving() || Math.abs(bounce) > 0.002 || waveAmt > 0.01 || danceAmt > 0.01 || headTurning || HeartBox.moving();
    const worldTurning = Math.abs(yaw - lastShadowYaw) > 1e-4;
    lastShadowYaw = yaw;
    renderer.shadowMap.needsUpdate = (frameNo++ & 1) === 0 || koalaMoving || worldTurning;
    renderer.render(scene, camera);
    Polaroid.renderStage();                        // dark overlay + the lifted photo and its spotlights, when it's up
    placeBubble();

    if (first) {
      first = false;
      canvas.classList.add('ready');
      loading.classList.add('gone');
      setTimeout(() => hint.classList.add('hide'), 9000);
    }
  }
  frame();
})();
