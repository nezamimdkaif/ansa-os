// Maps catalog items (kind + id) to 3D model ids from three/models.js.
const MULTI = ['quad_x', 'quad_plus', 'quad_h', 'tri_y', 'hexa_x', 'hexa_plus', 'y6', 'octo_x', 'x8'];

const ALIAS = {
  vehicle: { drone: 'drone' },
  board: { f411_blackpill: 'f411', pixhawk6x: 'pixhawk' },
  sensor: { mpu6050_b: 'mpu6050', gps_m8n: 'neom9n', simonk30a_x4: 'simonk30a', icm42688: 'icm42668' },
  motor: { a2212_1000: 'a2212' },
  prop: { p1045: 'prop1045' },
  battery: { lipo3s: 'battery4s', lipo4s: 'battery4s' },
};

export function modelFor(kind, id) {
  if (!id) return 'custom';
  if (kind === 'frame' && MULTI.includes(id)) return 'multirotor';
  return ALIAS[kind]?.[id] || id;
}

// Extra options for a model: multirotor frames get the frame id and the chosen prop size.
export function viewerOpts(kind, id, droneOpts = {}) {
  if (kind === 'frame' && MULTI.includes(id)) {
    return { ...droneOpts, frame: id === 'tri_y' ? 'tri' : id };
  }
  if (kind === 'vehicle' && id === 'drone') return { ...droneOpts, frame: droneOpts.frame && MULTI.includes(droneOpts.frame) ? (droneOpts.frame === 'tri_y' ? 'tri' : droneOpts.frame) : 'quad_x' };
  return {};
}
