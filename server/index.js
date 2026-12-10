import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const VEHICLES = [
  { id: 'multirotor', name: 'Multirotor Drone', sub: 'Quadcopter / X-Config · 4 Motors', apps: ['Autonomous Navigation', 'FPV Racing', 'Surveying & Mapping', 'Delivery'] },
  { id: 'rover', name: 'Ground Rover / UGV', sub: 'Differential Drive / Ackermann', apps: ['Autonomous Exploration', 'Indoor/Outdoor Mapping', 'Delivery', 'Obstacle Avoidance'] },
  { id: 'fixedwing', name: 'Fixed-Wing Aircraft', sub: 'Roll / Pitch / Yaw · Airspeed', apps: ['Long-Range Navigation', 'Aerial Surveying', 'Waypoint Missions'] },
  { id: 'humanoid', name: 'Humanoid / Legged', sub: 'Joint Control · Balance · Gait', apps: ['Locomotion & Balance', 'Manipulation', 'Research Platform'] },
  { id: 'custom', name: 'Custom System', sub: 'Experimental / User-Defined', apps: ['Research & Custom', 'Custom Control Loop'] },
];

const BOARDS = [
  { id: 'f411', name: 'STM32F411 BlackPill', mcu: 'Cortex-M4 · 100 MHz', pack: 'F411_BLACKPILL', buses: ['SPI', 'I2C', 'UART'], integrated: [], vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'f401', name: 'STM32F401 BlackPill', mcu: 'Cortex-M4 · 84 MHz', pack: 'F401_BLACKPILL', buses: ['SPI', 'I2C', 'UART'], integrated: [], vehicles: ['multirotor', 'rover', 'custom'] },
  { id: 'l476', name: 'STM32L476 Nucleo', mcu: 'Cortex-M4 · 80 MHz', pack: 'L476_NUCLEO', buses: ['SPI', 'I2C', 'UART', 'CAN'], integrated: [], vehicles: ['multirotor', 'rover', 'fixedwing', 'humanoid', 'custom'] },
  { id: 'elara', name: 'ELARA F7', mcu: 'STM32F7 · 216 MHz', pack: 'ELARA_SB_F7', buses: ['SPI', 'I2C', 'UART', 'CAN'], integrated: ['icm42668', 'bmp388'], vehicles: ['multirotor', 'fixedwing', 'custom'] },
  { id: 'pixhawk', name: 'Pixhawk 6X', mcu: 'STM32H7 · 480 MHz', pack: 'PX4_FMU_V6X', buses: ['SPI', 'I2C', 'UART', 'CAN'], integrated: ['icm42668', 'bmp388', 'ist8310'], vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'elio', name: 'SB ELIO v0.2', mcu: 'ESP32-S3 + RP2350B', pack: 'SB_ELIO_V02', buses: ['SPI', 'I2C', 'UART'], integrated: ['mpu6050'], vehicles: ['rover', 'humanoid', 'custom'] },
];

const SENSORS = [
  { id: 'mpu6050', group: 'IMU', name: 'MPU6050', bus: 'I2C', driver: 'imu_mpu6050.c', vehicles: ['multirotor', 'rover', 'fixedwing', 'humanoid', 'custom'] },
  { id: 'icm42668', group: 'IMU', name: 'ICM42668', bus: 'SPI', driver: 'imu_icm42668.c', vehicles: ['multirotor', 'rover', 'fixedwing', 'humanoid', 'custom'] },
  { id: 'bmp280', group: 'Barometer', name: 'BMP280', bus: 'I2C', driver: 'baro_bmp280.c', vehicles: ['multirotor', 'fixedwing', 'custom'] },
  { id: 'bmp388', group: 'Barometer', name: 'BMP388', bus: 'I2C', driver: 'baro_bmp388.c', vehicles: ['multirotor', 'fixedwing', 'custom'] },
  { id: 'ist8310', group: 'Magnetometer', name: 'IST8310', bus: 'I2C', driver: 'mag_ist8310.c', vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'qmc5883p', group: 'Magnetometer', name: 'QMC5883P', bus: 'I2C', driver: 'mag_qmc5883p.c', vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'neom9n', group: 'GNSS / Positioning', name: 'u-blox NEO-M9N', bus: 'UART', driver: 'gnss_ublox.c', vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'l89h', group: 'GNSS / Positioning', name: 'Quectel L89H', bus: 'UART', driver: 'gnss_nmea.c', vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'lidar', group: 'Additional', name: 'TFMini LiDAR', bus: 'UART', driver: 'range_tfmini.c', vehicles: ['multirotor', 'rover', 'humanoid', 'custom'] },
  { id: 'encoders', group: 'Additional', name: 'Wheel Encoders', bus: 'CAN', driver: 'odom_encoder.c', vehicles: ['rover', 'humanoid', 'custom'], experimental: true },
];

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ansa-studio-web', version: '1.1.0' });
});

app.get('/api/catalog', (_req, res) => {
  res.json({ vehicles: VEHICLES, boards: BOARDS, sensors: SENSORS });
});

app.post('/api/compatibility', (req, res) => {
  const { vehicle = 'multirotor', board: boardId = 'f411', sensors = [], app: appName = '' } = req.body || {};
  const board = BOARDS.find((b) => b.id === boardId) || BOARDS[0];
  const selected = SENSORS.filter((s) => sensors.includes(s.id));

  const busOk = selected.every((s) => board.buses.includes(s.bus));
  const hasImu = selected.some((s) => s.group === 'IMU');
  const needsGps = appName.includes('Autonomous') || appName.includes('Surveying') || appName.includes('Long-Range');
  const hasGps = selected.some((s) => s.group === 'GNSS / Positioning');
  const experimentalUsed = selected.some((s) => s.experimental);

  const checks = [
    { label: '1. Board supports vehicle', ok: board.vehicles.includes(vehicle) },
    { label: '2. Required buses available', ok: busOk },
    { label: '3. Pin & peripheral resources', ok: selected.length <= 6 },
    { label: '4. No shared-bus conflicts', ok: !(selected.filter((s) => s.bus === 'I2C').length > 4) },
    { label: '5. C RTOS drivers available', ok: !experimentalUsed, warn: experimentalUsed },
    { label: '6. App mandatory sensors', ok: hasImu && (!needsGps || hasGps) },
  ];

  let status = 'FULLY SUPPORTED';
  if (!busOk || !hasImu || (needsGps && !hasGps) || !board.vehicles.includes(vehicle)) {
    status = 'INCOMPATIBLE';
  } else if (experimentalUsed) {
    status = 'PARTIALLY SUPPORTED';
  }

  res.json({ status, checks, boardPack: board.pack });
});

// Serve built React frontend (either ./public inside Docker or ../client/dist locally)
const publicDir = fs.existsSync(path.join(__dirname, 'public'))
  ? path.join(__dirname, 'public')
  : path.join(__dirname, '..', 'client', 'dist');

if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ANSA Studio server listening on http://localhost:${PORT}`);
});
