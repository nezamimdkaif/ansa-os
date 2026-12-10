export const VEHICLES = [
  { id: 'multirotor', name: 'Multirotor Drone', sub: 'Quadcopter / X-Config · 4 Motors', apps: ['Autonomous Navigation', 'FPV Racing', 'Surveying & Mapping', 'Delivery'] },
  { id: 'rover', name: 'Ground Rover / UGV', sub: 'Differential Drive / Ackermann', apps: ['Autonomous Exploration', 'Indoor/Outdoor Mapping', 'Delivery', 'Obstacle Avoidance'] },
  { id: 'fixedwing', name: 'Fixed-Wing Aircraft', sub: 'Roll / Pitch / Yaw · Airspeed', apps: ['Long-Range Navigation', 'Aerial Surveying', 'Waypoint Missions'] },
  { id: 'humanoid', name: 'Humanoid / Legged', sub: 'Joint Control · Balance · Gait', apps: ['Locomotion & Balance', 'Manipulation', 'Research Platform'] },
  { id: 'custom', name: 'Custom System', sub: 'Experimental / User-Defined', apps: ['Research & Custom', 'Custom Control Loop'] },
];

export const BOARDS = [
  { id: 'f411', name: 'STM32F411 BlackPill', mcu: 'Cortex-M4 · 100 MHz', pack: 'F411_BLACKPILL', buses: ['SPI', 'I2C', 'UART'], integrated: [], vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'f401', name: 'STM32F401 BlackPill', mcu: 'Cortex-M4 · 84 MHz', pack: 'F401_BLACKPILL', buses: ['SPI', 'I2C', 'UART'], integrated: [], vehicles: ['multirotor', 'rover', 'custom'] },
  { id: 'l476', name: 'STM32L476 Nucleo', mcu: 'Cortex-M4 · 80 MHz', pack: 'L476_NUCLEO', buses: ['SPI', 'I2C', 'UART', 'CAN'], integrated: [], vehicles: ['multirotor', 'rover', 'fixedwing', 'humanoid', 'custom'] },
  { id: 'elara', name: 'ELARA F7', mcu: 'STM32F7 · 216 MHz', pack: 'ELARA_SB_F7', buses: ['SPI', 'I2C', 'UART', 'CAN'], integrated: ['icm42668', 'bmp388'], vehicles: ['multirotor', 'fixedwing', 'custom'] },
  { id: 'pixhawk', name: 'Pixhawk 6X', mcu: 'STM32H7 · 480 MHz', pack: 'PX4_FMU_V6X', buses: ['SPI', 'I2C', 'UART', 'CAN'], integrated: ['icm42668', 'bmp388', 'ist8310'], vehicles: ['multirotor', 'rover', 'fixedwing', 'custom'] },
  { id: 'elio', name: 'SB ELIO v0.2', mcu: 'ESP32-S3 + RP2350B', pack: 'SB_ELIO_V02', buses: ['SPI', 'I2C', 'UART'], integrated: ['mpu6050'], vehicles: ['rover', 'humanoid', 'custom'] },
];

export const SENSORS = [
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

export const BASELINE_SPECS = [
  { label: 'Desktop', value: 'Qt 6 · C++20' },
  { label: 'Firmware', value: 'C11/C17 RTOS' },
  { label: 'Build', value: 'CMake · Ninja · CPack' },
  { label: 'Packages', value: 'Win .exe · Linux .deb' },
  { label: 'Bus', value: 'SPI / I2C / UART / CAN' },
  { label: 'MCU', value: 'STM32 · ELARA · ELIO' },
];

export const WORKFLOW_STAGES = [
  { title: '1. Vehicle Selection', desc: 'Aerial, ground rovers, humanoid/legged, or custom systems.' },
  { title: '2. Controller & Board Pack', desc: 'STM32 BlackPill/Nucleo, ELARA F7, Pixhawk, or custom boards.' },
  { title: '3. Sensors & Buses', desc: 'Integrated vs. external IMUs, baros, mags, GNSS, and LiDAR.' },
  { title: '4. Application Purpose', desc: 'Autonomous navigation, FPV racing, surveying, or research.' },
  { title: '5. Control Architecture', desc: 'PID loops, EKF state estimation, and visual behavior editor.' },
  { title: '6. Safety & Failsafes', desc: 'Configured fault responses for GPS, battery, and link loss.' },
  { title: '7. Firmware Generation', desc: 'Prepares drivers, pinmux, and control config for CMake.' },
  { title: '8. Build, Flash & Verify', desc: 'Compiles ELF/HEX/BIN and flashes verified target boards.' },
];

export const HARDWARE_CARDS = [
  {
    src: '/assets/elara_fc_front.jpg',
    caption: 'ELARA F7 — 6-Layer Flight Controller',
    title: 'ELARA F7',
    desc: 'Custom 6-layer flight controller with integrated IMU & baro.',
    bgClass: 'bg-zinc-100',
    imgClass: 'object-cover',
    delay: '0ms',
  },
  {
    src: '/assets/hpu_front.jpg',
    caption: 'Spaceborn HPU — High-Performance Processing Unit',
    title: 'Spaceborn HPU',
    desc: 'Companion compute board with quad FPC camera lanes & dual RJ45.',
    bgClass: 'bg-zinc-100',
    imgClass: 'object-cover',
    delay: '60ms',
  },
  {
    src: '/assets/aria_esc_50a.jpg',
    caption: 'ARIA 50A — 4-in-1 DShot ESC',
    title: 'ARIA 50A ESC',
    desc: '4-in-1 50A DShot ESC with current sensing and telemetry.',
    bgClass: 'bg-zinc-950',
    imgClass: 'object-cover',
    delay: '120ms',
  },
  {
    src: '/photo_2026-11-25_19-57-07.jpg',
    caption: 'SB ELIO v0.2 — Dual-MCU Control Board',
    title: 'SB ELIO v0.2',
    desc: 'Dual-MCU board pairing ESP32-S3 with RP2350B.',
    bgClass: 'bg-zinc-950',
    imgClass: 'object-contain',
    delay: '180ms',
  },
];
