// API smoke test against a running server. Usage: node tools/api_smoke.mjs <port>. Never runs a real build.
import assert from 'node:assert/strict';
import http from 'node:http';
const port = Number(process.argv[2]);
const call = (path, body) => new Promise((resolve, reject) => {
  const data = body === undefined ? null : (typeof body === 'string' ? body : JSON.stringify(body));
  const req = http.request({ host: '127.0.0.1', port, path, method: data === null ? 'GET' : 'POST', headers: data === null ? {} : { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, (res) => {
    let t = ''; res.on('data', (c) => (t += c));
    res.on('end', () => { let j = null; try { j = JSON.parse(t); } catch { /* html */ } resolve({ status: res.statusCode, json: j, text: t }); });
  });
  req.on('error', reject); if (data !== null) req.write(data); req.end();
});
const CORE = ['mpu6050', 'bmp388', 'ibus_rx', 'dshot_esc'];
const cfg = (ids = CORE, kw = {}) => ({ vehicle: 'drone', frame: 'quad_x', board: 'f411_blackpill', purpose: 'manual_angle',
  sensors: ids.map((id) => ({ id })), modes: ['angle'], build: 'Release', ...kw });

assert.equal((await call('/api/health')).json.status, 'ok');
const idx = await call('/'); assert.equal(idx.status, 200); assert.ok(idx.text.includes('<div id="root"'), 'SPA index');
assert.equal((await call('/some/spa/route')).status, 200);
const cat = (await call('/api/catalog')).json;
assert.ok(cat.sensors.length >= 14 && cat.boards.length >= 8 && cat.frames.length >= 15 && cat.vehicles.length >= 11 && cat.motors.length >= 1, 'catalog sizes');
assert.ok(cat.vehicles.find((v) => v.id === 'drone').photo, 'photo attached');
const st = (await call('/api/status')).json; assert.ok('f411_found' in st && st.tools.cmake !== undefined);
assert.equal((await call('/api/check', cfg())).json.result, 'supported');
const simon = (await call('/api/check', cfg(['mpu6050', 'bmp388', 'ibus_rx', 'simonk30a_x4']))).json;
assert.equal(simon.result, 'partial'); assert.ok(simon.problems.some((p) => p.text.includes('needs a PWM motor-output driver')));
assert.equal((await call('/api/check', cfg([...CORE, 'simonk30a_x4']))).json.result, 'incompatible');
const prop = (await call('/api/check', { ...cfg(['mpu6050', 'bmp388', 'ibus_rx', 'simonk30a_x4']), propulsion: { motor: 'a2212_1000', prop: 'p1045', battery: 'lipo4s' } })).json;
assert.equal(prop.propulsion.tuning.gyro, 42); assert.ok(prop.problems.some((p) => p.text.startsWith('Propulsion:')));
const g = (await call('/api/generate', { ...cfg(), propulsion: { motor: 'a2212_1000', prop: 'p1045', battery: 'lipo3s' } })).json;
assert.equal(g.sha256.length, 64); assert.ok(g.commands[0].startsWith('cmake')); assert.ok(g.config.tuning && g.config.propulsion); assert.ok(g.output.includes('build_out'));
assert.equal((await call('/api/build', { build: 'Flight' })).status, 400);       // motors-live needs ack
assert.equal((await call('/api/build', { build: '../../x' })).status, 400);
assert.equal((await call('/api/build', {})).status, 400);
assert.equal((await call('/api/check', 'not json{')).status, 400);
assert.equal((await call('/api/check', JSON.stringify({ pad: 'x'.repeat(200000) }))).status, 400); // body limit
assert.equal((await call('/api/job/doesnotexist')).status, 404);
assert.ok([400, 404].includes((await call('/..%2f..%2fserver/index.js')).status) || !(await call('/..%2f..%2fserver/index.js')).text.includes('import express'));
assert.ok(!(await call('/../server/index.js')).text.includes('import express'), 'no source leak');
const legacy = (await call('/api/compatibility', { vehicle: 'multirotor', board: 'f411', sensors: ['mpu6050', 'bmp388'], app: 'FPV Racing' })).json;
assert.equal(legacy.status, 'FULLY SUPPORTED'); assert.equal(legacy.checks.length, 6); assert.equal(legacy.boardPack, 'F411_BLACKPILL');
// F411 test suite: whitelisted ids only, and one real quick SITL run must pass
const tl = (await call('/api/tests')).json;
assert.ok(Array.isArray(tl) && tl.length === 13 && tl.every((t) => t.found), 'F411 test list');
assert.equal((await call('/api/test', { id: 'rm -rf /' })).status, 400);
assert.equal((await call('/api/test', {})).status, 400);
let tj = (await call('/api/test', { id: 'sitl_f411' })).json;
for (let i = 0; i < 120 && ['queued', 'running'].includes(tj.state); i++) { await new Promise((r) => setTimeout(r, 500)); tj = (await call('/api/job/' + tj.id)).json; }
assert.equal(tj.state, 'passed', 'F411 SITL run: ' + String(tj.log).slice(-300)); assert.ok(tj.log.includes('SITL F411 PASSED'));
// read-only info pages
const docs = (await call('/api/docs')).json; assert.ok(docs.length >= 3 && docs.some((d) => d.found));
const d0 = (await call('/api/docs/flight_test')).json; assert.ok(d0.text && d0.text.length > 200);
assert.equal((await call('/api/docs/..%2F..%2Fetc%2Fpasswd')).status, 404);
const mods = (await call('/api/modules')).json; assert.ok(mods.filter((m) => m.found).length >= 8 && mods.every((m) => m.files.every((f) => !f.startsWith('..'))));
const rs = (await call('/api/research')).json; assert.ok(Array.isArray(rs));
assert.ok([400, 404].includes((await call('/api/research/..%2F..%2Fserver%2Findex.js')).status));
assert.equal((await call('/api/research/notapdf.txt')).status, 400);
console.log('api smoke ok');
