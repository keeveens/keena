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
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const camTarget = new THREE.Vector3(0.5, 0.7, 0);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9d6a0, 0.55));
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
    sways.push({ g, id, hov: 0, phase: rand(0, 6.28), amp: rand(0.025, 0.05), base: g.rotation.z });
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
  const ground = new THREE.Mesh(new THREE.CircleGeometry(6.5, 64), M.ground);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -2.5; ground.receiveShadow = true;
  world.add(ground);
  const patch = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), M.sun);
  patch.rotation.x = -Math.PI / 2; patch.scale.set(1.5, 1, 1);
  patch.position.set(-0.2, -2.49, 1.6); patch.receiveShadow = true;
  world.add(patch);

  // grass tufts
  const grassMats = [0x6fa05a, 0x5b9150, 0x88b566, 0x4f8548].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  const grassGeo = new THREE.ConeGeometry(0.05, 1, 5);
  grassGeo.translate(0, 0.5, 0);
  const grassBuckets = grassMats.map(() => ({ pos: [], nor: [], idx: [], count: 0 }));
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 130; i++) {
    const a = rand(0, Math.PI * 2), r = rand(1.8, 5.2);
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8 + 0.5;
    if (Math.abs(x - 0.5) < 1.3 && z < 0.5) continue;
    const n = 3 + (Math.random() * 3 | 0);
    for (let k = 0; k < n; k++) {
      const bk = grassBuckets[Math.random() * grassMats.length | 0];
      dummy.position.set(x, -2.5, z);
      dummy.rotation.set(rand(-0.35, 0.35), 0, rand(-0.4, 0.4));
      dummy.scale.set(1, rand(0.35, 1.1) * (r > 3.8 ? 1.2 : 0.8), 1);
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

  /* ---------- koala ---------- */
  const koala = new THREE.Group();
  koala.position.set(0, 0.05, 0);
  koala.rotation.z = 0.04;
  world.add(koala);

  const body = new THREE.Group();
  koala.add(body);
  blob(M.fur, 1.0, 1.15, 0.9, 0, -0.2, 0, body);
  blob(M.cream, 0.64, 0.86, 0.46, 0, -0.18, 0.5, body);

  // legs
  blob(M.fur, 0.46, 0.55, 0.46, -0.72, -1.1, 0.5, body).rotation.z = 0.25;
  blob(M.paw, 0.3, 0.21, 0.36, -0.62, -1.62, 0.98, body);
  blob(M.fur, 0.48, 0.62, 0.46, 0.82, -0.95, 0.5, body).rotation.z = -0.3;
  blob(M.paw, 0.3, 0.21, 0.36, 0.78, -1.58, 1.0, body);
  // arms (pivot at the shoulder so the left one can wave)
  const armL = new THREE.Group(); armL.position.set(-0.95, 0.5, 0.4); body.add(armL);
  const upperL = blob(M.fur, 0.28, 0.58, 0.28, -0.07, -0.15, -0.02, armL); upperL.rotation.z = 0.5;
  blob(M.paw, 0.24, 0.26, 0.24, -0.27, 0.42, 0.15, armL);
  const armR = new THREE.Group(); body.add(armR);
  const upperR = blob(M.fur, 0.28, 0.62, 0.28, 1.08, 0.12, 0.25, armR); upperR.rotation.z = -0.35;
  blob(M.paw, 0.25, 0.27, 0.24, 1.3, -0.4, 0.15, armR);

  /* ---------- shirt (uses img/shirt.png, embedded in assets.js) ---------- */
  const SH = { x: 1.07, y: 1.2, z: 1.04, cy: -0.2, t0: 0.62, tl: 1.75 };
  const shirtColor = 0xf5dcd6;
  const shirtPlain = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 1, side: THREE.DoubleSide, bumpMap: fuzz, bumpScale: 0.1 });
  const shirtMat = shirtPlain.clone();
  if (window.SHIRT_DATA) {
    new THREE.TextureLoader().load(window.SHIRT_DATA, tex => {
      tex.anisotropy = 4;
      shirtMat.map = tex; shirtMat.color.set(0xffffff); shirtMat.needsUpdate = true;
    });
  }
  const shirtGeo = new THREE.SphereGeometry(1, 64, 48, 0, Math.PI * 2, SH.t0, SH.tl);
  {
    // planar-project the tee's torso area onto the front, plain cloth on the back
    const p = shirtGeo.attributes.position, uv = shirtGeo.attributes.uv;
    const top = Math.cos(SH.t0), span = top - Math.cos(SH.t0 + SH.tl);
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
      if (pz < 0) { uv.setXY(i, 200 / 630, 1 - 500 / 630); continue; }
      // 230 image-px per world unit on both axes keeps the print undistorted
      const u = 69 / 630 + (px + 1) / 2 * (492 / 630);
      const vImg = (118 + (top - py) / span * 423) / 630;
      uv.setXY(i, u, 1 - vImg);
    }
  }
  const shirt = new THREE.Mesh(shirtGeo, shirtMat);
  shirt.scale.set(SH.x, SH.y, SH.z); shirt.position.y = SH.cy;
  shirt.castShadow = true; shirt.receiveShadow = true;
  body.add(shirt);
  // short sleeves hugging the upper arms
  for (const arm of [upperL, upperR]) {
    const sl = blob(shirtPlain, 1.2, 0.5, 1.2, 0, 0.5, 0, arm);
    sl.receiveShadow = true;
  }

  /* ---------- stethoscope (modelled after img/stetoscope.png) ---------- */
  const shirtZ = (x, y) => SH.z * Math.sqrt(Math.max(0.001, 1 - (x / SH.x) ** 2 - ((y - SH.cy) / SH.y) ** 2)) + 0.05;
  const P = (x, y) => new THREE.Vector3(x, y, shirtZ(x, y));
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x1f2523, roughness: 0.35, metalness: 0.1 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9ced3, roughness: 0.25, metalness: 0.85 });
  const steth = new THREE.Group(); body.add(steth);
  function tube(pts, r, mat) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 12, false), mat);
    m.castShadow = true; steth.add(m);
  }
  const Y = P(0, -0.4);
  for (const sx of [-1, 1]) {
    // metal binaural over the shoulders, rubber tubing down the chest
    tube([new THREE.Vector3(sx * 0.05, 0.74, -0.62), new THREE.Vector3(sx * 0.58, 0.72, -0.28), P(sx * 0.7, 0.6), P(sx * 0.56, 0.36)], 0.036, metalMat);
    tube([P(sx * 0.56, 0.36), P(sx * 0.4, 0.1), P(sx * 0.18, -0.22), Y], 0.048, tubeMat);
  }
  steth.add(blob(tubeMat, 0.075, 0.075, 0.075, Y.x, Y.y, Y.z));
  const csPos = P(0.2, -0.9);
  tube([Y, P(0.04, -0.55), P(0.16, -0.75), csPos], 0.05, tubeMat);
  {
    const n = new THREE.Vector3(0.2 / SH.x ** 2, (-0.9 - SH.cy) / SH.y ** 2, csPos.z / SH.z ** 2).normalize();
    const cs = new THREE.Group();
    cs.position.copy(csPos).addScaledVector(n, 0.03);
    cs.quaternion.setFromUnitVectors(Z, n);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.08, 32), metalMat);
    bell.rotation.x = Math.PI / 2; bell.castShadow = true;
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 32), new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: 0.4, metalness: 0.6 }));
    face.rotation.x = Math.PI / 2; face.position.z = 0.045;
    cs.add(bell, face); steth.add(cs);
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
  const ambientCount = reduceMotion ? 0 : 11;
  for (let i = 0; i < ambientCount; i++) makeFallingLeaf();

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
  let bounce = 0, bounceV = 0, boops = 0;
  const earWiggle = { v: 0 };

  function pushPointer(e) {
    const r = canvas.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  }
  let allHit = null, hoverBranch = null;
  function pickAt(clientX, clientY) {
    allHit = allHit || pcHit.concat(branchHit, meshesForRay);
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(allHit, false)[0];
    if (!h) return null;
    const o = h.object;
    if (o.userData.branchId) return { kind: 'branch', id: o.userData.branchId, hit: h };
    if (o.userData.mailbox) return { kind: 'pc', hit: h };
    return { kind: 'koala', hit: h };
  }
  window.addEventListener('pointermove', e => {
    pushPointer(e);
    if (!dragging && e.target === canvas) {
      const pk = zoomId ? null : pickAt(e.clientX, e.clientY);
      pcHover = !!pk && pk.kind === 'pc';
      hoverBranch = pk && pk.kind === 'branch' ? pk.id : null;
      canvas.style.cursor = zoomId ? 'zoom-out' : pk ? 'pointer' : '';
    }
    if (dragging && !zoomId) {
      const dx = e.clientX - lastX; lastX = e.clientX;
      dragMoved += Math.abs(dx);
      yawTarget = THREE.MathUtils.clamp(yawTarget + dx * 0.009, -1.1, 1.1);
    }
  });
  canvas.addEventListener('pointerdown', e => {
    dragging = true; dragMoved = 0; lastX = downX = e.clientX; downY = e.clientY;
    canvas.classList.add('dragging');
    canvas.setPointerCapture(e.pointerId);
    hint.classList.add('hide');
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('dragging');
    if (dragMoved < 6 && Math.hypot(e.clientX - downX, e.clientY - downY) < 8) tapAt(e);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { dragging = false; canvas.classList.remove('dragging'); });

  function tapAt(e) {
    if (zoomId) { closeBranch(); return; }
    const pk = pickAt(e.clientX, e.clientY);
    if (!pk) return;
    if (pk.kind === 'pc') { openPostcardFx(); return; }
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
    const top = toPx(hTmp.set(bTmp.x, bTmp.y + 1.5, bTmp.z).project(camera));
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
  const BRANCH_LABEL = { leftTall: 'Tall left branch', leftLow: 'Low left twig', rightHigh: 'High right branch', top: 'Treetop', rightMid: 'Middle right branch', upperLeft: 'Upper left branch', lowBranch: 'The sitting branch' };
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
    const img = document.getElementById('brImg');
    if (cfg.image) { img.src = cfg.image; img.alt = cfg.imageAlt || ''; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }

    pop(false); blip(0); hint.classList.add('hide');
    lastFocus = document.activeElement;
    yawTarget = 0; hoverBranch = null; pcHover = false;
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
  setTimeout(() => startWave(2.6), 1600);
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
    placeMailbox();
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- reveal cards on scroll ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach((en, i) => {
      if (en.isIntersecting) { setTimeout(() => en.target.classList.add('in'), i * 90); io.unobserve(en.target); }
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.card').forEach(c => io.observe(c));

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let first = true, frameNo = 0;
  const tmp = new THREE.Vector3();
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), zPos = new THREE.Vector3(), zLook = new THREE.Vector3();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const scroll = Math.min(window.scrollY / window.innerHeight, 1.2);
    if (scroll > 1.1) return; // hero off-screen

    // pointer smoothing
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 5);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 5);

    // drag-yaw with spring back to centre
    if (!dragging) yawTarget *= Math.pow(0.35, dt);
    yaw += (yawTarget - yaw) * Math.min(1, dt * 8);
    world.rotation.y = yaw;

    // bounce spring
    bounceV += (-130 * bounce - 7 * bounceV) * dt;
    bounce += bounceV * dt;
    const b = bounce;
    koala.scale.set(1 - b * 0.035, 1 + b * 0.07, 1 - b * 0.035);
    koala.position.y = 0.05 + Math.max(0, b) * 0.12;

    // idle breathing
    const br = Math.sin(t * 1.7);
    body.scale.set(1 + br * 0.008, 1 + br * 0.014, 1 + br * 0.008);
    head.position.y = 1.5 + br * 0.018;

    // head looks at pointer
    const ry = THREE.MathUtils.clamp(pointer.x * 0.55, -0.6, 0.6) - yaw * 0.25;
    const rx = THREE.MathUtils.clamp(pointer.y * 0.3, -0.3, 0.3);
    head.rotation.y += (ry - head.rotation.y) * Math.min(1, dt * 6);
    head.rotation.x += (rx - head.rotation.x) * Math.min(1, dt * 6);
    head.rotation.z = Math.sin(t * 0.8) * 0.02 - pointer.x * 0.05;
    body.rotation.y += (pointer.x * 0.12 - body.rotation.y) * Math.min(1, dt * 4);

    // ears
    earWiggle.v = Math.max(0, earWiggle.v - dt * 1.2);
    for (const e of ears) {
      e.ear.rotation.z = e.baseZ + Math.sin(t * 1.3 + e.sx) * 0.02 + Math.sin(t * 28) * earWiggle.v * 0.18 * e.sx;
    }

    updateMailbox(dt, t);

    // waving (greeting, after clicks, and every so often on its own)
    if (N.autoWave && !dragging && !bubbleOn && t > nextAutoWave) { startWave(2.4); nextAutoWave = t + rand(14, 22); }
    waveTimer = Math.max(0, waveTimer - dt);
    waveAmt += ((waveTimer > 0 ? 1 : 0) - waveAmt) * Math.min(1, dt * 7);
    const idleL = Math.sin(t * 1.1) * 0.03;
    armL.rotation.z = idleL * (1 - waveAmt) + waveAmt * (0.75 + Math.sin(t * 13) * 0.3);
    armL.rotation.x = waveAmt * -0.15;
    head.rotation.z += waveAmt * 0.07;
    armR.rotation.z = Math.sin(t * 1.1 + 1) * -0.02;

    // leaves sway
    for (const s of sways) {
      s.hov += ((s.id && s.id === hoverBranch ? 1 : 0) - s.hov) * Math.min(1, dt * 8);
      s.g.rotation.z = s.base + (reduceMotion ? 0 : Math.sin(t * 0.9 + s.phase) * s.amp * (1 + s.hov * 2.5));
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
        f.m.position.y -= f.vy * dt;
        f.m.position.x += Math.sin(t * f.sway + f.ph) * 0.4 * dt;
        if (f.m.position.y < -2.4) { f.m.position.set(rand(-4.5, 4.5), 5.2, rand(-1.5, 2.5)); }
      }
      f.m.rotation.x += f.spin.x * dt; f.m.rotation.y += f.spin.y * dt; f.m.rotation.z += f.spin.z * dt;
    }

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
    const d = camera.userData.dist;
    camPos.set(camTarget.x + pointer.x * 0.35, camTarget.y + 0.7 - pointer.y * 0.2 - scroll * 1.2, d);
    camLook.copy(camTarget); camLook.y -= scroll * 0.6;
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
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    giant.style.transform = `translate(calc(-50% + ${(-pointer.x * 18).toFixed(1)}px), calc(-50% + ${(scroll * 80).toFixed(1)}px))`;

    renderer.shadowMap.needsUpdate = (frameNo++ & 1) === 0;
    renderer.render(scene, camera);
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
