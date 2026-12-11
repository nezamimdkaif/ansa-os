// Engine tests: port of web_sample/tests/test_compat.py + extension tests. Run: node client/tests/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkConfig, buildCommand, tuningFromProps, KIND_NAMES } from '../src/data/engine.js';
import { CATALOG } from '../src/data/catalog.js';

const CORE = [{ id: 'mpu6050', addr: '0x68' }, { id: 'bmp388' }, { id: 'ibus_rx' }, { id: 'dshot_esc' }];
const SAFE = ['rc_loss_disarm', 'kill_ch5', 'arm_checks', 'imu_stop_cut'];
const cfg = (kw = {}) => ({ vehicle: 'drone', frame: 'quad_x', board: 'f411_blackpill', sensors: [...CORE],
  purpose: 'manual_angle', modes: ['angle', 'manual_throttle'], safety: [...SAFE], build: 'Release', ...kw });
const sensor = (r, id) => r.sensors.find((s) => s.id === id);
const NOSIMON = CORE.filter((s) => s.id !== 'dshot_esc');
const SIMON = [...NOSIMON, { id: 'simonk30a_x4' }];

test('F411 reference config fully supported', () => {
  const r = checkConfig(cfg());
  assert.equal(r.result, 'supported', JSON.stringify(r.problems));
  for (const s of r.sensors) { assert.equal(s.status, 'supported'); assert.equal(s.checks.length, 6); }
  assert.equal(r.propulsion, undefined);
});
test('second IMU same address is incompatible', () => {
  const r = checkConfig(cfg({ sensors: [...CORE, { id: 'mpu6050_b', addr: '0x68' }] }));
  assert.equal(r.result, 'incompatible');
  assert.equal(sensor(r, 'mpu6050_b').status, 'incompatible');
  assert.ok(r.problems.some((p) => p.text.includes('0x68')));
});
test('second IMU other address is only partial', () => {
  const r = checkConfig(cfg({ sensors: [...CORE, { id: 'mpu6050_b', addr: '0x69' }] }));
  assert.equal(r.result, 'partial');
  assert.equal(sensor(r, 'mpu6050_b').status, 'partial');
});
test('GPS clashes with motor pins, order independent', () => {
  const r = checkConfig(cfg({ sensors: [...CORE, { id: 'gps_m8n' }] }));
  assert.equal(sensor(r, 'gps_m8n').status, 'incompatible');
  const pins = sensor(r, 'gps_m8n').checks.find((c) => c.check.startsWith('3'));
  assert.ok(pins.reason.includes('PA9'));
  const r2 = checkConfig(cfg({ sensors: [{ id: 'gps_m8n' }, ...CORE] }));
  assert.equal(sensor(r2, 'dshot_esc').status, 'supported');
});
test('waypoint not available without GPS', () => {
  const r = checkConfig(cfg({ purpose: 'waypoint' }));
  assert.equal(r.result, 'partial');
  const wp = r.purposes.find((p) => p.id === 'waypoint');
  assert.equal(wp.available, false);
  assert.ok(wp.reason.includes('GPS'));
  assert.ok(r.purposes.find((p) => p.id === 'manual_angle').available);
});
test('missing IMU is incompatible', () => {
  assert.equal(checkConfig(cfg({ sensors: CORE.filter((s) => s.id !== 'mpu6050') })).result, 'incompatible');
});
test('mag driver disabled is partial', () => {
  const r = checkConfig(cfg({ sensors: [...CORE, { id: 'hmc5883l' }] }));
  assert.equal(sensor(r, 'hmc5883l').status, 'partial');
  assert.equal(r.result, 'partial');
});
test('Flight build needs ack', () => {
  assert.equal(checkConfig(cfg({ build: 'Flight' })).result, 'incompatible');
  assert.equal(checkConfig(cfg({ build: 'Flight', motors_live_ack: true })).result, 'supported');
});
test('planned items blocked', () => {
  for (const kw of [{ vehicle: 'rover' }, { frame: 'hexa_x' }, { board: 'pixhawk' }, { vehicle: 'custom' }, { board: 'f401' }, { board: 'pixhawk6x' }, { board: 'elara' }, { board: 'elio' }, { board: 'l476' }]) {
    assert.equal(checkConfig(cfg(kw)).result, 'incompatible', JSON.stringify(kw));
  }
});
test('unavailable mode and safety are partial', () => {
  assert.equal(checkConfig(cfg({ modes: ['angle', 'pos_hold'] })).result, 'partial');
  assert.equal(checkConfig(cfg({ safety: [...SAFE, 'gps_lost_land'] })).result, 'partial');
});
test('bad input never crashes', () => {
  for (const c of [{}, null, { sensors: [{ id: 'nope' }] }, cfg({ sensors: [{ id: 'mpu6050', addr: '0x99' }] }), cfg({ sensors: [...CORE, { id: 'mpu6050' }] })]) {
    assert.ok(['supported', 'partial', 'incompatible'].includes(checkConfig(c).result));
  }
  assert.equal(checkConfig({}).result, 'incompatible');
});
test('pin map', () => {
  const pins = checkConfig(cfg()).pins;
  for (const p of ['PB6', 'PB7', 'PB10', 'PB13', 'PB14', 'PB15', 'PA8', 'PA9', 'PA10', 'PA11', 'PA12', 'PA2', 'PA3']) assert.ok(p in pins, p);
  assert.ok(pins.PB13.includes('CS'));
});
test('build command flags', () => {
  const [conf, build, b] = buildCommand('/src', '/out/Flight', 'Flight');
  assert.ok(conf.includes('-DANSA_FLIGHT_MANUAL=ON'));
  assert.deepEqual(build, ['cmake', '--build', '/out/Flight']);
  assert.ok(b.motors);
  assert.equal(buildCommand('/src', '/out/x', '../evil'), null);
});

// ------------------------------------------------------------------ extensions
test('catalog extensions present, original facts unchanged', () => {
  assert.ok(CATALOG.vehicles.some((v) => v.id === 'custom' && v.status === 'later'));
  for (const id of ['f401', 'l476', 'pixhawk6x', 'elara', 'elio']) assert.equal(CATALOG.boards.find((b) => b.id === id).status, 'planned');
  assert.equal(CATALOG.boards.find((b) => b.id === 'elara').name, 'ELARA F7');
  assert.equal(CATALOG.boards.find((b) => b.id === 'f411_blackpill').clock, '84 MHz (internal HSI + PLL)');
  for (const id of ['bmp280', 'ist8310', 'qmc5883p', 'neom9n', 'l89h', 'lidar', 'simonk30a_x4']) {
    const s = CATALOG.sensors.find((x) => x.id === id);
    assert.equal(s.driver, 'no'); assert.equal(s.in_target, false); assert.equal(s.default, false);
  }
  assert.deepEqual(CATALOG.sensors.find((s) => s.id === 'dshot_esc').protocols, ['DSHOT']);
  assert.equal(KIND_NAMES.range, 'rangefinder');
  assert.equal(CATALOG.motors.length, 1); assert.equal(CATALOG.props.length, 1); assert.equal(CATALOG.batteries.length, 2);
});
test('SimonK ESC gives a warning (partial), not a block', () => {
  const r = checkConfig(cfg({ sensors: SIMON }));
  assert.equal(r.result, 'partial', JSON.stringify(r.problems));
  assert.ok(r.problems.some((p) => p.severity === 'partial' && p.step === 5 && p.text.includes('SimonK 30A needs a PWM motor-output driver, which ANSA 0.3 does not have yet (it outputs DShot only)')));
  assert.ok(!r.problems.some((p) => p.severity === 'block'));
  assert.ok(!r.problems.some((p) => p.text.includes('cannot fly')));
});
test('no motor part at all still blocks', () => {
  const r = checkConfig(cfg({ sensors: NOSIMON }));
  assert.equal(r.result, 'incompatible');
  assert.ok(r.problems.some((p) => p.text.includes('Motor outputs (ESC) are missing')));
});
test('two ESC sets are incompatible', () => {
  const r = checkConfig(cfg({ sensors: [...CORE, { id: 'simonk30a_x4' }] }));
  assert.equal(r.result, 'incompatible');
  for (const id of ['dshot_esc', 'simonk30a_x4']) {
    const c = sensor(r, id).checks.find((x) => x.check === '4. No conflicts');
    assert.equal(c.status, 'fail'); assert.ok(c.reason.includes('TIM1 PA8–PA11 can drive only one ESC set'));
  }
});
test('new F411 parts are wired-but-ignored (partial) or pin clash', () => {
  assert.equal(checkConfig(cfg({ sensors: [...CORE, { id: 'bmp280', addr: '0x77' }] })).result, 'partial');
  assert.equal(checkConfig(cfg({ sensors: [...CORE, { id: 'ist8310' }] })).result, 'partial');
  assert.equal(checkConfig(cfg({ sensors: [...CORE, { id: 'qmc5883p' }] })).result, 'partial');
  assert.equal(checkConfig(cfg({ sensors: [...CORE, { id: 'bmp280', addr: '0x99' }] })).result, 'incompatible');
  for (const id of ['neom9n', 'l89h', 'lidar']) assert.equal(sensor(checkConfig(cfg({ sensors: [...CORE, { id }] })), id).status, 'incompatible');
});
test('tuningFromProps reference numbers', () => {
  const t = (d, c) => { const x = tuningFromProps(d, c); return [x.gyro, x.filt, x.expo, x.accelRP, x.accelY, x.acroYawP]; };
  assert.deepEqual(t(10), [42, 21, 0.65, 116700, 27000, 3.0]);
  assert.deepEqual(t(4), [91, 45.5, 0.52, 180800, 32400, 3.6]);
  assert.deepEqual(t(13), [34, 17, 0.69, 92000, 24300, 2.7]);
  const x = tuningFromProps(10, 3);
  assert.equal(x.battMax, 12.6); assert.equal(x.battMin, 9.9);
  assert.ok(x.items.filter((i) => i.unverified).map((i) => i.id).join() === 'battMax,battMin');
  assert.ok(!x.items.some((i) => i.id === 'gyro' && i.unverified));
});
const PROP = (battery, extra = {}) => cfg({ sensors: SIMON, propulsion: { motor: 'a2212_1000', prop: 'p1045', battery, ...extra } });
test('propulsion: 3S A2212 on SimonK has no propulsion warnings, tuning attached', () => {
  const r = checkConfig(PROP('lipo3s'));
  assert.ok(r.propulsion.checks.length >= 3 && r.propulsion.checks.every((c) => c.status === 'pass'), JSON.stringify(r.propulsion));
  assert.equal(r.propulsion.tuning.gyro, 42);
  assert.ok(!r.problems.some((p) => p.text.startsWith('Propulsion:')));
});
test('propulsion: 4S exceeds motor rating', () => {
  const r = checkConfig(PROP('lipo4s'));
  const p = r.problems.find((x) => x.text.startsWith('Propulsion: A2212'));
  assert.equal(p.severity, 'partial'); assert.equal(p.step, 4);
  assert.equal(p.text, 'Propulsion: A2212 1000KV is rated 2–3S; on 4S with 10-inch props it will draw more than its 12 A rating and overheat — use 3S or smaller props.');
  assert.equal(r.propulsion.tuning.battMax, 16.8);
});
test('propulsion: motor current above ESC rating and battery outside ESC range', () => {
  const cat = JSON.parse(JSON.stringify(CATALOG));
  cat.motors.push({ id: 'big', name: 'Big', kv: 500, cells: [2, 6], maxA: 40, weightG: 100, recProp: 'x', note: '' });
  cat.batteries.push({ id: 'lipo6s', name: '6S LiPo', cells: 6, vNom: 22.2, vFull: 25.2 });
  const r = checkConfig({ ...cfg({ sensors: SIMON }), propulsion: { motor: 'big', prop: 'p1045', battery: 'lipo6s' } }, cat);
  const texts = r.problems.filter((p) => p.text.startsWith('Propulsion:')).map((p) => p.text);
  assert.equal(texts.length, 2, texts.join('|'));
  assert.ok(r.propulsion.checks.some((c) => c.check === 'Battery fits ESC' && c.status === 'warn'));
  assert.ok(r.propulsion.checks.some((c) => c.check === 'Motor current within ESC' && c.status === 'warn'));
});

test('propulsion: SimonK 30A is rated 2-3S (Robu listing), so 4S also warns on the ESC', () => {
  const r = checkConfig(PROP('lipo4s'));
  const esc = r.propulsion.checks.find((c) => c.check === 'Battery fits ESC');
  assert.equal(esc.status, 'warn');
  assert.ok(r.problems.some((p) => p.text.includes('outside the 4x SimonK 30A ESC (PWM) range of 2–3S')));
  const ok3 = checkConfig(PROP('lipo3s')).propulsion.checks.find((c) => c.check === 'Battery fits ESC');
  assert.equal(ok3.status, 'pass');
});
