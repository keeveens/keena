/* Secret bouquet — a glowing voxel bouquet of red roses and white / pink lilies in a kraft-paper cone.
   Opened from the mailbox ("No Link(s) For Today" -> black curtain -> "Click Me"). It is its own little
   three.js scene on its own canvas: nothing here is created until KoalaBouquet.mount() is called, and
   destroy() frees the GPU (geometries, materials, renderer, WebGL context).

   Every petal, leaf, paper fold and ribbon is made of small voxels (square points snapped to a grid). Each
   voxel knows where it starts (drifting in / a floating speck) and where it settles, and when; the vertex
   shader flies it there from one time uniform, so the 15-25 s reveal costs no per-frame CPU work:
     0-5 s    the paper cone locks in from the base upward
     5-9 s    ribbon bow and tails wrap the waist, stems and leaves grow out of the cone
     9-20 s   roses and lilies bloom petal by petal, alternating round the bouquet
     20-25 s  a soft glow washes over it and stardust / dewdrops burst and drift
   Two draws of the same points: opaque square voxels (depth-tested, crisp) and an additive halo for the glow. */
(function () {
  'use strict';
  const T = window.THREE;

  function mount(host, opts) {
    opts = opts || {};
    const reduce = !!opts.reduceMotion;
    const VS = 0.052;                                  // voxel size (world units); the bouquet is ~4.3 tall
    const SHOW = { cone: 0, ribbon: 5, stems: 5, flowers: 9, finale: 20 };

    /* ---------- voxel builder ---------- */
    const P = [], S = [], C = [], NR = [], I = [];    // target, start, colour, normal, info (delay, dur, emis, phase)
    const seen = new Set();
    const rnd = (a, b) => a + Math.random() * (b - a);
    const rndSphere = (out, r) => { do { out.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); } while (out.lengthSq() > 1); return out.multiplyScalar(r); };
    const vS = new T.Vector3();
    // one voxel at (x, y, z); `start` is where it flies in from
    function vox(x, y, z, n, col, delay, dur, start, emis) {
      const qx = Math.round(x / VS), qy = Math.round(y / VS), qz = Math.round(z / VS), key = qx + ',' + qy + ',' + qz;
      if (seen.has(key)) return;
      seen.add(key);
      P.push(qx * VS, qy * VS, qz * VS); S.push(start.x, start.y, start.z);
      const j = 0.92 + Math.random() * 0.16;          // a little per-voxel variation, for the pixel-art sparkle
      C.push(Math.min(1, col[0] * j), Math.min(1, col[1] * j), Math.min(1, col[2] * j));
      NR.push(n.x, n.y, n.z); I.push(delay, dur, emis, Math.random());
    }
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const tp = new T.Vector3(), tn = new T.Vector3(), tq = new T.Quaternion();

    /* ---------- kraft paper cone (two overlapping sheets, folds, taller at the back) ---------- */
    const APEX = -2.25, RIM = 0.6;
    const coneR = y => 0.07 + (y - APEX) / (RIM - APEX) * 1.02;
    const KRAFT = [0.6, 0.36, 0.18], KRAFT_L = [0.78, 0.56, 0.34], BEIGE = [0.86, 0.72, 0.52];
    // a letter set into the front of the wrap (raised one voxel, warm gold): a glyph mask read from a small canvas
    const LETTER = { text: String(opts.letter || 'N').slice(0, 2), y: -0.4, h: 0.74, w: 0.62 };
    const glyph = (() => {
      const W = 64, H = 80, c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 ' + (LETTER.text.length > 1 ? 50 : 84) + 'px Georgia, "Times New Roman", serif';
      g.fillText(LETTER.text, W / 2, H / 2 + 4);
      const d = g.getImageData(0, 0, W, H).data;
      return (u, v) => u >= 0 && u < 1 && v >= 0 && v < 1 && d[((v * H | 0) * W + (u * W | 0)) * 4 + 3] > 110;
    })();
    const GOLD_L = [0.98, 0.76, 0.32];
    function sheet(a0, a1, rOff, yBack, scallop, col0, col1, lift, letter) {
      const NT = 240, NY = 100;
      for (let i = 0; i <= NT; i++) {
        const th = a0 + (a1 - a0) * i / NT;
        const back = 0.5 - 0.5 * Math.sin(th);                       // 1 at the back (-z), 0 at the front
        const top = RIM + lift + yBack * Math.pow(back, 1.5) + scallop * Math.sin(th * 9);
        for (let k = 0; k <= NY; k++) {
          const y = APEX + (top - APEX) * k / NY, h = (y - APEX) / (top - APEX);
          const fold = Math.sin(th * 7 + h * 2.2);
          const r = (coneR(Math.min(y, RIM + 0.6)) + rOff) * (1 + 0.065 * fold * h) + Math.max(0, y - RIM) * 0.25;
          const x = Math.cos(th) * r, z = -Math.sin(th) * r * -1;
          tn.set(Math.cos(th), 0.35, Math.sin(th)).normalize();
          const shade = 0.78 + 0.22 * (0.5 + 0.5 * fold) - 0.08 * Math.sin(th * 23 + y * 14) * Math.random();
          const col = mix(col0, col1, sm(h * 1.2 - 0.1)).map(c => c * shade);
          const out = tp.set(Math.cos(th), 0, Math.sin(th));
          const st = vS.set(x, y, z).addScaledVector(out, rnd(2.4, 4.4)).add(rndSphere(V(0, 0, 0), 0.9)); st.y += rnd(-0.6, 1.2);
          const delay = SHOW.cone + h * 3.0 + rnd(0, 0.5);
          if (letter) {
            let da = th - Math.PI / 2; da = Math.atan2(Math.sin(da), Math.cos(da));
            if (glyph(0.5 - da * r / LETTER.w, (LETTER.y + LETTER.h / 2 - y) / LETTER.h)) {
              const k = 1 + VS * 1.1 / r;                                // raised off the paper
              vox(x * k, y, z * k, tn, GOLD_L.map(c => c * (0.85 + 0.15 * shade)), delay + 0.4, 1.5, st, 1.5);
            }
          }
          vox(x, y, z, tn, col, delay, 1.5, st, 0.35);
        }
      }
    }
    // (the sheets are added last, below: where paper and ribbon / leaves / petals share a voxel, those win)

    /* ---------- ribbon: band round the waist, bow at the front, two trailing tails ---------- */
    const WAIST = -1.15, BLUSH = [0.97, 0.7, 0.75], CREAM = [1, 0.92, 0.84];
    const rW = coneR(WAIST) + 0.05;
    let ribbonK = 0;
    const ribbonVox = (x, y, z, n, along, edge) => {
      const st = vS.set(x, y, z).add(rndSphere(tp.set(0, 0, 0), 1.1));
      vox(x, y, z, n, edge ? CREAM : mix(BLUSH, CREAM, 0.15 * Math.random()), SHOW.ribbon + along * 2.6 + rnd(0, 0.3), 1.3, st, 1.1);
    };
    for (let i = 0; i <= 160; i++) for (let k = -3; k <= 3; k++) {            // band
      const th = i / 160 * Math.PI * 2;
      ribbonVox(Math.cos(th) * rW, WAIST + k * VS * 0.7, Math.sin(th) * rW, tn.set(Math.cos(th), 0, Math.sin(th)), i / 160 * 0.4, Math.abs(k) === 3);
    }
    const KNOT = V(0, WAIST, rW + 0.04);
    for (const sx of [-1, 1]) {
      // loop: an ellipse leaving the knot and coming back, the ribbon's width across it
      for (let i = 0; i <= 90; i++) {
        const t = i / 90 * Math.PI * 2;
        const lx = sx * (0.26 * (1 - Math.cos(t))), ly = 0.13 * Math.sin(t) + 0.05 * (1 - Math.cos(t));
        for (let k = -2; k <= 2; k++) {
          const w = k * VS * 0.75;
          const x = KNOT.x + lx, y = KNOT.y + ly + w * 0.35, z = KNOT.z + 0.05 * (1 - Math.cos(t)) + w;
          ribbonVox(x, y, z, tn.set(sx * 0.3, 0.2, 1).normalize(), 0.45 + i / 90 * 0.3, Math.abs(k) === 2);
        }
      }
      // tail: down and out, a gentle S, V-cut end
      for (let i = 0; i <= 70; i++) {
        const s = i / 70, y = KNOT.y - s * 0.78, x = KNOT.x + sx * (0.06 + s * 0.24 + Math.sin(s * 5) * 0.04), z = KNOT.z + 0.02 + s * 0.06;
        for (let k = -2; k <= 2; k++) {
          if (s > 0.9 && Math.abs(k) < (s - 0.9) * 30) continue;            // the V notch at the end
          ribbonVox(x + k * VS * 0.7, y, z, tn.set(0, 0, 1), 0.7 + s * 0.3, Math.abs(k) === 2);
        }
      }
    }
    for (let i = 0; i < 90; i++) { const d = rndSphere(V(0, 0, 0), 0.08); ribbonVox(KNOT.x + d.x, KNOT.y + d.y, KNOT.z + d.z + 0.03, d.clone().normalize(), 0.5, false); }

    /* ---------- flowers: layout on a dome over the cone, alternating rose / lily ---------- */
    // a full dome: one rose on top, a ring of 6 (lily / rose) and an outer ring of 9 (rose, rose, lily),
    // low over the rim so hardly any stem shows (10 roses, 6 lilies)
    const DOME = V(0, 0.48, 0), DR = 1.45;   // wide: the outer ring spills past the rim
    const layout = [{ kind: 'rose', phi: 0.06, az: 0 }];
    for (let i = 0; i < 6; i++) layout.push({ kind: i % 2 ? 'rose' : 'lily', phi: 0.62, az: i / 6 * Math.PI * 2 + 0.25, pink: i === 2 });
    for (let i = 0; i < 9; i++) layout.push({ kind: i % 3 === 2 ? 'lily' : 'rose', phi: 1.12 + (i % 2) * 0.06, az: i / 9 * Math.PI * 2 + 0.6, pink: i === 5 });
    // bloom order: hop round the bouquet (golden-ratio steps) so it fills in evenly
    const order = layout.map((f, i) => [i, (i * 0.618034) % 1]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
    const flowers = layout.map((f, i) => {
      const dir = V(Math.sin(f.phi) * Math.cos(f.az), Math.cos(f.phi), Math.sin(f.phi) * Math.sin(f.az));
      return Object.assign(f, { c: DOME.clone().addScaledVector(dir, DR), axis: dir.clone().lerp(V(0, 1, 0), f.kind === 'lily' ? 0.1 : 0.25).normalize(), start: SHOW.flowers + order.indexOf(i) * 0.6 });
    });

    // stems (grown first) from inside the cone up to each flower, plus leaves out of the top
    const GREEN = [0.13, 0.4, 0.18], LEAF0 = [0.1, 0.32, 0.15], LEAF1 = [0.2, 0.5, 0.24];
    for (const f of flowers) {
      const a = V(f.c.x * 0.12, -0.9, f.c.z * 0.12), b = f.c.clone().addScaledVector(f.axis, -0.12), m = V(b.x * 0.5, RIM - 0.05, b.z * 0.5);   // up inside the cone, out over the rim
      for (let i = 0; i <= 80; i++) {
        const t = i / 80, u = 1 - t;
        tp.set(u * u * a.x + 2 * u * t * m.x + t * t * b.x, u * u * a.y + 2 * u * t * m.y + t * t * b.y, u * u * a.z + 2 * u * t * m.z + t * t * b.z);
        for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const x = tp.x + dx * VS, z = tp.z + dz * VS;
          vox(x, tp.y, z, tn.set(dx - 0.5, 0, dz - 0.5).normalize(), GREEN, SHOW.stems + t * 3.0, 0.8, vS.set(x, tp.y - 0.15, z), 0.45);
        }
      }
    }
    for (let L = 0; L < 14; L++) {                                       // broad dark leaves peeking out between the outer blooms
      const az = L / 14 * Math.PI * 2 + 0.1, len = rnd(0.7, 0.95), up = rnd(0.05, 0.4);
      const base = V(Math.cos(az) * 0.95, 0.9, Math.sin(az) * 0.95);
      const out = V(Math.cos(az), 0, Math.sin(az)), side = V(-Math.sin(az), 0, Math.cos(az));
      for (let i = 0; i <= 70; i++) {
        const s = i / 70, w = 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.1)), 0.7) * (1 - s * 0.5);
        const cx = base.x + out.x * s * len * 0.75, cy = base.y + s * len * up - s * s * len * 0.35, cz = base.z + out.z * s * len * 0.75;
        for (let k = -4; k <= 4; k++) {
          const q = k / 4, x = cx + side.x * q * w, z = cz + side.z * q * w, y = cy - (1 - q * q) * 0.02;
          const col = Math.abs(q) < 0.15 ? LEAF0 : mix(LEAF0, LEAF1, 0.3 + 0.7 * Math.abs(q) * s);
          vox(x, y, z, tn.set(out.x * -0.3, 1, out.z * -0.3).normalize(), col, SHOW.stems + 0.8 + s * 2.6, 0.9, vS.set(base.x, base.y, base.z), 0.5);
        }
      }
    }

    // a flower is built in its own frame (axis +y), then turned to face out of the bouquet
    function place(f, lx, ly, lz, ln) {
      tq.setFromUnitVectors(V(0, 1, 0), f.axis);
      tp.set(lx, ly, lz).applyQuaternion(tq).add(f.c);
      tn.copy(ln).applyQuaternion(tq);
      return tp;
    }
    function rose(f) {
      const s = 1.04, CR0 = [0.3, 0.015, 0.05], CR1 = [0.62, 0.04, 0.09], CR2 = [0.86, 0.12, 0.16];
      let petal = 0;
      for (let L = 0; L <= 5; L++) {
        const n = L < 2 ? 3 : 5, r0 = s * (0.06 + 0.056 * L), h = s * (0.3 - 0.018 * L), span = Math.PI * 2 / n * 1.3, off = L * 0.75;
        for (let p = 0; p < n; p++, petal++) {
          const a0 = off + p * Math.PI * 2 / n;
          for (let iu = 0; iu <= 26; iu++) for (let iv = 0; iv <= 22; iv++) {
            const u = iu / 26, v = iv / 22;
            if (v > 1 - 0.28 * Math.pow(2 * u - 1, 2)) continue;          // rounded petal top
            const a = a0 + (u - 0.5) * span, curl = (L / 5) * s * 0.14 * v * v * v;
            const r = r0 * (0.5 + 0.5 * v) + curl, y = v * h - (L / 5) * s * 0.05 * v * v * v - L * 0.012;
            const ln = tn.set(Math.cos(a), 0.25 + L * 0.08, Math.sin(a)).normalize().clone();
            const col = mix(mix(CR0, CR1, sm(v * 1.6)), CR2, sm((v - 0.6) * 2.5) * (0.5 + L * 0.1)).map(c => c * (0.75 + 0.05 * L));
            const pos = place(f, Math.cos(a) * r, y, Math.sin(a) * r, ln);
            const st = vS.copy(f.c).add(rndSphere(V(0, 0, 0), rnd(0.7, 1.7)));
            vox(pos.x, pos.y, pos.z, tn, col, f.start + petal * 0.11 + v * 0.35 + rnd(0, 0.15), 1.8, st, 1.0);
          }
        }
      }
      for (let i = 0; i < 5; i++) for (let k = 0; k <= 10; k++) {          // green sepals under the bloom
        const a = i / 5 * Math.PI * 2 + 0.3, t = k / 10, r = s * (0.08 + t * 0.22), y = -0.03 - t * 0.08;
        const pos = place(f, Math.cos(a) * r, y, Math.sin(a) * r, V(Math.cos(a), -0.5, Math.sin(a)).normalize());
        vox(pos.x, pos.y, pos.z, tn, GREEN, f.start + t * 0.4, 1.2, vS.copy(pos).setY(pos.y - 0.1), 0.4);
      }
    }
    function lily(f) {
      const s = 1.3, WHITE = [0.98, 0.95, 0.9], PINK = [0.96, 0.6, 0.72], GOLD = [1, 0.78, 0.22], THROAT = [0.86, 0.86, 0.42];
      const tint = f.pink ? PINK : [0.99, 0.9, 0.9];
      for (let p = 0; p < 6; p++) {
        const a = p / 6 * Math.PI * 2 + (p % 2) * 0.08, inner = p % 2;   // two rows of three tepals
        const dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a));
        const Lp = s * (inner ? 0.56 : 0.62);
        for (let it = 0; it <= 44; it++) for (let iw = -6; iw <= 6; iw++) {
          const t = it / 44, w = iw / 6;
          const width = s * 0.15 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.75))), 0.85) * (inner ? 1.1 : 1);
          if (Math.abs(w) * 0.15 * s > width + 1e-4) continue;
          const rad = t * Lp * 0.9, y = t * Lp * 0.62 - t * t * Lp * 0.42 - (1 - w * w) * 0.012;
          const x = dir.x * rad + side.x * w * width, z = dir.z * rad + side.z * w * width;
          const ln = V(dir.x * -0.6, 1, dir.z * -0.6).normalize();
          const stripe = (1 - Math.abs(w)) * (1 - t);                     // colour runs up the middle of each tepal
          let col = mix(WHITE, tint, f.pink ? 0.35 + 0.55 * stripe : 0.5 * stripe * stripe);
          col = mix(col, THROAT, sm((0.18 - t) * 6));
          if (f.pink && t > 0.2 && t < 0.6 && Math.random() < 0.05) col = [0.6, 0.15, 0.3];   // freckles
          const pos = place(f, x, y, z, ln);
          vox(pos.x, pos.y, pos.z, tn, col, f.start + p * 0.3 + t * 0.55 + rnd(0, 0.12), 1.8, vS.copy(f.c).add(rndSphere(V(0, 0, 0), rnd(0.7, 1.7))), 0.9);
        }
      }
      // golden centre, six stamens with dark tips, a pistil
      for (let i = 0; i < 60; i++) {
        const d = rndSphere(V(0, 0, 0), 0.07);
        const pos = place(f, d.x, 0.03 + Math.abs(d.y), d.z, V(0, 1, 0));
        vox(pos.x, pos.y, pos.z, tn, GOLD, f.start + 1.2 + rnd(0, 0.4), 1.4, vS.copy(pos).add(rndSphere(V(0, 0, 0), 0.6)), 2.0);
      }
      for (let k = 0; k < 7; k++) {
        const a = k / 6 * Math.PI * 2, pistil = k === 6;
        for (let i = 0; i <= 10; i++) {
          const t = i / 10, r = pistil ? 0 : t * 0.13 * s, y = 0.05 + t * (pistil ? 0.36 : 0.32) * s;
          const tipCol = pistil ? [0.55, 0.75, 0.35] : [0.32, 0.13, 0.06];
          const col = i >= 9 ? tipCol : [0.82, 0.88, 0.58];
          const pos = place(f, Math.cos(a) * r, y, Math.sin(a) * r, V(0, 1, 0));
          vox(pos.x, pos.y, pos.z, tn, col, f.start + 2.0 + t * 0.5, 1.0, vS.copy(pos).setY(pos.y - 0.2), i >= 9 ? 1.6 : 0.8);
        }
      }
    }
    for (const f of flowers) (f.kind === 'rose' ? rose : lily)(f);
    sheet(0, Math.PI * 2, 0, 0.3, 0.05, KRAFT, KRAFT_L, 0, true);                                  // main kraft wrap, taller at the back
    sheet(Math.PI * 0.95, Math.PI * 2.05, 0.07, 0.42, 0.07, [0.7, 0.55, 0.38], BEIGE, 0.1);   // lighter outer sheet over the back

    const COUNT = P.length / 3;

    /* ---------- three.js ---------- */
    const renderer = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const canvas = renderer.domElement;
    canvas.className = 'egg-canvas';
    host.appendChild(canvas);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(38, 1, 0.1, 60);
    const spin = new T.Group(), bob = new T.Group();
    bob.add(spin); scene.add(bob);

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    geo.setAttribute('aStart', new T.Float32BufferAttribute(S, 3));
    geo.setAttribute('aCol', new T.Float32BufferAttribute(C, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(NR, 3));
    geo.setAttribute('aInfo', new T.Float32BufferAttribute(I, 4));
    geo.translate(0, 0.08, 0);                         // centre the bouquet (cone tip to top bloom)
    const uniforms = { uT: { value: 0 }, uPx: { value: 500 }, uVS: { value: VS }, uBloom: { value: 0 } };
    const VERT = `
      attribute vec3 aStart, aCol; attribute vec4 aInfo;
      uniform float uT, uPx, uVS, uBloom, uHalo;
      varying vec3 vC; varying float vA, vE, vP;
      void main() {
        float q = (uT - aInfo.x) / aInfo.y;
        float p = clamp(q, 0.0, 1.0), e = 1.0 - pow(1.0 - p, 3.0);
        float ph = aInfo.w * 6.2831;
        vec3 swirl = vec3(sin(uT * 1.3 + ph), cos(uT * 1.1 + ph * 1.7), sin(uT * 0.9 + ph * 2.3)) * 0.22 * (1.0 - e);
        vec3 pos = mix(aStart + vec3(0.0, 0.08, 0.0), position, e) + swirl;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        vec3 n = normalize(normalMatrix * normal);
        float lit = 0.45 + 0.5 * abs(dot(n, normalize(vec3(0.45, 0.6, 0.66)))) + 0.25 * pow(1.0 - abs(n.z), 2.0);
        float flash = smoothstep(0.7, 1.0, q) * exp(-max(q - 1.0, 0.0) * 2.5);          // a little pop as it locks in
        float shimmer = 0.9 + 0.1 * sin(uT * (1.5 + aInfo.w * 3.0) + ph);
        vec3 col = aCol * lit * shimmer;
        vC = mix(vec3(1.0, 0.92, 0.78), col, smoothstep(0.35, 1.0, e)) * (1.0 + flash * 0.6);
        vA = smoothstep(0.0, 0.15, q); vP = e;
        vE = aInfo.z * (0.45 + uBloom * 0.9) + flash * 0.8;
        float size = uVS * mix(0.4, 1.0, e) * (uHalo > 0.5 ? 3.2 : 1.08);
        gl_PointSize = vA > 0.001 ? size * uPx / -mv.z : 0.0;
      }`;
    const coreMat = new T.ShaderMaterial({
      uniforms: Object.assign({ uHalo: { value: 0 } }, uniforms), vertexShader: VERT,
      fragmentShader: `
        varying vec3 vC; varying float vA, vE, vP;
        void main() {
          if (vP < 0.6) discard;                                   // specks in flight are drawn by the halo pass
          vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
          float edge = max(p.x, p.y);
          gl_FragColor = vec4(vC * (1.0 - 0.18 * smoothstep(0.6, 1.0, edge)), 1.0);   // a soft bevel: reads as a cube
        }`,
    });
    const haloMat = new T.ShaderMaterial({
      uniforms: Object.assign({ uHalo: { value: 1 } }, uniforms), vertexShader: VERT,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      fragmentShader: `
        varying vec3 vC; varying float vA, vE, vP;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float d = length(p);
          if (d > 1.0) discard;
          float sq = 1.0 - smoothstep(0.22, 0.34, max(abs(p.x), abs(p.y)));          // the square speck itself
          float glow = pow(1.0 - d, 2.2);
          float a = vA * (glow * 0.4 * vE + sq * (1.0 - smoothstep(0.55, 0.65, vP)) * 0.9);
          gl_FragColor = vec4(vC, a);
        }`,
    });
    const core = new T.Points(geo, coreMat), halo = new T.Points(geo, haloMat);
    core.frustumCulled = halo.frustumCulled = false;
    halo.renderOrder = 1;
    spin.add(core, halo);

    /* ---------- stardust: slow orbits round the bouquet + the finale burst ---------- */
    const ND = 520, NB = 260, dP = [], dI = [], dC = [];
    const DUST = [[1, 0.86, 0.58], [1, 0.72, 0.8], [1, 1, 1]];
    for (let i = 0; i < ND + NB; i++) {
      const burst = i >= ND, c = DUST[Math.random() * 3 | 0];
      if (!burst) dP.push(rnd(0.9, 3.2), rnd(-2.2, 2.4), rnd(0, 6.283));             // radius, height, angle
      else { const d = rndSphere(V(0, 0, 0), 1).normalize(); dP.push(d.x, d.y * 0.8 + 0.25, d.z); }
      dI.push(burst ? 1 : 0, rnd(0.05, 0.22) * (Math.random() < 0.5 ? -1 : 1), rnd(0.8, 3.5), rnd(0, 6.283));   // kind, orbit speed, twinkle, phase
      dC.push(c[0], c[1], c[2]);
    }
    const dGeo = new T.BufferGeometry();
    dGeo.setAttribute('position', new T.Float32BufferAttribute(dP, 3));
    dGeo.setAttribute('aInfo', new T.Float32BufferAttribute(dI, 4));
    dGeo.setAttribute('aCol', new T.Float32BufferAttribute(dC, 3));
    const dMat = new T.ShaderMaterial({
      uniforms: { uT: uniforms.uT, uPx: uniforms.uPx, uFinale: { value: SHOW.finale } },
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `
        attribute vec4 aInfo; attribute vec3 aCol; uniform float uT, uPx, uFinale; varying vec3 vC; varying float vA;
        void main() {
          vec3 pos; float a;
          if (aInfo.x < 0.5) {
            float ang = position.z + uT * aInfo.y;
            pos = vec3(cos(ang) * position.x, position.y + sin(uT * 0.3 + aInfo.w) * 0.15, sin(ang) * position.x);
            a = smoothstep(0.5, 4.0, uT) * (0.35 + 0.3 * smoothstep(uFinale, uFinale + 3.0, uT));
          } else {
            float k = max(uT - uFinale - 0.3, 0.0);
            pos = vec3(0.0, 0.55, 0.0) + position * (3.2 * (1.0 - exp(-k * 0.9))) + vec3(0.0, -0.05 * k * k, 0.0);
            a = step(0.001, k) * exp(-k * 0.28) * 0.9 + step(0.001, k) * 0.12;
          }
          float tw = 0.5 + 0.5 * sin(uT * aInfo.z + aInfo.w);
          vA = a * (0.35 + 0.65 * tw);
          vC = aCol;
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = vA > 0.002 ? 0.075 * (0.7 + 0.6 * tw) * uPx / -mv.z : 0.0;
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float star = max(0.0, 1.0 - abs(p.x) * 6.0) * max(0.0, 1.0 - abs(p.y)) + max(0.0, 1.0 - abs(p.y) * 6.0) * max(0.0, 1.0 - abs(p.x));
          float sq = 1.0 - smoothstep(0.18, 0.3, max(abs(p.x), abs(p.y)));
          float a = vA * min(1.0, sq + star * 0.7 + pow(max(0.0, 1.0 - length(p)), 3.0) * 0.5);
          if (a < 0.003) discard;
          gl_FragColor = vec4(vC, a);
        }`,
    });
    const dust = new T.Points(dGeo, dMat);
    dust.frustumCulled = false; dust.renderOrder = 2;
    scene.add(dust);

    /* ---------- size, spin, drag ---------- */
    function resize() {
      const w = host.clientWidth || window.innerWidth, h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
      const dist = Math.max(9.6, 2.2 / (tan * camera.aspect) + 1.4);   // portrait phones: back off until it fits across
      camera.position.set(0, 0.35, dist); camera.lookAt(0, 0.05, 0);
      camera.updateProjectionMatrix();
      uniforms.uPx.value = renderer.getDrawingBufferSize(new T.Vector2()).y / (2 * tan);
    }
    resize();
    window.addEventListener('resize', resize);

    let yaw = 0, vel = 0, hold = false, dragging = false, lastX = 0, lastMove = 0;
    const down = e => { dragging = true; lastX = e.clientX; lastMove = performance.now(); canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); };
    const move = e => {
      if (!dragging) return;
      const dx = e.clientX - lastX, now = performance.now();
      lastX = e.clientX;
      yaw += dx * 0.009;
      vel = dx * 0.009 / Math.max(0.008, (now - lastMove) / 1000);
      lastMove = now;
    };
    const up = () => { dragging = false; };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    /* ---------- loop ---------- */
    const clock = new T.Clock();
    let t = reduce ? 25 : 0, raf = 0, alive = true;
    const auto = () => (reduce ? 0.12 : 0.32 + 0.07 * Math.sin(t * 0.35));
    function frame() {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      t += dt;
      uniforms.uT.value = t;
      uniforms.uBloom.value = sm((t - SHOW.finale) / 1.5) * (1 - 0.55 * sm((t - SHOW.finale - 2) / 3));
      if (!dragging && !hold) { vel += (auto() - vel) * Math.min(1, dt * 1.5); yaw += vel * dt; }
      spin.rotation.y = yaw;
      bob.position.y = Math.sin(t * 0.6) * 0.07;
      bob.rotation.z = Math.sin(t * 0.45) * 0.02;
      renderer.render(scene, camera);
    }
    frame();
    if (opts.onReady) opts.onReady({ voxels: COUNT });

    return {
      voxels: COUNT,
      get time() { return t; },
      set time(v) { t = v; },
      get yaw() { return yaw; }, set yaw(v) { yaw = v; },
      set hold(v) { hold = !!v; },                    // stop the automatic spin (testing)
      destroy() {
        alive = false;
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        canvas.removeEventListener('pointerdown', down);
        geo.dispose(); dGeo.dispose(); coreMat.dispose(); haloMat.dispose(); dMat.dispose();
        renderer.dispose();
        if (renderer.forceContextLoss) renderer.forceContextLoss();
        canvas.remove();
      },
    };
  }

  window.KoalaBouquet = { mount };
})();
