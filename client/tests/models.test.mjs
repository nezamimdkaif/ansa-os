import * as THREE from 'three';
import { buildModel, MODEL_IDS, MULTIROTOR_FRAMES } from '../src/three/models.js';
let fail = 0;
const bad = (m) => { console.error('FAIL', m); fail++; };
const info = (g) => { let meshes = 0, tris = 0; g.traverse((o) => { if (o.isMesh) { meshes++; const gg = o.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } }); return { meshes, tris }; };
const check = (name, g) => {
  if (!(g instanceof THREE.Group)) return bad(`${name}: not a Group`);
  const { meshes, tris } = info(g);
  if (meshes < 1) bad(`${name}: no meshes`);
  if (tris > 30000) bad(`${name}: ${tris} triangles > 30000`);
  const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3());
  if (b.isEmpty() || ![b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite) || s.length() <= 0) bad(`${name}: bad bbox`);
  return { meshes, tris, s };
};
const spins = (g) => { const r = { p: 0, n: 0 }; g.traverse((o) => { if (o.userData.spin === 1) r.p++; else if (o.userData.spin === -1) r.n++; }); return r; };
for (const id of MODEL_IDS) { const r = check(id, buildModel(id)); console.log(id.padEnd(16), r ? `${r.meshes} meshes, ${Math.round(r.tris)} tris` : ''); }
const want = { quad_x: 4, quad_plus: 4, quad_h: 4, hexa_x: 6, hexa_plus: 6, octo_x: 8, y6: 6, x8: 8, tri: 3 };
for (const f of MULTIROTOR_FRAMES) {
  const g = buildModel('multirotor', { frame: f }); check('multirotor/' + f, g);
  const s = spins(g);
  if (s.p + s.n !== want[f]) bad(`${f}: spin count ${s.p + s.n} != ${want[f]}`);
  const exp = f === 'tri' ? [1, 2] : [want[f] / 2, want[f] / 2];
  if (s.p !== exp[0] || s.n !== exp[1]) bad(`${f}: +1/-1 = ${s.p}/${s.n}, expected ${exp}`);
  const sa = spins(buildModel(f === 'tri' ? 'tri_y' : f)); if (sa.p !== s.p || sa.n !== s.n) bad(`standalone ${f} differs`);
}
check('multirotor sizes', buildModel('multirotor', { frame: 'hexa_x', propInch: 15, frameMm: 700 }));
check('unknown', buildModel('nope-xyz'));
check('opts undefined', buildModel('f411', undefined));
if (spins(buildModel('heli')).p < 2) bad('heli needs 2 spinning rotors');
const c1 = buildModel('prop1045', { spin: 'CW' }), c2 = buildModel('prop1045', { spin: 'CCW' });
check('prop CW', c1); check('prop CCW', c2);
console.log(fail ? `\n${fail} FAILURE(S)` : `\nALL OK (${MODEL_IDS.length} ids)`);
process.exit(fail ? 1 : 0);
