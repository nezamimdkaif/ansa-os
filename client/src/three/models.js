// Procedural 3D model library (three.js). Units: 1 unit = 1 cm. Y is up, nose = -Z.
// Pure geometry/materials: runs in plain Node (text/image textures only when `document` exists).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PI = Math.PI;
const HAS_DOC = typeof document !== 'undefined';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------ */
/* materials / helpers                                                  */
/* ------------------------------------------------------------------ */
const PAL = {
  gold: [0xd9b24a, 0.26, 1], silver: [0xc9cdd3, 0.28, 0.95], steel: [0x8e949c, 0.4, 0.9],
  alu: [0xb9bec6, 0.35, 0.85], black: [0x121316, 0.5, 0], plastic: [0x1b1c20, 0.42, 0],
  pcbBlack: [0x15161a, 0.32, 0, { clearcoat: 0.4, clearcoatRoughness: 0.4 }],
  carbon: [0x1d1e23, 0.36, 0.25], white: [0xf1f1ef, 0.4, 0], offwhite: [0xe3e3df, 0.38, 0],
  pcbWhite: [0xf0f0ec, 0.33, 0, { clearcoat: 0.3 }],
  grey: [0x8d9197, 0.5, 0.05], darkgrey: [0x3a3d43, 0.5, 0.1], midgrey: [0x62666d, 0.5, 0.1],
  lightgrey: [0xc9ccd1, 0.45, 0.05], blue: [0x1f5fd0, 0.34, 0, { clearcoat: 0.4 }],
  purple: [0x5b2c87, 0.34, 0, { clearcoat: 0.4 }], green: [0x1f7a45, 0.34, 0, { clearcoat: 0.4 }],
  red: [0xc9332b, 0.4, 0], orange: [0xff7a1a, 0.4, 0], yellow: [0xf2c230, 0.4, 0],
  rubber: [0x161616, 0.92, 0], glass: [0x0b0e13, 0.08, 0.3, { clearcoat: 1 }],
  cream: [0xd6ccae, 0.5, 0.1], ceramic: [0xd8cfae, 0.55, 0.05], copper: [0xb7703b, 0.4, 0.8],
  brown: [0x6a3f20, 0.5, 0], wireRed: [0xcc1f1f, 0.5, 0], wireBlack: [0x0d0d0d, 0.5, 0],
  wireWhite: [0xeeeeee, 0.5, 0], wireYellow: [0xe6c02a, 0.5, 0], wireBlue: [0x2a52c9, 0.5, 0],
  wireOrange: [0xf07a1a, 0.5, 0], wireBrown: [0x6a3f20, 0.5, 0], wireGreen: [0x1f9a4a, 0.5, 0],
  shrink: [0x1c4fb8, 0.28, 0, { clearcoat: 0.8, clearcoatRoughness: 0.25 }],
  lipo: [0x1d2a46, 0.38, 0, { clearcoat: 0.5 }], dome: [0x2b2d32, 0.25, 0, { transparent: true, opacity: 0.6, depthWrite: false }],
  tipG: [0x2fa84f, 0.45, 0], tipR: [0xd8352a, 0.45, 0], water: [0x2c6f9c, 0.5, 0],
};
let CUR = null; // current build context
function M(name) {
  const c = CUR; if (c.mats[name]) return c.mats[name];
  const [color, rough, metal, ex] = PAL[name] || PAL.grey;
  const p = { color, roughness: rough, metalness: metal, ...(ex || {}) };
  const m = (ex && ex.clearcoat) ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
  return (c.mats[name] = m);
}
function G(key, make) { const c = CUR; return c.geoms[key] || (c.geoms[key] = make()); }
function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }
function put(parent, obj, x = 0, y = 0, z = 0) { obj.position.set(x, y, z); parent.add(obj); return obj; }
function rbox(parent, w, h, d, r, mat, x = 0, y = 0, z = 0) {
  r = Math.max(0.001, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  const geo = G(`rb${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
  return put(parent, shadowed(new THREE.Mesh(geo, M(mat))), x, y, z);
}
function box(parent, w, h, d, mat, x = 0, y = 0, z = 0) {
  return put(parent, shadowed(new THREE.Mesh(G(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)), M(mat))), x, y, z);
}
function cyl(parent, rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 24) {
  return put(parent, shadowed(new THREE.Mesh(G(`c${rt}|${rb}|${h}|${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), M(mat))), x, y, z);
}
function sph(parent, r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = put(parent, shadowed(new THREE.Mesh(G(`s${r}`, () => new THREE.SphereGeometry(r, 24, 16)), M(mat))), x, y, z);
  m.scale.set(sx, sy, sz); return m;
}
// rounded disc (lathe), axis Y, centred on y=0
function disc(parent, r, h, bev, mat, x = 0, y = 0, z = 0, seg = 24) {
  bev = Math.min(bev, r * 0.9, h / 2);
  const geo = G(`d${r}|${h}|${bev}|${seg}`, () => {
    const pts = [new THREE.Vector2(0, -h / 2)];
    for (let i = 0; i <= 2; i++) { const a = (i / 2) * PI / 2; pts.push(new THREE.Vector2(r - bev + Math.sin(a) * bev, -h / 2 + bev - Math.cos(a) * bev)); }
    for (let i = 0; i <= 2; i++) { const a = (i / 2) * PI / 2; pts.push(new THREE.Vector2(r - bev + Math.cos(a) * bev, h / 2 - bev + Math.sin(a) * bev)); }
    pts.push(new THREE.Vector2(0, h / 2));
    return new THREE.LatheGeometry(pts, seg);
  });
  return put(parent, shadowed(new THREE.Mesh(geo, M(mat))), x, y, z);
}
function tube(parent, pts, r, mat, seg = 20) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const m = shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 6, false), M(mat)));
  parent.add(m); return m;
}
function limb(parent, a, b, r, mat) { // capsule between two points
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = Math.max(0.01, A.distanceTo(B) - 2 * r);
  const m = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 12), M(mat)));
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  parent.add(m); return m;
}
function textTex(lines, wpx, hpx, bg, fg, weight = 'bold') {
  if (!HAS_DOC) return null;
  const c = document.createElement('canvas'); c.width = wpx; c.height = hpx;
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, wpx, hpx); }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ls = Array.isArray(lines) ? lines : [lines];
  let fs = (hpx / ls.length) * 0.7;
  const font = () => `${weight} ${fs}px Helvetica, Arial, sans-serif`;
  x.font = font();
  while (ls.some((t) => x.measureText(t).width > wpx * 0.92) && fs > 6) { fs -= 2; x.font = font(); }
  ls.forEach((t, i) => x.fillText(t, wpx / 2, (hpx / ls.length) * (i + 0.5)));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
// text plane lying on a top surface (faces +Y) -- skipped without DOM
function labelTop(parent, lines, w, d, x, y, z, bg, fg, rotY = 0) {
  const tex = textTex(lines, 512, Math.round(512 * d / w), bg, fg); if (!tex) return null;
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: !bg, roughness: 0.5 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -PI / 2; m.rotation.z = rotY; return put(parent, m, x, y + 0.004, z);
}
function labelFace(parent, lines, w, h, x, y, z, bg, fg, rotY = 0) { // vertical plane facing +Z (rotate with rotY)
  const tex = textTex(lines, 512, Math.round(512 * h / w), bg, fg); if (!tex) return null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: !bg, roughness: 0.4 }));
  m.rotation.y = rotY; return put(parent, m, x, y, z);
}
function pinRow(parent, n, x, y, z, along = 'x', h = 0.4) {
  const p = 0.254, L = n * p;
  rbox(parent, along === 'x' ? L : p, 0.25, along === 'x' ? p : L, 0.02, 'plastic', x, y + 0.125, z);
  const geo = G(`pin${h}`, () => new THREE.BoxGeometry(0.064, h, 0.064));
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * p;
    put(parent, shadowed(new THREE.Mesh(geo, M('gold'))), x + (along === 'x' ? o : 0), y + 0.25 + h / 2 - 0.15, z + (along === 'x' ? 0 : o));
  }
}
function smd(parent, x, z, t, w = 0.1, d = 0.06, mat = 'cream', h = 0.05) { return box(parent, w, h, d, mat, x, t + h / 2, z); }
function hole(parent, x, z, t, ro = 0.14, ri = 0.08) {
  const ring = new THREE.Mesh(G(`ring${ro}`, () => new THREE.RingGeometry(ri, ro, 20)), M('gold')); ring.rotation.x = -PI / 2; put(parent, ring, x, t + 0.003, z);
  const dk = new THREE.Mesh(G(`hole${ri}`, () => new THREE.CircleGeometry(ri, 20)), new THREE.MeshBasicMaterial({ color: 0x050505 })); dk.rotation.x = -PI / 2; put(parent, dk, x, t + 0.004, z);
}
function pcb(parent, w, d, t, mat, r = 0.12) { return rbox(parent, w, t, d, r, mat, 0, t / 2, 0); }
function chip(parent, x, z, t, w, d, h, label, mat = 'plastic', fs) {
  const c = rbox(parent, w, h, d, Math.min(0.03, h / 2), mat, x, t + h / 2, z);
  if (label) labelTop(parent, label, w * 0.92, d * 0.5, x, t + h, z, null, '#cfd2d6');
  const dot = new THREE.Mesh(G('dot', () => new THREE.CircleGeometry(0.025, 8)), M('silver')); dot.rotation.x = -PI / 2; put(parent, dot, x - w / 2 + 0.07, t + h + 0.003, z + d / 2 - 0.07);
  return c;
}
function grp(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); return put(parent, g, x, y, z); }

/* ------------------------------------------------------------------ */
/* propeller                                                            */
/* ------------------------------------------------------------------ */
function propBladeGeo(R, spin, tintTip) {
  const stations = 10, M_ = 8, r0 = R * 0.07, cmax = R * 0.2;
  const pos = [], col = [], idx = [];
  const base = new THREE.Color(PAL.plastic[0]).lerp(new THREE.Color(0x3a3c42), 0.4);
  const tip = new THREE.Color(tintTip);
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, s = r0 + (R - r0) * t, tn = s / R;
    const chord = cmax * (0.12 + 0.88 * Math.sqrt(Math.max(0, 1 - Math.pow((tn - 0.42) / 0.62, 2))));
    const pitch = clamp(Math.atan((0.45 * 2 * R) / (2 * PI * Math.max(0.12, tn) * R)), 0.1, 0.62);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const tint = clamp((tn - 0.82) / 0.12, 0, 1);
    for (let j = 0; j < M_; j++) {
      const a = (j / M_) * 2 * PI;
      const u = -(chord / 2) * Math.cos(a);
      const v = chord * 0.055 * Math.sin(a) * (a < PI ? 1.25 : 0.7);
      const zc = spin > 0 ? u : -u;
      pos.push(s, v * cp - u * sp, zc * cp + v * sp * 0);
      const c = base.clone().lerp(tip, tint); col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < stations; i++) for (let j = 0; j < M_; j++) {
    const a = i * M_ + j, b = i * M_ + (j + 1) % M_, c = (i + 1) * M_ + j, d = (i + 1) * M_ + (j + 1) % M_;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// spin: +1 = CCW seen from above, -1 = CW. Returns Group with userData.spin (when spinning===true)
function makeProp(R, spin, o = {}) {
  const g = new THREE.Group(); g.name = 'prop'; g.userData.spin = spin;
  const tint = o.tint === false ? 0x3a3c42 : (spin > 0 ? PAL.tipG[0] : PAL.tipR[0]);
  const geo = G(`blade${R}|${spin}|${tint}`, () => propBladeGeo(R, spin, tint));
  const mat = G('propMat', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, side: THREE.DoubleSide }));
  const b1 = shadowed(new THREE.Mesh(geo, mat)); g.add(b1);
  const b2 = shadowed(new THREE.Mesh(geo, mat)); b2.rotation.y = PI; g.add(b2);
  disc(g, R * 0.075, 0.35, 0.1, 'plastic', 0, 0, 0, 20);
  cyl(g, 0.12, 0.38, 0.55, 'silver', 0, 0.42, 0, 16);
  return g;
}

/* ------------------------------------------------------------------ */
/* A2212 motor                                                          */
/* ------------------------------------------------------------------ */
const PROP_Y = 3.15;
function makeMotor() {
  const g = new THREE.Group(); g.name = 'motor';
  box(g, 4.2, 0.22, 0.8, 'red', 0, 0.11, 0);
  box(g, 0.8, 0.22, 4.2, 'red', 0, 0.11, 0);
  disc(g, 1.15, 0.3, 0.1, 'darkgrey', 0, 0.37, 0, 20);
  disc(g, 0.95, 0.5, 0.05, 'copper', 0, 0.65, 0, 16);
  disc(g, 1.42, 2.0, 0.22, 'alu', 0, 1.9, 0, 28);
  disc(g, 1.44, 0.14, 0.05, 'gold', 0, 0.98, 0, 28);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI;
    const s = box(g, 0.22, 0.75, 0.2, 'black', Math.cos(a) * 1.4, 1.5, Math.sin(a) * 1.4); s.rotation.y = -a;
  }
  disc(g, 0.9, 0.12, 0.04, 'steel', 0, 2.9, 0, 20);
  cyl(g, 0.55, 0.62, 0.3, 'gold', 0, 3.0, 0, 20);
  cyl(g, 0.14, 0.14, 1.9, 'steel', 0, 3.2, 0, 12);
  ['wireBlack', 'wireRed', 'wireYellow'].forEach((m, i) => tube(g, [[0.5 + i * 0.05, 0.5, -0.4 + i * 0.4], [1.6, 0.3, -0.4 + i * 0.4], [2.6, 0.25, -0.5 + i * 0.5]], 0.07, m, 8));
  return g;
}

/* ------------------------------------------------------------------ */
/* multirotor                                                           */
/* ------------------------------------------------------------------ */
export const MULTIROTOR_FRAMES = ['quad_x', 'quad_plus', 'quad_h', 'hexa_x', 'hexa_plus', 'octo_x', 'y6', 'x8', 'tri'];
const QX = [[45, 1], [-135, 1], [-45, -1], [135, -1]];
const FRAME_DEF = {
  quad_x: QX,
  quad_plus: [[90, 1], [-90, 1], [0, -1], [180, -1]],
  quad_h: QX.map(([a, s]) => [a, -s]),
  hexa_x: [[90, -1], [-90, 1], [-30, -1], [150, 1], [30, 1], [-150, -1]],
  hexa_plus: [[0, -1], [180, 1], [-120, -1], [60, 1], [-60, 1], [120, -1]],
  octo_x: [-157.5, -112.5, -67.5, -22.5, 22.5, 67.5, 112.5, 157.5].map((a, i) => [a, i % 2 ? -1 : 1]),
  tri: [[60, 1], [-60, -1], [180, -1]],
};
// motors: [{angle (deg clockwise from nose), spin (+1 CCW,-1 CW), layer 'single'|'top'|'bottom'}]
export function multirotorMotors(frame) {
  const out = [];
  if (frame === 'y6') [-60, 60, 180].forEach((a) => { out.push({ angle: a, spin: -1, layer: 'top' }, { angle: a, spin: 1, layer: 'bottom' }); });
  else if (frame === 'x8') QX.forEach(([a, s]) => { out.push({ angle: a, spin: s, layer: 'top' }, { angle: a, spin: -s, layer: 'bottom' }); });
  else (FRAME_DEF[frame] || QX).forEach(([a, s]) => out.push({ angle: a, spin: s, layer: 'single' }));
  return out;
}
function makeLipo(parent, L, H, W, o = {}) {
  const g = grp(parent);
  rbox(g, L, H, W, Math.min(H, W) * 0.22, 'lipo', 0, 0, 0);
  box(g, L * 0.05, H * 0.9, W * 0.98, 'black', L / 2 - L * 0.04, 0, 0);
  box(g, L * 0.05, H * 0.9, W * 0.98, 'black', -L / 2 + L * 0.04, 0, 0);
  if (o.label) {
    labelTop(g, o.label, L * 0.7, W * 0.7, 0, H / 2, 0, '#e8edf5', '#12213f');
  }
  return g;
}
function buildMultirotor(o, frameOverride) {
  const fr = frameOverride || o.frame;
  const frame = (FRAME_DEF[fr] || fr === 'y6' || fr === 'x8') ? fr : 'quad_x';
  const inch = Number(o.propInch) || 10, mm = Number(o.frameMm) || 450;
  const R = mm / 20, RP = inch * 2.54 / 2;
  const motors = multirotorMotors(frame);
  const g = new THREE.Group();
  const armH = 1.6, armW = 1.9, topY = armH / 2;
  const pw = clamp(R * 0.42, 5.5, 12);
  const dirOf = (a) => [Math.sin(a * PI / 180), -Math.cos(a * PI / 180)];
  if (frame === 'quad_h') {
    const xs = R * Math.SQRT1_2, zs = R * Math.SQRT1_2;
    [-1, 1].forEach((s) => rbox(g, armW, armH, 2 * zs + 2, 0.4, 'carbon', s * xs, 0, 0));
    rbox(g, 2 * xs, armH, armW, 0.4, 'carbon', 0, 0, 0);
  } else {
    [...new Set(motors.map((m) => m.angle))].forEach((a) => {
      const [dx, dz] = dirOf(a);
      const arm = rbox(g, R + 1, armH, armW, 0.4, 'carbon', dx * (R + 1) / 2 - dx * 0.5 + dx * 0.5, 0, dz * (R + 1) / 2);
      arm.rotation.y = PI / 2 - a * PI / 180;
      arm.position.set(dx * (R + 0.5) / 2 + dx * 0.25, 0, dz * (R + 0.5) / 2 + dz * 0.25);
    });
  }
  // centre plates
  [topY + 0.15, -topY - 0.15].forEach((y) => disc(g, pw * 0.58, 0.3, 0.1, 'carbon', 0, y, 0, 40));
  const ph = topY + 0.3;
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => cyl(g, 0.2, 0.2, 2.0, 'silver', a * pw * 0.28, ph + 1.0, b * pw * 0.28, 12));
  // FC stack
  const stack = grp(g, 0, 0, 0);
  const esc = pcb(stack, pw * 0.56, pw * 0.56, 0.16, 'pcbBlack', 0.2); esc.position.y = ph + 0.75;
  rbox(stack, 1.4, 0.45, 0.9, 0.1, 'black', pw * 0.12, ph + 0.75 + 0.35, 0);
  const fc = pcb(stack, pw * 0.56, pw * 0.56, 0.16, 'pcbBlack', 0.2); fc.position.y = ph + 1.75;
  chip(stack, 0, 0, ph + 1.83, 0.9, 0.9, 0.12, null);
  for (let i = 0; i < 3; i++) put(stack, shadowed(new THREE.Mesh(G('jst', () => new THREE.BoxGeometry(0.7, 0.35, 0.5)), M('offwhite'))), pw * 0.22, ph + 2.05, (i - 1) * 0.8);
  // LiPo + straps
  const lipo = makeLipo(g, 11.5, 2.8, 3.5, { label: '4S 14.8V' }); lipo.position.set(0, ph + 2.0 + 1.55, 0); lipo.rotation.y = PI / 2;
  [-2.6, 2.6].forEach((z) => box(g, 3.7, 3.2, 0.5, 'orange', 0, ph + 3.55 - 0.0, z).scale.set(1, 1, 1));
  // nose marker
  const nm = rbox(g, 1.4, 0.35, 2.0, 0.12, 'orange', 0, topY + 0.5, -pw * 0.58 - 0.3); nm.rotation.y = 0;
  // motors + props
  const placeMotor = (m, x, z, parent) => {
    const top = m.layer !== 'bottom';
    const mo = makeMotor(); mo.position.set(x, top ? topY : -topY, z); if (!top) mo.rotation.x = PI;
    parent.add(mo);
    const prop = makeProp(RP, m.spin); prop.position.set(x, top ? topY + PROP_Y + 0.2 : -topY - PROP_Y - 0.2, z);
    parent.add(prop);
    if (m.layer === 'top') { prop.position.y += 0; }
    return { mo, prop };
  };
  motors.forEach((m) => {
    const [dx, dz] = dirOf(m.angle);
    if (frame === 'tri' && m.angle === 180) {
      const piv = grp(g, dx * R, topY, dz * R); piv.rotation.z = 0.22; piv.name = 'tailTilt';
      const mo = makeMotor(); piv.add(mo);
      const prop = makeProp(RP, m.spin); prop.position.y = PROP_Y + 0.2; piv.add(prop);
      rbox(g, 2.6, 1.6, 3.0, 0.3, 'blue', dx * R * 0.97, -0.2, dz * R * 0.97 - 1.7).visible = true;
      return;
    }
    placeMotor(m, dx * R, dz * R, g);
  });
  g.rotation.y = 0;
  return g;
}

/* ------------------------------------------------------------------ */
/* boards                                                               */
/* ------------------------------------------------------------------ */
function usbC(parent, x, y, z, rotY = 0) {
  const g = grp(parent, x, y, z); g.rotation.y = rotY;
  rbox(g, 0.9, 0.32, 0.75, 0.14, 'silver', 0, 0.16, 0);
  rbox(g, 0.1, 0.18, 0.5, 0.04, 'black', 0.4, 0.16, 0).scale.set(1, 1, 1);
  return g;
}
function blackPill(label) {
  const g = new THREE.Group(); const t = 0.12;
  pcb(g, 5.3, 2.1, t, 'pcbBlack', 0.12);
  usbC(g, -2.4, t, 0, 0);
  pinRow(g, 20, 0, t, 0.89, 'x'); pinRow(g, 20, 0, t, -0.89, 'x');
  chip(g, 0.15, 0, t, 0.8, 0.8, 0.1, label);
  [[-1.55, 0.45], [-1.55, -0.45]].forEach(([x, z]) => { rbox(g, 0.38, 0.2, 0.38, 0.04, 'silver', x, t + 0.1, z); cyl(g, 0.1, 0.1, 0.08, 'black', x, t + 0.24, z, 12); });
  rbox(g, 0.5, 0.12, 0.28, 0.04, 'silver', 1.45, t + 0.06, 0.1);
  box(g, 0.1, 0.05, 0.06, 'blue', 1.9, t + 0.025, -0.45);
  for (let i = 0; i < 14; i++) smd(g, -0.7 + (i % 7) * 0.32, i < 7 ? 0.55 : -0.55, t, 0.1, 0.06);
  [-2.55, 2.55].forEach((x) => [-0.78, 0.78].forEach((z) => hole(g, x, z, t, 0.1, 0.05)));
  labelTop(g, 'WeAct', 0.9, 0.3, 1.2, t, -0.5, null, '#d9dadd');
  return g;
}
function nucleo() {
  const g = new THREE.Group(); const t = 0.16, W = 7.0, D = 8.25;
  pcb(g, W, D, t, 'pcbWhite', 0.2);
  // ST-LINK section
  box(g, W - 0.2, 0.01, 0.05, 'grey', 0, t + 0.004, -1.5);
  rbox(g, 0.9, 0.42, 0.95, 0.1, 'silver', 0, t + 0.21, -D / 2 + 0.35);
  chip(g, 0, -2.7, t, 0.75, 0.75, 0.1, 'STM32F103');
  rbox(g, 0.5, 0.12, 0.3, 0.04, 'silver', 1.5, t + 0.06, -2.9);
  [-2.9, 2.9].forEach((x) => cyl(g, 0.14, 0.14, 0.06, 'gold', x, t + 0.03, -3.6, 10));
  for (let i = 0; i < 3; i++) box(g, 0.14, 0.06, 0.14, ['red', 'green', 'orange'][i] === 'orange' ? 'yellow' : ['red', 'green'][i], -1.8 + i * 0.35, t + 0.03, -1.9);
  // Morpho male headers (outer) + Arduino female headers (inner)
  [-1, 1].forEach((s) => {
    pinRow(g, 19, s * 3.15, t, 1.35, 'z'); pinRow(g, 19, s * 2.9, t, 1.35, 'z');
    rbox(g, 0.26, 0.85, 2.03, 0.04, 'plastic', s * 2.35, t + 0.425, 0.05);
    rbox(g, 0.26, 0.85, 2.54, 0.04, 'plastic', s * 2.35, t + 0.425, 2.85 - 0.0);
    for (let i = 0; i < 8; i++) box(g, 0.1, 0.02, 0.1, 'gold', s * 2.35, t + 0.86, -0.9 + 0.254 * (i + 0.5));
    for (let i = 0; i < 10; i++) box(g, 0.1, 0.02, 0.1, 'gold', s * 2.35, t + 0.86, 1.58 + 0.254 * (i + 0.5));
  });
  chip(g, 0, 1.35, t, 1.05, 1.05, 0.14, 'STM32L476RG');
  rbox(g, 0.36, 0.2, 0.36, 0.05, 'blue', -0.8, t + 0.1, 3.2); rbox(g, 0.36, 0.2, 0.36, 0.05, 'black', 0.8, t + 0.1, 3.2);
  rbox(g, 0.5, 0.12, 0.28, 0.04, 'silver', 0.9, t + 0.06, 2.4);
  box(g, 0.14, 0.06, 0.14, 'green', -0.3, t + 0.03, 2.6);
  for (let i = 0; i < 10; i++) smd(g, -1.4 + i * 0.3, 0.2 + (i % 2) * 2.0, t, 0.1, 0.06);
  [[-2.9, 3.8], [2.9, 3.8], [-2.9, -1.2], [2.9, -1.2]].forEach(([x, z]) => hole(g, x, z, t, 0.2, 0.12));
  labelTop(g, 'NUCLEO-L476RG', 2.2, 0.4, 0, t, 3.75, null, '#6a6d73');
  return g;
}
function pixhawk() {
  const g = new THREE.Group();
  const W = 8.5, D = 4.4, H = 1.25;
  rbox(g, W, H * 0.55, D, 0.25, 'darkgrey', 0, H * 0.275, 0);
  rbox(g, W - 0.15, H * 0.5, D - 0.15, 0.22, 'offwhite', 0, H * 0.55 + H * 0.25 - 0.02, 0);
  // arrow on top
  const sh = new THREE.Shape(); sh.moveTo(0, 0.8); sh.lineTo(0.55, 0); sh.lineTo(0.2, 0); sh.lineTo(0.2, -0.8); sh.lineTo(-0.2, -0.8); sh.lineTo(-0.2, 0); sh.lineTo(-0.55, 0); sh.closePath();
  const ar = new THREE.Mesh(new THREE.ShapeGeometry(sh), M('orange')); ar.rotation.x = -PI / 2; ar.rotation.z = PI / 2; put(g, ar, -2.4, 1.295, 0);
  labelTop(g, 'Pixhawk 6X', 3.2, 0.8, 0.6, 1.29, 0.1, null, '#33363c');
  const port = (x, z, w, s) => { rbox(g, w, 0.45, 0.16, 0.05, 'plastic', x, 0.5, z + s * 0.08); box(g, w * 0.7, 0.2, 0.05, 'black', x, 0.5, z + s * 0.17); };
  [-3.1, -2.1, -1.1, -0.1, 0.9, 1.9, 2.9].forEach((x, i) => port(x, D / 2, i % 3 === 0 ? 0.85 : 0.8, 1));
  [-3.0, -1.7, -0.4, 0.9, 2.2].forEach((x) => port(x, -D / 2, 1.0, -1));
  rbox(g, 0.7, 0.35, 0.16, 0.05, 'silver', W / 2 - 0.1, 0.45, 0).rotation.y = PI / 2;
  return g;
}
function fc30(o = {}) { // 30.5 mm style flight controller (elara / f405)
  const g = new THREE.Group(); const t = 0.16, S = 3.6, hs = 1.525;
  const base = pcb(g, S, S, t, 'pcbBlack', 0.22);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => hole(g, a * hs, b * hs, t, 0.28, 0.15)));
  chip(g, -0.25, -0.15, t, 0.95, 0.95, 0.14, o.label || null);
  chip(g, 0.85, 0.7, t, 0.3, 0.3, 0.07, null, 'black');
  rbox(g, 0.5, 0.1, 0.3, 0.04, 'silver', 0.9, t + 0.05, -0.55);
  for (let i = 0; i < 4; i++) rbox(g, 0.55, 0.45, 0.45, 0.06, 'offwhite', -1.15 + i * 0.75, t + 0.225, S / 2 - 0.35);
  for (let i = 0; i < 3; i++) { rbox(g, 0.45, 0.45, 0.55, 0.06, 'offwhite', S / 2 - 0.3, t + 0.225, -0.9 + i * 0.9); rbox(g, 0.45, 0.45, 0.55, 0.06, 'offwhite', -S / 2 + 0.3, t + 0.225, -0.9 + i * 0.9); }
  for (let i = 0; i < 16; i++) smd(g, -1.2 + (i % 8) * 0.34, i < 8 ? -1.2 : 1.1, t, 0.1, 0.06);
  rbox(g, 0.5, 0.15, 0.38, 0.04, 'silver', 0, t + 0.075, -S / 2 + 0.35);
  if (HAS_DOC && o.photo) {
    const tex = new THREE.TextureLoader().load('/assets/elara_fc_front.jpg'); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); m.rotation.x = -PI / 2; put(g, m, 0, t + 0.3, 0);
  }
  return g;
}
function elio() {
  const g = new THREE.Group(); const t = 0.16;
  pcb(g, 7.0, 3.4, t, 'pcbBlack', 0.2);
  // ESP32-S3 module
  const mod = grp(g, -1.7, 0, 0);
  rbox(mod, 2.55, 0.12, 1.8, 0.04, 'pcbBlack', 0, t + 0.06, 0);
  rbox(mod, 1.7, 0.2, 1.55, 0.05, 'silver', 0.4, t + 0.22, 0);
  labelTop(mod, ['ESP32-S3', 'WROOM-1'], 1.4, 0.8, 0.4, t + 0.32, 0, null, '#444');
  for (let i = 0; i < 5; i++) box(mod, 0.6, 0.02, 0.06, 'gold', -0.95, t + 0.13, -0.55 + i * 0.28);
  usbC(g, 3.15, t, 0, 0).rotation.y = PI;
  chip(g, 1.5, 0, t, 0.9, 0.9, 0.12, 'STM32');
  pinRow(g, 14, -0.2, t, 1.45, 'x'); pinRow(g, 14, -0.2, t, -1.45, 'x');
  rbox(g, 0.4, 0.2, 0.4, 0.05, 'silver', 2.4, t + 0.1, 1.0); rbox(g, 0.4, 0.2, 0.4, 0.05, 'silver', 2.4, t + 0.1, -1.0);
  for (let i = 0; i < 14; i++) smd(g, 0.4 + (i % 7) * 0.3, i < 7 ? 0.9 : -0.9, t);
  [-3.3, 3.3].forEach((x) => [-1.5, 1.5].forEach((z) => hole(g, x, z, t, 0.16, 0.09)));
  return g;
}

/* ------------------------------------------------------------------ */
/* sensors                                                              */
/* ------------------------------------------------------------------ */
function breakout(o) {
  const g = new THREE.Group(); const t = 0.15;
  pcb(g, o.w, o.d, t, o.color, 0.1);
  pinRow(g, o.pins, 0, t, -(o.d / 2 - 0.16), 'x');
  (o.holes || []).forEach(([x, z]) => hole(g, x, z, t, 0.14, 0.08));
  (o.chips || []).forEach(([x, z, w, d, h, label, mat]) => chip(g, x, z, t, w, d, h, label || null, mat || 'black'));
  (o.smds || []).forEach(([x, z]) => smd(g, x, z, t, 0.1, 0.06));
  return g;
}
function mpu6050() {
  const g = breakout({ w: 2.1, d: 1.6, color: 'blue', pins: 8, holes: [[-0.9, 0.55], [0.9, 0.55]], chips: [[0.2, 0.1, 0.45, 0.45, 0.09, 'MPU-6050']], smds: [[-0.5, 0.2], [-0.5, -0.1], [0.8, 0.2], [0.8, -0.1], [-0.1, 0.5], [0.4, 0.5]] });
  box(g, 0.18, 0.1, 0.18, 'black', -0.7, 0.2, 0.1); box(g, 0.1, 0.04, 0.1, 'red', 0.95, 0.17, -0.15);
  return g;
}
function icm42668() {
  return breakout({ w: 1.5, d: 1.3, color: 'purple', pins: 6, holes: [[-0.6, 0.4], [0.6, 0.4]], chips: [[0, 0.1, 0.25, 0.3, 0.07, null, 'plastic']], smds: [[-0.4, 0.1], [0.4, 0.1], [0.2, 0.45], [-0.2, 0.45]] });
}
function bmp(label) {
  const g = breakout({ w: 1.5, d: 1.1, color: 'purple', pins: 6, holes: [[-0.6, 0.3]], smds: [[-0.4, 0], [0.5, 0.25], [0.5, -0.05]] });
  rbox(g, 0.27, 0.1, 0.21, 0.02, 'silver', 0.05, 0.2, 0.15); cyl(g, 0.02, 0.02, 0.02, 'black', 0.12, 0.26, 0.15, 8);
  return g;
}
function mag() {
  const g = breakout({ w: 1.45, d: 1.3, color: 'blue', pins: 5, holes: [[-0.55, 0.4], [0.55, 0.4]], chips: [[0.0, 0.15, 0.3, 0.3, 0.08, null]], smds: [[-0.35, 0.1], [0.4, 0.1], [0.1, 0.5], [-0.2, 0.5]] });
  box(g, 0.2, 0.1, 0.12, 'black', 0.4, 0.2, 0.35);
  return g;
}
function gps(small) {
  const g = new THREE.Group(); const R = 1.5;
  disc(g, R, 0.25, 0.08, 'black', 0, 0.125, 0);
  box(g, 2.0, 0.35, 2.0, 'ceramic', 0, 0.42, 0); box(g, 1.1, 0.05, 1.1, 'black', 0, 0.62, 0);
  box(g, 0.3, 0.06, 0.3, 'gold', 0.3, 0.65, 0.3);
  const dome = new THREE.Mesh(G('gdome', () => new THREE.SphereGeometry(R, 40, 16, 0, PI * 2, 0, PI / 2)), M('dome')); dome.scale.y = 0.55; put(g, dome, 0, 0.25, 0);
  tube(g, [[R * 0.9, 0.2, 0], [R + 0.8, 0.15, 0.4], [R + 2.2, 0.1, 1.2], [R + 3.8, 0.1, 1.0]], 0.1, 'wireBlack', 20);
  rbox(g, 0.6, 0.35, 0.8, 0.06, 'offwhite', R + 4.0, 0.15, 1.0);
  return g;
}
function l89h() {
  const g = new THREE.Group(); const t = 0.14;
  pcb(g, 2.5, 2.5, t, 'green', 0.1);
  box(g, 1.8, 0.4, 1.8, 'ceramic', 0, t + 0.2, 0); box(g, 1.2, 0.04, 1.2, 'black', 0, t + 0.42, 0); box(g, 0.3, 0.05, 0.3, 'gold', 0.2, t + 0.43, 0.2);
  pinRow(g, 8, 0, t, 1.1, 'x');
  for (let i = 0; i < 6; i++) smd(g, -1.0 + i * 0.4, -1.1, t);
  [-1.1, 1.1].forEach((x) => [-1.1].forEach((z) => hole(g, x, z, t, 0.12, 0.06)));
  return g;
}
function tfmini() {
  const g = new THREE.Group();
  rbox(g, 4.2, 1.6, 1.6, 0.3, 'plastic', 0, 0.8, 0);
  rbox(g, 4.0, 0.5, 1.5, 0.2, 'darkgrey', 0, 1.35, 0);
  [[-1.2, 0.5], [1.1, 0.4]].forEach(([x, r]) => {
    const l = cyl(g, r, r, 0.3, 'glass', x, 0.8, 0.8, 28); l.rotation.x = PI / 2;
    const ring = cyl(g, r + 0.08, r + 0.08, 0.15, 'steel', x, 0.8, 0.72, 28); ring.rotation.x = PI / 2;
  });
  rbox(g, 5.0, 0.18, 0.6, 0.05, 'plastic', 0, 0.09, 0).visible = true;
  tube(g, [[-2.1, 0.8, 0], [-3.2, 0.7, -0.3], [-4.6, 0.3, -0.8], [-5.6, 0.2, -0.4]], 0.09, 'wireBlack');
  rbox(g, 0.7, 0.35, 0.5, 0.06, 'offwhite', -5.9, 0.2, -0.4);
  labelTop(g, 'TFmini', 1.2, 0.4, 1.0, 1.6, -0.1, null, '#c8c8c8');
  return g;
}
function encoders() {
  const g = new THREE.Group();
  const m = cyl(g, 1.2, 1.2, 3.6, 'alu', 0, 0, 0, 36); m.rotation.z = PI / 2; m.position.x = 0; m.position.y = 1.3;
  const cap = cyl(g, 1.22, 1.22, 0.3, 'darkgrey', 1.9, 1.3, 0, 36); cap.rotation.z = PI / 2;
  const sh = cyl(g, 0.12, 0.12, 2.0, 'steel', -2.8, 1.3, 0, 12); sh.rotation.z = PI / 2;
  const dg = grp(g, 2.6, 1.3, 0); dg.userData.spin = 1; dg.name = 'encoderDisk';
  const dd = cyl(dg, 0.95, 0.95, 0.06, 'black', 0, 0, 0, 40); dd.rotation.z = PI / 2;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI; const s = box(dg, 0.07, 0.35, 0.1, 'silver', 0, Math.cos(a) * 0.65, Math.sin(a) * 0.65); s.rotation.x = a; }
  cyl(g, 0.15, 0.15, 0.7, 'steel', 2.3, 1.3, 0, 12).rotation.z = PI / 2;
  // sensor PCB with optical fork
  const sp = grp(g, 2.6, 0.15, 0);
  rbox(sp, 0.2, 0.2 + 0.01, 0.2, 0.01, 'black', 0, 0, 0).visible = false;
  const pb = rbox(g, 0.9, 0.12, 1.8, 0.06, 'green', 2.6, 0.2, 0); pb.position.y = 0.2;
  rbox(g, 0.32, 0.55, 0.9, 0.05, 'black', 2.6, 0.55, 1.1).visible = true;
  rbox(g, 0.7, 0.15, 0.2, 0.03, 'black', 2.6, 0.3, -0.75);
  tube(g, [[2.6, 0.2, -1.0], [3.6, 0.15, -1.6], [4.8, 0.1, -1.6]], 0.07, 'wireYellow');
  tube(g, [[2.7, 0.2, -1.0], [3.6, 0.15, -1.5], [4.8, 0.1, -1.4]], 0.07, 'wireRed');
  box(g, 3.2, 0.12, 1.8, 'darkgrey', -0.5, -0.06, 0);
  return g;
}

/* ------------------------------------------------------------------ */
/* propulsion parts                                                     */
/* ------------------------------------------------------------------ */
function simonk(g0) {
  const g = g0 || new THREE.Group(); const L = 4.5, W = 2.4, H = 0.9;
  rbox(g, L, H, W, 0.35, 'shrink', 0, H / 2 + 0.0, 0);
  box(g, 0.15, H * 0.85, W * 0.85, 'shrink', -L / 2, H / 2, 0);
  labelTop(g, ['30A', 'SimonK'], 2.6, 1.3, 0, H, 0, null, '#f4f4f4', 0);
  // motor wires (3 black) with bullet connectors
  [-0.7, 0, 0.7].forEach((z) => {
    tube(g, [[-L / 2, 0.45, z * 0.5], [-L / 2 - 1.0, 0.4, z * 0.9], [-L / 2 - 2.4, 0.4, z * 1.1]], 0.11, 'wireBlack');
    const b = cyl(g, 0.1, 0.1, 0.5, 'gold', -L / 2 - 2.7, 0.4, z * 1.1, 10); b.rotation.z = PI / 2;
  });
  // power wires
  tube(g, [[L / 2, 0.45, 0.45], [L / 2 + 1.2, 0.4, 0.8], [L / 2 + 2.6, 0.35, 1.0]], 0.15, 'wireRed');
  tube(g, [[L / 2, 0.45, -0.05], [L / 2 + 1.2, 0.4, -0.5], [L / 2 + 2.6, 0.35, -0.8]], 0.15, 'wireBlack');
  // servo lead
  ['wireBrown', 'wireRed', 'wireOrange'].forEach((m, i) => tube(g, [[L / 2, 0.4, -0.75 - i * 0.12], [L / 2 + 1.2, 0.3, -1.3 - i * 0.15], [L / 2 + 2.6, 0.25, -2.0 - i * 0.18]], 0.06, m, 12));
  rbox(g, 0.8, 0.4, 0.55, 0.05, 'plastic', L / 2 + 2.9, 0.25, -2.2);
  return g;
}
function a2212() {
  const g = new THREE.Group();
  const m = makeMotor(); g.add(m);
  return g;
}
function prop1045(o) {
  const R = 10 * 2.54 / 2; const spin = String(o.spin || 'CCW').toUpperCase() === 'CW' ? -1 : 1;
  const g = new THREE.Group(); const p = makeProp(R, spin, { tint: false }); delete p.userData.spin; g.add(p);
  p.position.y = 0.2; return g;
}
function battery4s() {
  const g = new THREE.Group(); const L = 11.5, H = 3.0, W = 3.5;
  const pack = makeLipo(g, L, H, W, { label: ['4S  14.8V', '3300mAh 35C'] }); pack.position.y = H / 2;
  // XT60 lead
  tube(g, [[L / 2, 0.9, 0.5], [L / 2 + 1.5, 0.8, 1.0], [L / 2 + 3.5, 0.6, 1.4]], 0.17, 'wireRed');
  tube(g, [[L / 2, 0.7, -0.2], [L / 2 + 1.5, 0.6, 0.4], [L / 2 + 3.5, 0.6, 0.8]], 0.17, 'wireBlack');
  rbox(g, 1.6, 0.8, 1.2, 0.12, 'yellow', L / 2 + 4.3, 0.6, 1.1);
  // balance lead 5 wires
  ['wireBlack', 'wireRed', 'wireWhite', 'wireWhite', 'wireWhite'].forEach((m, i) => tube(g, [[L / 2, 1.9, -1.2 + i * 0.1], [L / 2 + 1.2, 1.7, -1.6 - i * 0.1], [L / 2 + 3.0, 1.0, -2.0 - i * 0.2]], 0.05, m, 12));
  rbox(g, 1.3, 0.45, 0.55, 0.06, 'white', L / 2 + 3.3, 0.9, -2.6);
  return g;
}

/* ------------------------------------------------------------------ */
/* aircraft helpers                                                     */
/* ------------------------------------------------------------------ */
function airfoilShape(th = 0.12) {
  const n = 12, up = [], lo = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos((i / n) * PI)) / 2;
    const y = 5 * th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
    up.push([x, y]); lo.push([x, -y]);
  }
  const s = new THREE.Shape(); s.moveTo(up[0][0], 0);
  up.forEach(([x, y]) => s.lineTo(x, y)); for (let i = lo.length - 1; i >= 0; i--) s.lineTo(lo[i][0], lo[i][1]);
  return s;
}
// wing: span along X, chord along +Z (LE at z=0). half=true: root at x=0, tip at x=-span (use rotation.z=-PI/2 for fins)
function wing(parent, mat, span, c0, c1, th, x, y, z, half = false, sweep = 0) {
  const geo = new THREE.ExtrudeGeometry(airfoilShape(th), { depth: span, bevelEnabled: false, steps: 1 });
  if (!half) geo.translate(0, 0, -span / 2);
  geo.rotateY(-PI / 2);
  const p = geo.attributes.position, h = span / (half ? 1 : 2);
  for (let i = 0; i < p.count; i++) {
    const t = clamp(Math.abs(p.getX(i)) / h, 0, 1), c = c0 + (c1 - c0) * t;
    p.setXYZ(i, p.getX(i), p.getY(i) * c, p.getZ(i) * c + sweep * t * h);
  }
  geo.computeVertexNormals();
  CUR.geoms[`w${Math.random()}`] = geo;
  return put(parent, shadowed(new THREE.Mesh(geo, M(mat))), x, y, z);
}
function lathe(parent, mat, profile, x, y, z) { // profile: [r, along] along -> Z (nose -Z)
  const geo = new THREE.LatheGeometry(profile.map(([r, a]) => new THREE.Vector2(r, a)), 32);
  geo.rotateX(PI / 2); CUR.geoms[`l${Math.random()}`] = geo;
  return put(parent, shadowed(new THREE.Mesh(geo, M(mat))), x, y, z);
}
function fuselage(parent, mat, L, R, x = 0, y = 0, z = 0) {
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28; let r;
    if (u < 0.16) r = Math.sqrt(Math.max(0, 1 - Math.pow((0.16 - u) / 0.16, 2)));
    else if (u < 0.55) r = 1; else r = 1 - Math.pow((u - 0.55) / 0.45, 1.7) * 0.85;
    pts.push([Math.max(0.001, r * R), -L / 2 + u * L]);
  }
  pts.push([0.001, L / 2]);
  return lathe(parent, mat, pts, x, y, z);
}
function aeroProp(parent, R, spin, x, y, z, o = {}) { // prop whose axis is along +Z (thrust toward -Z... pusher/tractor)
  const h = grp(parent, x, y, z); h.rotation.x = PI / 2;
  const p = makeProp(R, spin, o); h.add(p); return h;
}
function motorPod(parent, x, y, z, r = 1.6, len = 5) { // outrunner along Z
  const c = cyl(parent, r, r, len, 'alu', x, y, z, 24); c.rotation.x = PI / 2;
  const cap = cyl(parent, r * 0.9, r * 0.9, 0.3, 'gold', x, y, z - len / 2, 24); cap.rotation.x = PI / 2; return c;
}
function liftMotor(parent, x, y, z, Rp, spin, s = 0.55) { // small multirotor-style motor + prop, thrust up
  const m = makeMotor(); m.scale.setScalar(s); m.position.set(x, y, z); parent.add(m);
  const p = makeProp(Rp, spin); p.position.set(x, y + (PROP_Y + 0.2) * s, z); parent.add(p); return p;
}
function planeBody(g, o = {}) {
  const L = o.L || 70, R = o.R || 4.5;
  fuselage(g, 'white', L, R);
  sph(g, 3.2, 'glass', 0, R * 0.72, -L * 0.2, 1, 0.8, 2.0);
  box(g, 0.3, 0.3, 0.3, 'black', 0, 0, 0).visible = false;
  wing(g, 'white', o.span || 110, 15, 10, 0.12, 0, 0, -L * 0.18);
  [-1, 1].forEach((s) => box(g, (o.span || 110) * 0.14, 0.32, 3.2, 'red', s * (o.span || 110) * 0.43, 0.05, -L * 0.18 + 12.6));
  wing(g, 'white', 38, 9, 6, 0.1, 0, 0.8, L / 2 - 9);
  const fin = wing(g, 'white', 14, 11, 6, 0.1, 0, R * 0.4, L / 2 - 13, true); fin.rotation.z = -PI / 2;
}
function buildFixedWing() {
  const g = new THREE.Group(); const L = 70;
  planeBody(g, { L });
  motorPod(g, 0, 0.3, L / 2 + 2.5, 1.5, 3.5);
  const p = aeroProp(g, 11, 1, 0, 0.3, L / 2 + 4.9); p.children[0].userData.spin = 1;
  cyl(g, 0.12, 0.12, 5, 'steel', 0, 0, -L / 2 - 2, 8).rotation.x = PI / 2;
  return g;
}
function buildFlyingWing() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(0, -24); s.lineTo(48, 12); s.lineTo(48, 19); s.lineTo(0, 7); s.lineTo(-48, 19); s.lineTo(-48, 12); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.9, bevelSize: 0.9, bevelSegments: 3 });
  geo.rotateX(PI / 2); geo.translate(0, 2.2, 0); CUR.geoms.fw = geo;
  put(g, shadowed(new THREE.Mesh(geo, M('white'))));
  [-1, 1].forEach((sg) => {
    const e = box(g, 24, 0.5, 4.4, 'red', sg * 28, 0.55, 14.8); e.rotation.y = -sg * 0.0;
    const wl = box(g, 0.6, 7, 6, 'white', sg * 48.5, 3.5, 15.5);
  });
  sph(g, 4.2, 'white', 0, 1.2, 2, 1, 0.8, 3); sph(g, 2.5, 'glass', 0, 2.4, -6, 1, 0.7, 1.6);
  motorPod(g, 0, 1.2, 10.3, 1.5, 3.2);
  aeroProp(g, 10, 1, 0, 1.2, 12.6);
  return g;
}
function buildVtol() {
  const g = new THREE.Group(); const L = 70;
  planeBody(g, { L, span: 120 });
  motorPod(g, 0, 0.3, L / 2 + 2.5, 1.5, 3.5); aeroProp(g, 9, 1, 0, 0.3, L / 2 + 4.9);
  [-1, 1].forEach((s) => {
    box(g, 1.4, 1.4, 52, 'carbon', s * 24, 1.2, -L * 0.18 + 6);
    [-1, 1].forEach((f, j) => liftMotor(g, s * 24, 1.9, -L * 0.18 + 6 + f * 26, 6.5, (s * f) > 0 ? 1 : -1));
  });
  return g;
}
function buildTiltrotor() {
  const g = new THREE.Group(); const L = 60;
  fuselage(g, 'white', L, 4.2); sph(g, 3, 'glass', 0, 3, -L * 0.22, 1, 0.8, 1.8);
  wing(g, 'white', 100, 14, 11, 0.12, 0, 0.6, -L * 0.18);
  wing(g, 'white', 30, 8, 6, 0.1, 0, 4, L / 2 - 8);
  [-1, 1].forEach((s) => { const f = wing(g, 'white', 12, 9, 5, 0.1, 0, 4, L / 2 - 10, true); f.rotation.z = -PI / 2; f.position.x = 0; });
  [-1, 1].forEach((s) => {
    const nac = grp(g, s * 38, 1.5, -L * 0.18 - 2); nac.rotation.x = -PI / 4;
    const m = makeMotor(); m.scale.setScalar(0.8); nac.add(m);
    const p = makeProp(7.5, s, {}); p.position.y = (PROP_Y + 0.2) * 0.8; nac.add(p);
    const st = rbox(g, 2.6, 2.2, 8, 0.8, 'darkgrey', s * 38, 0.3, -L * 0.18 + 2);
  });
  return g;
}
function buildTailsitter() {
  const g = new THREE.Group(); const w = grp(g); w.rotation.x = PI / 2;
  wing(w, 'white', 76, 18, 13, 0.12, 0, 0, 0);
  [-1, 1].forEach((s) => box(w, 76 * 0.2, 0.34, 4, 'red', s * 26, 0.05, 15.5));
  limb(g, [0, 4, -0.5], [0, -20, -0.5], 3.2, 'white');
  sph(g, 3.2, 'glass', 0, 4.6, -0.6, 0.9, 1.1, 0.9);
  [-1, 1].forEach((s) => {
    limb(g, [s * 22, 2, -0.3], [s * 22, -4, -0.3], 1.6, 'darkgrey');
    liftMotor(g, s * 22, 3, -0.3, 8, s, 0.6);
    box(g, 0.5, 12, 7, 'white', s * 30, -13, -0.3);
    box(g, 0.5, 5, 6, 'red', s * 30, -21, -0.3);
  });
  box(g, 0.5, 12, 14, 'white', 0, -14, -0.3).scale.set(1, 1, 0.6);
  return g;
}
function buildHeli(coax) {
  const g = new THREE.Group();
  const body = limb(g, [0, 8, -9], [0, 8, 8], 5.5, coax ? 'white' : 'red'); body.scale.set(0.9, 1, 1);
  sph(g, 4.2, 'glass', 0, 9, -9, 1, 0.9, 1);
  box(g, 6, 0.6, 12, 'darkgrey', 0, 2.8, 0);
  [-1, 1].forEach((s) => {
    limb(g, [s * 6.5, 0, -9], [s * 6.5, 0, 9], 0.45, 'carbon');
    limb(g, [s * 4.5, 5, -4], [s * 6.5, 0.5, -4], 0.3, 'carbon'); limb(g, [s * 4.5, 5, 4], [s * 6.5, 0.5, 4], 0.3, 'carbon');
  });
  const rotor = (y, spin, len, mat) => {
    const r = grp(g, 0, y, 0); r.userData.spin = spin; r.name = 'rotor';
    rbox(r, len * 2, 0.25, 2.2, 0.1, mat, 0, 0, 0); cyl(r, 1.1, 1.1, 0.8, 'steel', 0, 0, 0, 16); return r;
  };
  if (coax) {
    cyl(g, 0.6, 0.6, 13, 'steel', 0, 15, 0, 12);
    rotor(12.5, 1, 24, 'carbon'); rotor(19, -1, 24, 'carbon');
    box(g, 10, 0.4, 4, 'darkgrey', 0, 8, 13).rotation.x = 0; limb(g, [0, 8, 6], [0, 8, 13], 0.9, 'white');
    box(g, 0.4, 4, 3.5, 'red', 0, 9.5, 13.5);
  } else {
    cyl(g, 0.7, 0.7, 4, 'steel', 0, 12.5, 0, 12);
    rotor(14.5, 1, 28, 'carbon');
    limb(g, [0, 9, 8], [0, 10, 34], 1.0, 'red');
    box(g, 0.5, 7, 6, 'red', 0, 12.5, 33);
    const h = grp(g, 2.2, 10.5, 34); h.rotation.z = PI / 2;
    const tp = grp(h); tp.userData.spin = 1; tp.name = 'tailRotor';
    rbox(tp, 9, 0.2, 1.4, 0.05, 'carbon', 0, 0, 0); cyl(tp, 0.5, 0.5, 0.6, 'steel', 0, 0, 0, 12);
  }
  return g;
}

/* ------------------------------------------------------------------ */
/* ground / marine robots                                               */
/* ------------------------------------------------------------------ */
function wheel(parent, x, y, z, r, w) {
  const g = grp(parent, x, y, z); g.rotation.z = PI / 2;
  cyl(g, r, r, w, 'rubber', 0, 0, 0, 32);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI; const b = box(g, 0.5, w * 0.98, 0.9, 'rubber', Math.cos(a) * r, 0, Math.sin(a) * r); b.rotation.y = -a; }
  cyl(g, r * 0.62, r * 0.62, w * 1.02, 'alu', 0, 0, 0, 32);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; cyl(g, 0.18, 0.18, w * 1.06, 'steel', Math.cos(a) * r * 0.4, 0, Math.sin(a) * r * 0.4, 8); }
  return g;
}
function mast(parent, x, z, y0, h) {
  cyl(parent, 0.35, 0.35, h, 'darkgrey', x, y0 + h / 2, z, 12);
  disc(parent, 1.4, 0.5, 0.15, 'black', x, y0 + h + 0.25, z, 24);
  const d = new THREE.Mesh(G('mdome', () => new THREE.SphereGeometry(1.3, 24, 10, 0, PI * 2, 0, PI / 2)), M('dome')); d.scale.y = 0.6; put(parent, d, x, y0 + h + 0.5, z);
  box(parent, 2.4, 1.6, 1.8, 'plastic', x, y0 + h * 0.6, z - 1.2);
}
function buildRover(forArm) {
  const g = new THREE.Group();
  rbox(g, 14, 5, 26, 1.2, 'white', 0, 5.2, 0);
  rbox(g, 15, 0.8, 27, 0.3, 'carbon', 0, 2.9, 0);
  rbox(g, 12, 0.5, 22, 0.2, 'carbon', 0, 7.9, 0);
  rbox(g, 14.5, 1.6, 2, 0.5, 'orange', 0, 4.0, -13.2);
  box(g, 6, 0.5, 4, 'green', 0, 8.4, 3);
  [-1, 1].forEach((sx) => [-9, 9].forEach((z) => wheel(g, sx * 9.2, 4.2, z, 4.2, 3.4)));
  [-9, 9].forEach((z) => cyl(g, 0.5, 0.5, 14, 'steel', 0, 4.2, z, 10).rotation.z = PI / 2);
  rbox(g, 2.6, 1.8, 2, 0.4, 'black', 0, 6.5, -13.6); labelFaceEye(g);
  if (!forArm) mast(g, 0, 8, 8.2, 12);
  return g;
}
function labelFaceEye(g) { sph(g, 0.5, 'glass', 0, 6.5, -14.7, 1, 1, 0.5); }
function buildTracked() {
  const g = new THREE.Group();
  rbox(g, 14, 6, 26, 1.0, 'darkgrey', 0, 6.2, 0);
  rbox(g, 12, 1.4, 20, 0.3, 'orange', 0, 9.5, 1);
  [-1, 1].forEach((sx) => {
    const s = new THREE.Shape(), L = 36, H = 9, r = H / 2;
    s.moveTo(-L / 2 + r, -r); s.lineTo(L / 2 - r, -r); s.absarc(L / 2 - r, 0, r, -PI / 2, PI / 2, false); s.lineTo(-L / 2 + r, r); s.absarc(-L / 2 + r, 0, r, PI / 2, PI * 1.5, false);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2 });
    geo.translate(0, 0, -2.5); geo.rotateY(PI / 2); CUR.geoms[`tr${sx}`] = geo;
    put(g, shadowed(new THREE.Mesh(geo, M('rubber'))), sx * 10.5, 4.5, 0);
    for (let i = 0; i < 5; i++) { const w = cyl(g, 3.2, 3.2, 5.6, 'darkgrey', sx * 10.5, 4.5, -12 + i * 6, 20); w.rotation.z = PI / 2; const hb = cyl(g, 1.2, 1.2, 5.9, 'steel', sx * 10.5, 4.5, -12 + i * 6, 12); hb.rotation.z = PI / 2; }
    for (let i = 0; i < 26; i++) { const t = i / 26; }
  });
  mast(g, 0, 7, 10.2, 10);
  rbox(g, 3, 2.2, 2.4, 0.5, 'black', 0, 11, -10); sph(g, 0.7, 'glass', 0, 11, -11.3, 1, 1, 0.5);
  return g;
}
function buildQuadruped() {
  const g = new THREE.Group();
  rbox(g, 12, 8, 28, 2.5, 'white', 0, 25, 0);
  rbox(g, 10, 2, 20, 0.8, 'orange', 0, 29.5, 1);
  rbox(g, 9, 7, 8, 2, 'darkgrey', 0, 26.5, -17); sph(g, 1.2, 'glass', 0, 27.5, -21.2, 1, 1, 0.5);
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
    const hx = sx * 8, hz = sz * 10;
    const hip = [hx, 23, hz], knee = [hx + sx * 1.5, 12, hz + 5], foot = [hx + sx * 1.5, 1.8, hz - 1];
    cyl(g, 2.6, 2.6, 4, 'darkgrey', hx - sx * 0.5, 23, hz, 20).rotation.z = PI / 2;
    limb(g, hip, knee, 1.9, 'lightgrey'); sph(g, 2.2, 'darkgrey', ...knee);
    limb(g, knee, foot, 1.4, 'white'); sph(g, 1.9, 'rubber', ...foot);
  }));
  return g;
}
function buildArm(parent, s = 1, x = 0, y = 0, z = 0) {
  const a = grp(parent, x, y, z); a.scale.setScalar(s);
  disc(a, 8, 2.4, 0.5, 'darkgrey', 0, 1.2, 0);
  disc(a, 5.5, 5, 0.6, 'white', 0, 4.9, 0);
  rbox(a, 11, 9, 9, 2, 'orange', 0, 11, 0);
  const sh = cyl(a, 4, 4, 11.5, 'white', 0, 12, 0, 28); sh.rotation.z = PI / 2;
  const up = grp(a, 0, 12, 0); up.rotation.z = -0.55;
  rbox(up, 6, 26, 6, 2, 'white', 0, 13, 0);
  const el = cyl(up, 3.6, 3.6, 8, 'orange', 0, 27, 0, 28); el.rotation.z = PI / 2;
  const fo = grp(up, 0, 27, 0); fo.rotation.z = 1.5;
  rbox(fo, 5, 20, 5, 1.6, 'white', 0, 10.5, 0);
  const wr = cyl(fo, 2.6, 2.6, 6.4, 'orange', 0, 22, 0, 24); wr.rotation.z = PI / 2;
  cyl(fo, 1.9, 1.9, 2.6, 'steel', 0, 25, 0, 20);
  box(fo, 5, 1, 2.5, 'darkgrey', 0, 26.6, 0);
  [-1, 1].forEach((sx) => box(fo, 0.8, 4.5, 1.8, 'black', sx * 2, 29, 0));
  return a;
}
function buildMobileManip() {
  const g = buildRover(true);
  buildArm(g, 0.55, 0, 8.2, 2);
  mast(g, 0, 8, 8.2, 8);
  return g;
}
function buildBalancer() {
  const g = new THREE.Group();
  [-1, 1].forEach((s) => wheel(g, s * 7.6, 6.5, 0, 6.5, 2.6));
  rbox(g, 11, 24, 7, 1.6, 'white', 0, 20, 0);
  rbox(g, 11.6, 3, 7.6, 1.0, 'darkgrey', 0, 10, 0);
  rbox(g, 8, 3, 0.8, 0.3, 'carbon', 0, 22, 3.6); box(g, 4, 0.5, 0.3, 'green', 0, 22, 4.1);
  rbox(g, 11.4, 2, 7.4, 0.8, 'orange', 0, 31, 0);
  sph(g, 2.3, 'glass', 0, 33.5, 0, 1, 0.7, 1);
  cyl(g, 0.4, 0.4, 14.6, 'steel', 0, 6.5, 0, 10).rotation.z = PI / 2;
  return g;
}
function buildBoat() {
  const g = new THREE.Group();
  [-1, 1].forEach((s) => {
    limb(g, [s * 15, 3.5, -27], [s * 15, 3.5, 27], 4, 'yellow');
    sph(g, 4, 'orange', s * 15, 3.5, -27, 1, 1, 1);
  });
  rbox(g, 34, 2, 36, 0.8, 'darkgrey', 0, 8.8, 0);
  rbox(g, 16, 8, 18, 2, 'white', 0, 14, 2); rbox(g, 16.5, 1.5, 12, 0.6, 'orange', 0, 18, 2);
  box(g, 14, 2.5, 0.4, 'glass', 0, 15, -7.4);
  mast(g, 0, 4, 18.2, 14);
  [-1, 1].forEach((s) => {
    box(g, 2, 3, 3, 'steel', s * 15, 5, 30).visible = true;
    const m = cyl(g, 2.1, 2.1, 6, 'black', s * 15, 2, 32, 20); m.rotation.x = PI / 2;
    aeroProp(g, 4.2, s, s * 15, 2, 35.5, { tint: false });
  });
  return g;
}
function buildUnderwater() {
  const g = new THREE.Group();
  rbox(g, 36, 1.2, 24, 0.5, 'alu', 0, -4, 0); rbox(g, 36, 1.2, 24, 0.5, 'alu', 0, 4, 0);
  rbox(g, 42, 5, 28, 2, 'lightgrey', 0, 9.2, 0);
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { cyl(g, 0.7, 0.7, 8.4, 'steel', sx * 17, 0, sz * 11, 12); }));
  const tube1 = cyl(g, 4.4, 4.4, 28, 'glass', 0, 0, -1, 28); tube1.rotation.x = PI / 2;
  [-14.5, 12.5].forEach((z) => { const c = cyl(g, 4.7, 4.7, 1.2, 'alu', 0, 0, z, 28); c.rotation.x = PI / 2; });
  sph(g, 4, 'glass', 0, 0, -16, 1, 1, 0.9);
  [-1, 1].forEach((s) => rbox(g, 5, 1.6, 1.2, 0.4, 'white', s * 8, 6.5, -14.2));
  const thr = (x, y, z, ry, axis) => {
    const h = grp(g, x, y, z); h.rotation.y = ry;
    const body = cyl(h, 2.4, 2.4, 6, 'plastic', 0, 0, 0, 24); body.rotation.x = PI / 2;
    const n = cyl(h, 2.7, 2.7, 1.4, 'blue', 0, 0, -3.6, 24); n.rotation.x = PI / 2;
    if (axis === 'y') { h.rotation.x = PI / 2; }
    aeroProp(h, 3, 1, 0, 0, 3.8, { tint: false });
  };
  [[-17, -11, 0.78], [17, -11, -0.78], [-17, 11, -0.78], [17, 11, 0.78]].forEach(([x, z, r]) => thr(x, 0, z, r));
  [-9, 9].forEach((x) => { const h = grp(g, x, 6, 0); const b = cyl(h, 2.4, 2.4, 6, 'plastic', 0, 0, 0, 24); const pr = makeProp(3, 1, { tint: false }); pr.position.y = 3.3; h.add(pr); });
  return g;
}
function buildHumanoid() {
  const g = new THREE.Group();
  rbox(g, 20, 12, 12, 4, 'midgrey', 0, 53, 0);
  rbox(g, 28, 32, 15, 6, 'lightgrey', 0, 74, 0);
  rbox(g, 14, 10, 1, 0.5, 'darkgrey', 0, 78, 7.6); box(g, 6, 0.8, 0.2, 'orange', 0, 74, 8.2);
  limb(g, [0, 88, 0], [0, 92, 0], 3, 'darkgrey');
  sph(g, 7.5, 'white', 0, 99, 0);
  rbox(g, 11, 5, 4, 1.8, 'glass', 0, 99.5, 6.2);
  [-1, 1].forEach((s) => {
    sph(g, 4.2, 'darkgrey', s * 16.5, 84, 0);
    limb(g, [s * 17, 84, 0], [s * 19.5, 64, 1], 3.1, 'lightgrey'); sph(g, 3.2, 'darkgrey', s * 19.5, 64, 1);
    limb(g, [s * 19.5, 64, 1], [s * 20.5, 45, 5], 2.7, 'white'); rbox(g, 4.2, 6.5, 3.2, 1.2, 'midgrey', s * 20.6, 42, 5.2);
    sph(g, 4, 'darkgrey', s * 7, 48, 0);
    limb(g, [s * 7, 48, 0], [s * 7.4, 27, 1], 4.0, 'lightgrey'); sph(g, 3.6, 'darkgrey', s * 7.4, 27, 1.5);
    limb(g, [s * 7.4, 27, 1.5], [s * 7.4, 6, 0], 3.3, 'white');
    rbox(g, 7, 4, 13, 1.6, 'midgrey', s * 7.4, 2.2, 2.2);
  });
  return g;
}
function buildCustom() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + PI / 6; i ? s.lineTo(Math.cos(a) * 6, Math.sin(a) * 6) : s.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); } s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3 });
  geo.rotateX(-PI / 2); CUR.geoms.hex = geo;
  put(g, shadowed(new THREE.Mesh(geo, M('white'))), 0, 0.5, 0);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.6, 6), M('darkgrey')); ring.rotation.x = -PI / 2; ring.rotation.z = PI / 6; put(g, ring, 0, 3.25, 0);
  const hex = new THREE.Mesh(new THREE.CircleGeometry(2.1, 6), M('orange')); hex.rotation.x = -PI / 2; hex.rotation.z = PI / 6; put(g, hex, 0, 3.26, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; rbox(g, 1.6, 1.2, 0.8, 0.2, 'darkgrey', Math.cos(a) * 5.6, 1.6, Math.sin(a) * 5.6).rotation.y = -a + PI / 2 + PI / 6 * 0; }
  return g;
}
function buildGeneric() {
  const g = new THREE.Group();
  rbox(g, 6, 4, 6, 0.6, 'grey', 0, 2, 0); box(g, 1.2, 0.1, 1.2, 'darkgrey', 0, 4.02, 0);
  return g;
}

/* ------------------------------------------------------------------ */
/* registry                                                             */
/* ------------------------------------------------------------------ */
const ALIAS = {
  fixed_wing: 'fixedwing', drone: 'quad_x', tri_y: 'tri', f411_blackpill: 'f411', pixhawk6x: 'pixhawk',
  icm42688: 'icm42668', mpu6050_b: 'mpu6050', gps_m8n: 'neom9n', simonk30a_x4: 'simonk30a',
};
function ibusRx() {
  const g = new THREE.Group();
  rbox(g, 4.0, 1.0, 2.2, 0.35, 'black', 0, 0.5, 0);
  labelTop(g, ['FS-iA6B', 'iBUS'], 2.8, 1.2, 0, 1.0, 0, null, '#d0d0d0');
  [0, 1].forEach((i) => tube(g, [[-2.0, 0.6, -0.4 + i * 0.8], [-4, 0.5, -0.9 + i * 1.8], [-7.5, 0.3, -1.2 + i * 2.4], [-10, 0.2, -1.5 + i * 3.0]], 0.07, 'wireBlack', 20));
  pinRow(g, 3, 1.2, 0.9, 0.8, 'x'); box(g, 0.2, 0.15, 0.2, 'red', 1.6, 1.05, -0.6);
  ['wireBrown', 'wireRed', 'wireOrange'].forEach((m, i) => tube(g, [[2.0, 0.5, -0.4 + i * 0.4], [3.4, 0.4, -0.5 + i * 0.5], [5, 0.3, -0.6 + i * 0.6]], 0.06, m, 10));
  return g;
}
function dshotEsc() {
  const g = new THREE.Group(); const t = 0.16, S = 3.6;
  pcb(g, S, S, t, 'pcbBlack', 0.22);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => hole(g, a * 1.525, b * 1.525, t, 0.28, 0.15)));
  cyl(g, 0.55, 0.55, 1.3, 'black', 0.2, t + 0.65, 1.0, 24); cyl(g, 0.56, 0.56, 0.08, 'silver', 0.2, t + 1.0, 1.0, 24);
  for (let i = 0; i < 12; i++) { const a = (i / 6) * PI; if (i < 6) box(g, 0.34, 0.07, 0.4, 'gold', -1.5 + (i % 3) * 0.5, t + 0.03, i < 3 ? -0.2 : -0.9); }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => { [0, 1, 2].forEach((k) => box(g, 0.3, 0.06, 0.38, 'gold', a * 1.3 + (k - 1) * 0.0, t + 0.03, b * (1.55) + (k - 1) * 0.0 + 0)); });
  for (let i = 0; i < 4; i++) { rbox(g, 0.55, 0.2, 0.9, 0.04, 'plastic', -1.35 + i * 0.9, t + 0.1, 0); }
  for (let i = 0; i < 12; i++) smd(g, -1.4 + (i % 6) * 0.5, i < 6 ? -1.3 : 0.3, t, 0.1, 0.06);
  [-0.6, 0.6].forEach((x) => box(g, 0.5, 0.06, 0.6, 'wireRed', x, t + 0.03, -1.55));
  return g;
}
const BUILDERS = {
  multirotor: (o) => buildMultirotor(o), rover: () => buildRover(), fixedwing: buildFixedWing, humanoid: buildHumanoid, custom: buildCustom,
  flying_wing: buildFlyingWing, vtol: buildVtol, tiltrotor: buildTiltrotor, tailsitter: buildTailsitter, heli: () => buildHeli(false), coax_heli: () => buildHeli(true),
  tracked: buildTracked, quadruped: buildQuadruped, arm: () => { const g = new THREE.Group(); buildArm(g, 1); return g; }, mobile_manip: buildMobileManip,
  balancer: buildBalancer, boat: buildBoat, underwater: buildUnderwater,
  f411: () => blackPill('STM32F411CEU6'), f401: () => blackPill('STM32F401CCU6'), l476: nucleo, pixhawk, elara: (o) => fc30(o), elio,
  f405: () => fc30({ label: 'STM32F405' }),
  mpu6050, icm42668, bmp280: () => bmp('BMP280'), bmp388: () => bmp('BMP388'), ist8310: mag, qmc5883p: mag, hmc5883l: mag,
  neom9n: () => gps(), l89h, lidar: tfmini, encoders, ibus_rx: ibusRx, dshot_esc: dshotEsc,
  simonk30a: () => simonk(), a2212, prop1045: (o) => prop1045(o), battery4s,
};
export const MODEL_IDS = [
  'multirotor', ...MULTIROTOR_FRAMES.filter((f) => f !== 'tri'), 'tri', 'tri_y', 'drone',
  'rover', 'fixedwing', 'fixed_wing', 'flying_wing', 'vtol', 'tiltrotor', 'tailsitter', 'heli', 'coax_heli',
  'humanoid', 'custom', 'tracked', 'quadruped', 'arm', 'mobile_manip', 'balancer', 'boat', 'underwater',
  'f411', 'f411_blackpill', 'f401', 'f405', 'l476', 'pixhawk', 'pixhawk6x', 'elara', 'elio',
  'mpu6050', 'mpu6050_b', 'icm42668', 'icm42688', 'bmp280', 'bmp388', 'ist8310', 'qmc5883p', 'hmc5883l',
  'neom9n', 'gps_m8n', 'l89h', 'lidar', 'encoders', 'ibus_rx', 'dshot_esc',
  'simonk30a', 'simonk30a_x4', 'a2212', 'prop1045', 'battery4s',
];
export function buildModel(id, opts = {}) {
  const prev = CUR; CUR = { mats: {}, geoms: {} };
  let g;
  try {
    const rid = ALIAS[id] || id;
    if (MULTIROTOR_FRAMES.includes(rid) && rid !== 'tri' || rid === 'tri') g = buildMultirotor(opts, rid === 'tri_y' ? 'tri' : rid);
    else if (rid === 'quad_x' && ALIAS[id]) g = buildMultirotor(opts, 'quad_x');
    else if (BUILDERS[rid]) g = BUILDERS[rid](opts || {});
    else g = buildGeneric();
  } catch (e) {
    CUR.mats = CUR.mats || {}; try { g = buildGeneric(); } catch (e2) { g = new THREE.Group(); }
  } finally { CUR = prev; }
  g.name = String(id); g.userData.id = String(id);
  return g;
}

/* ------------------------------------------------------------------ */
/* shared studio helpers (viewer + thumbnails)                          */
/* ------------------------------------------------------------------ */
const envCache = new WeakMap();
export function applyStudio(scene, renderer) {
  let env = envCache.get(renderer);
  if (!env) {
    const pm = new THREE.PMREMGenerator(renderer);
    env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); envCache.set(renderer, env);
  }
  scene.environment = env; scene.environmentIntensity = 0.7;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xcfd2d8, 0.55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5; scene.add(key); scene.add(key.target);
  const fill = new THREE.DirectionalLight(0xdfe6ff, 0.6); scene.add(fill);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.2 }));
  ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);
  return {
    fit(box) {
      const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), m = Math.max(s.x, s.y, s.z);
      key.position.set(c.x + m * 0.9, c.y + m * 1.6, c.z + m * 0.7); key.target.position.copy(c);
      const e = m * 0.9; Object.assign(key.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 0.1, far: m * 5 });
      key.shadow.camera.updateProjectionMatrix();
      fill.position.set(c.x - m, c.y + m * 0.4, c.z - m * 0.6);
      ground.scale.set(m * 3, m * 3, 1); ground.position.set(c.x, box.min.y - 0.02, c.z);
    },
  };
}
export function disposeStudio(renderer) { const e = envCache.get(renderer); if (e) { e.dispose(); envCache.delete(renderer); } }
// place camera on direction dir so the box fills the view (iterative projection fit); returns {center, dist}
export function frameCamera(camera, box, dir = [1, 0.75, 1.1], fill = 0.88) {
  const c = box.getCenter(new THREE.Vector3()), d = new THREE.Vector3(...dir).normalize();
  const corners = []; for (let i = 0; i < 8; i++) corners.push(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
  const r = box.getBoundingSphere(new THREE.Sphere()).radius;
  let lo = r * 0.3, hi = r * 8;
  const ok = (dist) => {
    camera.position.copy(c).addScaledVector(d, dist); camera.lookAt(c); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    return corners.every((p) => { const q = p.clone().project(camera); return Math.abs(q.x) <= fill && Math.abs(q.y) <= fill && q.z < 1; });
  };
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; }
  ok(hi); camera.near = hi / 100; camera.far = hi * 20; camera.updateProjectionMatrix();
  return { center: c, dist: hi };
}
export function disposeObject(root) {
  const seenG = new Set(), seenM = new Set();
  root.traverse((o) => {
    if (o.geometry && !seenG.has(o.geometry)) { seenG.add(o.geometry); o.geometry.dispose(); }
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    ms.forEach((m) => { if (seenM.has(m)) return; seenM.add(m); if (m.map) m.map.dispose(); m.dispose(); });
  });
}
