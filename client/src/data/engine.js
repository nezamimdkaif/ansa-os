// ANSA Studio compatibility engine (JavaScript port of web_sample/compat.py + extensions).
// Pure functions: no Node or browser APIs, so the browser and the Express server share it.
import { CATALOG } from './catalog.js';

export const KIND_NAMES = {
  imu: 'IMU', rc: 'RC receiver', motor: 'motor outputs (ESC)', baro: 'barometer',
  gps: 'GPS', mag: 'magnetometer', battery: 'battery monitor', range: 'rangefinder',
};

const byId = (items, id) => (items || []).find((it) => it.id === id) || null;
const check = (name, ok, reason, level = 'fail') => ({ check: name, status: ok ? 'pass' : level, reason });
// Python truthiness (so JSON input behaves exactly like the Python engine)
const truthy = (v) => !(v === undefined || v === null || v === false || v === 0 || v === '' ||
  (Array.isArray(v) && v.length === 0) || (typeof v === 'object' && v !== null && !Array.isArray(v) && Object.keys(v).length === 0));
const pyStr = (v) => (v === undefined || v === null ? 'None' : String(v));
const pyList = (a) => '[' + a.map((x) => `'${x}'`).join(', ') + ']';
const round = (x, dec) => { const m = 10 ** dec; return Math.round(x * m) / m; };

/** ArduPilot / Mission Planner "Initial Tune" formulas. Reference only, not verified for ANSA. */
export function tuningFromProps(propInch, cells) {
  const d = Number(propInch);
  const gyro = Math.max(20, Math.round(289.22 * d ** -0.838));
  const filt = Math.max(10, gyro / 2);
  const expo = round(0.1405 * Math.log(d) + 0.3254, 2);
  const accelRP = Math.max(10000, round(-2.613267 * d ** 3 + 343.39216 * d ** 2 - 15083.7121 * d + 235771.4645, -2));
  const accelY = Math.max(8000, round(-900 * d + 36000, -2));
  const acroYawP = round((0.5 * accelY) / 4500, 1);
  const t = { gyro, filt, expo, accelRP, accelY, acroYawP };
  const items = [
    { id: 'gyro', param: 'INS_GYRO_FILTER', label: 'Gyro filter', value: gyro, unit: 'Hz' },
    { id: 'filt', param: 'ATC_RAT_*_FLTT', label: 'Rate controller filter', value: filt, unit: 'Hz' },
    { id: 'expo', param: 'MOT_THST_EXPO', label: 'Thrust expo', value: expo, unit: '' },
    { id: 'accelRP', param: 'ATC_ACCEL_R_MAX / ATC_ACCEL_P_MAX', label: 'Roll/pitch max accel', value: accelRP, unit: 'cdeg/s²' },
    { id: 'accelY', param: 'ATC_ACCEL_Y_MAX', label: 'Yaw max accel', value: accelY, unit: 'cdeg/s²' },
    { id: 'acroYawP', param: 'ACRO_YAW_P', label: 'Acro yaw P', value: acroYawP, unit: '' },
  ];
  if (cells) {
    t.battMax = round(4.2 * cells, 2);
    t.battMin = round(3.3 * cells, 2);
    items.push({ id: 'battMax', param: 'MOT_BAT_VOLT_MAX', label: 'Battery max volt', value: t.battMax, unit: 'V', unverified: true });
    items.push({ id: 'battMin', param: 'MOT_BAT_VOLT_MIN', label: 'Battery min volt', value: t.battMin, unit: 'V', unverified: true });
  }
  return { ...t, items, reference_only: true, source: 'ArduPilot Initial Tune formulas (reference only)' };
}

function checkPropulsion(p, catalog, motorPart, add) {
  const motor = byId(catalog.motors, p.motor);
  const prop = byId(catalog.props, p.prop);
  const battery = byId(catalog.batteries, p.battery);
  const checks = [];
  const warn = (name, ok, reason) => {
    checks.push(check(name, ok, reason, 'warn'));
    if (!ok) add('partial', 4, 'Propulsion: ' + reason);
  };
  if (truthy(p.motor) && !motor) warn('Motor known', false, `unknown motor '${pyStr(p.motor)}'.`);
  if (truthy(p.prop) && !prop) warn('Propeller known', false, `unknown propeller '${pyStr(p.prop)}'.`);
  if (truthy(p.battery) && !battery) warn('Battery known', false, `unknown battery '${pyStr(p.battery)}'.`);
  if (battery && motorPart && motorPart.cells) {
    const [lo, hi] = motorPart.cells;
    const ok = battery.cells >= lo && battery.cells <= hi;
    warn('Battery fits ESC', ok, ok ? `${battery.name} is inside the ESC range ${lo}–${hi}S`
      : `${battery.name} (${battery.cells}S) is outside the ${motorPart.name} range of ${lo}–${hi}S.`);
  }
  if (battery && motor) {
    const [lo, hi] = motor.cells;
    const ok = battery.cells <= hi;
    const withProp = prop ? ` with ${prop.inch}-inch props` : '';
    warn('Battery within motor rating', ok, ok ? `${battery.name} is inside the ${motor.name} range ${lo}–${hi}S`
      : `${motor.name} is rated ${lo}–${hi}S; on ${battery.cells}S${withProp} it will draw more than its ${motor.maxA} A rating and overheat — use ${hi}S or smaller props.`);
  }
  if (motor && motorPart && motorPart.contA) {
    const ok = motor.maxA <= motorPart.contA;
    warn('Motor current within ESC', ok, ok ? `${motor.name} max ${motor.maxA} A is inside the ESC's ${motorPart.contA} A`
      : `${motor.name} can draw ${motor.maxA} A, above the ${motorPart.contA} A continuous rating of ${motorPart.name}.`);
  }
  const out = { checks };
  if (prop) out.tuning = tuningFromProps(prop.inch, battery ? battery.cells : undefined);
  return out;
}

export function checkConfig(cfg, catalog = CATALOG) {
  cfg = cfg || {};
  const problems = [];
  const add = (severity, step, text) => problems.push({ severity, step, text });

  // ---- steps 1-3
  const vehicle = byId(catalog.vehicles, cfg.vehicle);
  const frame = byId(catalog.frames, cfg.frame);
  const board = byId(catalog.boards, cfg.board);
  if (!vehicle) add('block', 1, 'Choose a vehicle.');
  else if (vehicle.status !== 'available') add('block', 1, `${vehicle.name} is not available in this version (drones first).`);
  if (!frame) add('block', 2, 'Choose a frame.');
  else if (frame.status !== 'available') add('block', 2, `${frame.name}: no vehicle-layer data (mixer) in ANSA 0.3 yet.`);
  if (!board) add('block', 3, 'Choose a controller board.');
  else if (board.status !== 'available') add('block', 3, `${board.name}: board profile not written yet, so there is no firmware target.`);

  const sensorReports = [];
  const pinOwner = {};
  const haveKinds = new Set();
  let motorWarning = null; // extension: a motor part that is wired but needs a driver -> warning, not block
  if (board && board.status === 'available') {
    for (const [pin, use] of Object.entries(board.fixed_pins)) pinOwner[pin] = use;

    const chosen = truthy(cfg.sensors) ? cfg.sensors : [];
    let known = [];
    for (const s of chosen) {
      const part = byId(catalog.sensors, s.id);
      if (!part) { add('block', 4, `Unknown part '${pyStr(s.id)}'.`); continue; }
      let addr = truthy(s.addr) ? s.addr : (part.default_addr ?? null);
      if (part.addr_options && !part.addr_options.includes(addr)) {
        add('block', 4, `${part.name}: address ${pyStr(addr)} is not possible (options ${pyList(part.addr_options)}).`);
        addr = part.default_addr ?? null;
      }
      if (known.some((k) => k[0].id === part.id)) { add('block', 4, `${part.name} was added twice.`); continue; }
      known.push([part, addr]);
    }
    // Claim pins in database order, so the result never depends on click order.
    const order = catalog.sensors.map((p) => p.id);
    known = known.map((k, i) => [k, i]).sort((a, b) => order.indexOf(a[0][0].id) - order.indexOf(b[0][0].id) || a[1] - b[1]).map((x) => x[0]);

    const i2cUse = {};
    const csUse = {};
    for (const [part, addr] of known) {
      if (truthy(addr)) (i2cUse[`${part.bus}|${addr}`] ||= []).push(part.name);
      if (part.cs) (csUse[part.cs] ||= []).push(part.name);
    }
    const motorParts = known.filter((k) => k[0].kind === 'motor').length;

    for (const [part, addr] of known) {
      const checks = [];
      const bus = board.buses[part.bus] || null;
      checks.push(check('1. Supported by board', bus !== null,
        bus ? `${part.bus} exists on ${board.name}` : `${board.name} has no ${part.bus}`));
      const fixed = bus ? bus.fixed_use : null;
      checks.push(check('2. Bus available', bus !== null && !fixed,
        bus && !fixed ? `${part.bus}: ${bus.note}` : fixed ? `${part.bus} is reserved for the ${fixed}` : 'no bus'));
      const clashes = [];
      for (const p of part.pins) {
        const owner = pinOwner[p];
        if (owner && !owner.startsWith(part.bus + ' ')) clashes.push(`${p} already used by ${owner}`);
      }
      checks.push(check('3. Pins free', clashes.length === 0,
        clashes.length ? clashes.join('; ') : 'pins ' + part.pins.join(', ') + ' free'));
      const conf = [];
      const users = truthy(addr) ? (i2cUse[`${part.bus}|${addr}`] || []) : [];
      if (truthy(addr) && users.length > 1) {
        conf.push(`I2C address ${addr} on ${part.bus} is also used by ` + users.filter((n) => n !== part.name).join(', '));
      }
      if (part.cs && csUse[part.cs].length > 1) conf.push(`chip-select ${part.cs} shared`);
      if (part.kind === 'motor' && motorParts > 1) conf.push('TIM1 PA8–PA11 can drive only one ESC set');
      checks.push(check('4. No conflicts', conf.length === 0,
        conf.length ? conf.join('; ') : (truthy(addr) ? `address ${addr} unique on ${part.bus}` : part.cs ? `CS ${part.cs}` : 'no shared address')));
      const drv = part.driver;
      checks.push(check('5. Driver exists', drv === 'yes',
        { yes: 'driver in ANSA 0.3', disabled: 'driver exists but is disabled (Sensors_disabled/)', no: 'no driver yet' }[drv], 'warn'));
      checks.push(check('6. Firmware target supports it', part.in_target,
        part.in_target ? 'built into ANSA_F411' : 'the ANSA_F411 0.3 build does not use this part', 'warn'));

      const hardFail = checks.some((c) => c.status === 'fail');
      const soft = checks.some((c) => c.status === 'warn');
      const status = hardFail ? 'incompatible' : (soft ? 'partial' : 'supported');
      if (status === 'incompatible') {
        add('block', 4, `${part.name}: ` + checks.filter((c) => c.status === 'fail').map((c) => c.reason).join('; '));
      } else if (status === 'partial') {
        add('partial', 4, `${part.name} can be wired, but firmware will ignore it (` +
          checks.filter((c) => c.status === 'warn').map((c) => c.reason).join('; ') + ').');
        if (part.kind === 'motor' && part.motor_warning) motorWarning = part.motor_warning;
      } else {
        haveKinds.add(part.kind);
      }
      for (const p of part.pins) {
        if (!(p in pinOwner)) pinOwner[p] = part.cs !== p ? `${part.bus} (${part.name})` : `${part.name} CS`;
      }
      sensorReports.push({ id: part.id, name: part.name, addr, bus: part.bus, status, checks });
    }

    for (const [k, label] of [['imu', 'IMU'], ['rc', 'RC receiver']]) {
      if (!haveKinds.has(k)) add('block', 4, `A working ${label} is mandatory for any flying vehicle.`);
    }
  }

  // ---- extension: propulsion (step 4)
  let propulsion = null;
  if (truthy(cfg.propulsion) && catalog.motors) {
    const motorPart = (truthy(cfg.sensors) ? cfg.sensors : []).map((s) => byId(catalog.sensors, s.id))
      .find((p) => p && p.kind === 'motor' && p.cells) || null;
    propulsion = checkPropulsion(cfg.propulsion, catalog, motorPart, add);
  }

  // ---- step 5 purpose
  const purpose = byId(catalog.purposes, cfg.purpose);
  const purposeReport = [];
  for (const p of catalog.purposes) {
    const missing = p.requires.filter((k) => !haveKinds.has(k)).map((k) => KIND_NAMES[k]);
    const avail = missing.length === 0 && p.in_target;
    const why = avail ? 'available' : (missing.length ? 'needs ' + missing.join(', ') : (p.missing_note ?? 'not in the 0.3 firmware'));
    purposeReport.push({ id: p.id, available: avail, reason: why });
  }
  if (!purpose) {
    add('block', 5, 'Choose a purpose.');
  } else {
    const pr = byId(purposeReport, purpose.id);
    if (!pr.available) {
      add('partial', 5, `Purpose '${purpose.name}' is not available: ${pr.reason}.`);
      if (!haveKinds.has('motor')) {
        if (motorWarning) add('partial', 5, motorWarning);
        else add('block', 5, 'Motor outputs (ESC) are missing: the drone cannot fly.');
      }
    }
  }

  // ---- step 6 modes
  const modeReport = [];
  for (const m of catalog.modes) {
    const missing = m.requires.filter((k) => !haveKinds.has(k)).map((k) => KIND_NAMES[k]);
    const avail = missing.length === 0 && m.in_target;
    modeReport.push({ id: m.id, available: avail, reason: avail ? 'available' : (missing.length ? 'needs ' + missing.join(', ') : 'not in the 0.3 firmware') });
  }
  for (const mid of truthy(cfg.modes) ? cfg.modes : []) {
    const mr = byId(modeReport, mid);
    if (mr && !mr.available) add('partial', 6, `Mode '${byId(catalog.modes, mid).name}' cannot be offered: ${mr.reason}.`);
  }

  // ---- step 7 safety
  const safetyReport = [];
  for (const s of catalog.safety) {
    const missing = s.requires.filter((k) => !haveKinds.has(k)).map((k) => KIND_NAMES[k]);
    const avail = missing.length === 0 && s.in_target;
    safetyReport.push({ id: s.id, available: avail, reason: avail ? 'built in' : (missing.length ? 'needs ' + missing.join(', ') : 'not in 0.3') });
  }
  for (const sid of truthy(cfg.safety) ? cfg.safety : []) {
    const sr = byId(safetyReport, sid);
    if (sr && !sr.available) add('partial', 7, `Safety rule '${byId(catalog.safety, sid).name}' needs a part you don't have: ${sr.reason}.`);
  }

  // ---- step 8 build
  const build = byId(catalog.builds, truthy(cfg.build) ? cfg.build : 'Release');
  if (build && build.motors && !truthy(cfg.motors_live_ack)) {
    add('block', 8, 'The Flight build makes MOTORS LIVE: tick the confirmation first.');
  }

  const sev = new Set(problems.map((p) => p.severity));
  const result = sev.has('block') ? 'incompatible' : (sev.has('partial') ? 'partial' : 'supported');
  const report = { result, problems, sensors: sensorReports, purposes: purposeReport, modes: modeReport, safety: safetyReport, pins: pinOwner, build };
  if (propulsion) report.propulsion = propulsion;
  return report;
}

export function buildCommand(f411Dir, outDir, buildId, catalog = CATALOG) {
  const b = byId(catalog.builds, buildId);
  if (!b) return null;
  const configure = ['cmake', '-S', f411Dir, '-B', outDir, '-G', 'Ninja',
    `-DCMAKE_TOOLCHAIN_FILE=${f411Dir}/arm-none-eabi-gcc.cmake`, ...b.flags];
  return [configure, ['cmake', '--build', outDir], b];
}
