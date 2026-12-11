// ANSA Studio hardware database. Plain data, no JSX. Shared by the browser and the Express server.
// Base items come from web_sample/compat.py (F411 facts from ANSA-0.3-F411). Extensions: custom vehicle, planned boards, extra F411 parts,
// SimonK PWM ESC, and the motors/props/batteries lists.
export const CATALOG = {
  "vehicles": [
    {
      "id": "drone",
      "name": "Drone (aerial)",
      "status": "available",
      "desc": "Multirotors, planes and VTOLs. This is ANSA's step 1."
    },
    {
      "id": "rover",
      "name": "Wheeled rover",
      "status": "later",
      "desc": "4- or 6-wheel ground robot (skid or Ackermann steering)."
    },
    {
      "id": "tracked",
      "name": "Tracked robot",
      "status": "later",
      "desc": "Tank-style tracks for rough ground."
    },
    {
      "id": "humanoid",
      "name": "Humanoid",
      "status": "later",
      "desc": "Two-legged robot with arms and balance control."
    },
    {
      "id": "quadruped",
      "name": "Quadruped (robot dog)",
      "status": "later",
      "desc": "Four-legged walking robot."
    },
    {
      "id": "arm",
      "name": "Robotic arm",
      "status": "later",
      "desc": "Fixed manipulator with 4-6 joints and a gripper."
    },
    {
      "id": "mobile_manip",
      "name": "Mobile manipulator",
      "status": "later",
      "desc": "A rover with an arm on top."
    },
    {
      "id": "balancer",
      "name": "Self-balancing robot",
      "status": "later",
      "desc": "Two wheels, balances like a Segway."
    },
    {
      "id": "boat",
      "name": "Boat (USV)",
      "status": "later",
      "desc": "Surface vessel with thrusters or a rudder."
    },
    {
      "id": "underwater",
      "name": "Underwater ROV / AUV",
      "status": "later",
      "desc": "Submarine robot with 4-8 thrusters."
    },
    {
      "id": "custom",
      "name": "Custom system",
      "status": "later",
      "desc": "User-defined system. Not available in this version."
    }
  ],
  "frames": [
    {
      "id": "quad_x",
      "name": "Quad X",
      "motors": 4,
      "status": "available",
      "group": "Multirotor",
      "desc": "4 motors in an X. Props in (Betaflight default).",
      "motor_layout": [
        {
          "m": 1,
          "pos": "front-right",
          "spin": "CCW",
          "pin": "PA8"
        },
        {
          "m": 2,
          "pos": "front-left",
          "spin": "CW",
          "pin": "PA9"
        },
        {
          "m": 3,
          "pos": "rear-left",
          "spin": "CCW",
          "pin": "PA10"
        },
        {
          "m": 4,
          "pos": "rear-right",
          "spin": "CW",
          "pin": "PA11"
        }
      ]
    },
    {
      "id": "quad_plus",
      "name": "Quad +",
      "motors": 4,
      "status": "planned",
      "group": "Multirotor",
      "desc": "4 motors in a plus shape, one arm forward. Needs its own mixer table."
    },
    {
      "id": "quad_h",
      "name": "Quad H",
      "motors": 4,
      "status": "planned",
      "group": "Multirotor",
      "desc": "Wide H frame, common for camera drones."
    },
    {
      "id": "tri_y",
      "name": "Tricopter (Y3)",
      "motors": 3,
      "status": "planned",
      "group": "Multirotor",
      "desc": "3 motors + a tail servo for yaw."
    },
    {
      "id": "hexa_x",
      "name": "Hexa X",
      "motors": 6,
      "status": "planned",
      "group": "Multirotor",
      "desc": "6 motors. Can survive one motor failure. Needs 6 outputs and a hexa mixer."
    },
    {
      "id": "hexa_plus",
      "name": "Hexa +",
      "motors": 6,
      "status": "planned",
      "group": "Multirotor",
      "desc": "6 motors, one arm pointing forward."
    },
    {
      "id": "y6",
      "name": "Y6 coaxial",
      "motors": 6,
      "status": "planned",
      "group": "Multirotor",
      "desc": "3 arms with 2 motors each (top + bottom)."
    },
    {
      "id": "octo_x",
      "name": "Octo X",
      "motors": 8,
      "status": "planned",
      "group": "Multirotor",
      "desc": "8 motors, heavy lift."
    },
    {
      "id": "x8",
      "name": "Octo X8 coaxial",
      "motors": 8,
      "status": "planned",
      "group": "Multirotor",
      "desc": "Quad X arms with 2 motors each: compact heavy lift."
    },
    {
      "id": "fixed_wing",
      "name": "Fixed-wing plane",
      "motors": 1,
      "status": "planned",
      "group": "Winged",
      "desc": "Plane with ailerons, elevator and rudder servos. Needs a different allocator."
    },
    {
      "id": "flying_wing",
      "name": "Flying wing",
      "motors": 1,
      "status": "planned",
      "group": "Winged",
      "desc": "No tail; two elevons mix pitch and roll."
    },
    {
      "id": "vtol",
      "name": "VTOL quadplane",
      "motors": 5,
      "status": "planned",
      "group": "VTOL",
      "desc": "4 lift motors + 1 pusher: takes off like a quad, flies like a plane."
    },
    {
      "id": "tiltrotor",
      "name": "VTOL tilt-rotor",
      "motors": 3,
      "status": "planned",
      "group": "VTOL",
      "desc": "Motors tilt from up to forward during flight."
    },
    {
      "id": "tailsitter",
      "name": "VTOL tail-sitter",
      "motors": 2,
      "status": "planned",
      "group": "VTOL",
      "desc": "Sits on its tail, takes off vertical, then pitches over."
    },
    {
      "id": "heli",
      "name": "Helicopter",
      "motors": 1,
      "status": "planned",
      "group": "Rotorcraft",
      "desc": "Single main rotor with swashplate + tail rotor."
    },
    {
      "id": "coax_heli",
      "name": "Coaxial helicopter",
      "motors": 2,
      "status": "planned",
      "group": "Rotorcraft",
      "desc": "Two counter-rotating main rotors, no tail rotor."
    }
  ],
  "boards": [
    {
      "id": "f411_blackpill",
      "name": "STM32F411 Black Pill",
      "status": "available",
      "target": "ANSA_F411 (ANSA 0.3)",
      "mcu": "STM32F411CEU6",
      "core": "ARM Cortex-M4F (FPU)",
      "clock": "84 MHz (internal HSI + PLL)",
      "flash": "512 KB",
      "ram": "128 KB",
      "package": "48-pin UFQFPN, GPIO ports A, B, C, H only",
      "builtin_sensors": [],
      "builtin_note": "The Black Pill has NO built-in IMU or barometer. Every sensor is external and must be wired.",
      "buses": {
        "I2C1": {
          "type": "i2c",
          "pins": [
            "PB6",
            "PB7"
          ],
          "note": "SCL PB6, SDA PB7, 400 kHz"
        },
        "SPI2": {
          "type": "spi",
          "pins": [
            "PB10",
            "PB14",
            "PB15"
          ],
          "note": "SCK PB10, MISO PB14, MOSI PB15, mode 0"
        },
        "USART2": {
          "type": "uart",
          "pins": [
            "PA2",
            "PA3"
          ],
          "note": "Debug console 115200 8N1",
          "fixed_use": "debug console"
        },
        "USART6": {
          "type": "uart",
          "pins": [
            "PA12"
          ],
          "note": "RX only on PA12, used for iBUS"
        },
        "USART1": {
          "type": "uart",
          "pins": [
            "PA9",
            "PA10"
          ],
          "note": "PA9/PA10: shared with TIM1 CH2/CH3 (motors 2 and 3)"
        },
        "TIM1": {
          "type": "timer",
          "pins": [
            "PA8",
            "PA9",
            "PA10",
            "PA11"
          ],
          "note": "DShot CH1-CH4, DMA2"
        }
      },
      "fixed_pins": {
        "PA2": "Debug UART TX",
        "PA3": "Debug UART RX",
        "PC13": "On-board LED"
      },
      "warnings": [
        "PA11/PA12 are also the USB data pins: never plug USB into a PC while ESCs are connected."
      ],
      "bus_types": [
        "SPI",
        "I2C",
        "UART"
      ]
    },
    {
      "id": "f405",
      "name": "STM32F405 (generic FC)",
      "status": "planned",
      "mcu": "STM32F405RG",
      "core": "Cortex-M4F",
      "clock": "168 MHz",
      "flash": "1 MB",
      "ram": "192 KB",
      "desc": "Common flight controller chip. Board profile not written yet."
    },
    {
      "id": "f401",
      "name": "STM32F401 BlackPill",
      "status": "planned",
      "mcu": "STM32F401",
      "core": "Cortex-M4",
      "clock": "84 MHz",
      "bus_types": [
        "SPI",
        "I2C",
        "UART"
      ],
      "desc": "Board profile not written yet."
    },
    {
      "id": "l476",
      "name": "STM32L476 Nucleo",
      "status": "planned",
      "mcu": "STM32L476",
      "core": "Cortex-M4",
      "clock": "80 MHz",
      "bus_types": [
        "SPI",
        "I2C",
        "UART",
        "CAN"
      ],
      "desc": "Board profile not written yet."
    },
    {
      "id": "pixhawk",
      "name": "Pixhawk (STM32F427)",
      "status": "planned",
      "mcu": "STM32F427",
      "core": "Cortex-M4F",
      "clock": "168 MHz",
      "flash": "2 MB",
      "ram": "256 KB",
      "desc": "ANSA 0.3.1 SITL passed 11/11 with Pixhawk inputs, but this Studio sample has no Pixhawk target yet."
    },
    {
      "id": "pixhawk6x",
      "name": "Pixhawk 6X",
      "status": "planned",
      "mcu": "STM32H7",
      "clock": "480 MHz",
      "desc": "Board profile not written yet."
    },
    {
      "id": "elara",
      "name": "ELARA F7",
      "status": "planned",
      "desc": "Spaceborn's own flight controller: STM32F7 at 216 MHz with an integrated ICM42688 IMU and BMP388 barometer. Profile pending.",
      "mcu": "STM32F7",
      "clock": "216 MHz",
      "integrated_parts": [
        "ICM42688 IMU",
        "BMP388 barometer"
      ],
      "note": "The team's data wrote ICM42668; treated as a typo of ICM42688."
    },
    {
      "id": "elio",
      "name": "SB ELIO v0.2",
      "status": "planned",
      "mcu": "ESP32-S3 + RP2350B",
      "desc": "Spaceborn board for rovers and humanoids (ESP32-S3 + RP2350B). Profile pending."
    }
  ],
  "sensors": [
    {
      "id": "mpu6050",
      "name": "MPU6050",
      "kind": "imu",
      "kind_name": "IMU (gyro + accel)",
      "bus": "I2C1",
      "addr_options": [
        "0x68",
        "0x69"
      ],
      "default_addr": "0x68",
      "pins": [
        "PB6",
        "PB7"
      ],
      "driver": "yes",
      "in_target": true,
      "rate": "500 Hz IMU task, I2C 400 kHz (~0.4 ms read)",
      "purpose": "Measures rotation speed (gyro) and gravity direction (accel). The flight controller cannot fly without it.",
      "default": true
    },
    {
      "id": "bmp388",
      "name": "BMP388",
      "kind": "baro",
      "kind_name": "Barometer",
      "bus": "SPI2",
      "cs": "PB13",
      "pins": [
        "PB10",
        "PB14",
        "PB15",
        "PB13"
      ],
      "driver": "yes",
      "in_target": true,
      "rate": "chip ID 0x50 expected at boot",
      "purpose": "Measures air pressure, which gives height. In 0.3 it is read and logged; altitude hold is not in this firmware.",
      "default": true
    },
    {
      "id": "ibus_rx",
      "name": "FlySky iBUS receiver",
      "kind": "rc",
      "kind_name": "RC receiver",
      "bus": "USART6",
      "pins": [
        "PA12"
      ],
      "driver": "yes",
      "in_target": true,
      "rate": "iBUS 115200, CH5 = arm/kill switch",
      "purpose": "Brings the pilot's sticks into the drone. CH5 is the arm / kill switch.",
      "default": true
    },
    {
      "id": "dshot_esc",
      "name": "4x DShot ESC",
      "kind": "motor",
      "kind_name": "Motor output (ESC)",
      "bus": "TIM1",
      "pins": [
        "PA8",
        "PA9",
        "PA10",
        "PA11"
      ],
      "driver": "yes",
      "in_target": true,
      "rate": "DShot300/600, TIM1 CH1-CH4 + DMA2",
      "purpose": "Speed controllers that spin the 4 motors. Live only in the MANUAL FLIGHT build.",
      "default": true,
      "protocols": [
        "DSHOT"
      ]
    },
    {
      "id": "hmc5883l",
      "name": "HMC5883L",
      "kind": "mag",
      "kind_name": "Magnetometer (compass)",
      "bus": "I2C1",
      "addr_options": [
        "0x1E"
      ],
      "default_addr": "0x1E",
      "pins": [
        "PB6",
        "PB7"
      ],
      "driver": "disabled",
      "in_target": false,
      "purpose": "Gives heading (north). Without it yaw drifts slowly. Driver exists in Sensors_disabled/, not built in 0.3.",
      "default": false
    },
    {
      "id": "icm42688",
      "name": "ICM-42688-P",
      "kind": "imu",
      "kind_name": "IMU (SPI, higher grade)",
      "bus": "SPI2",
      "cs": "PB12",
      "pins": [
        "PB10",
        "PB14",
        "PB15",
        "PB12"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Better IMU on SPI. PB12 is reserved as its CS (held high), but no driver exists in 0.3.",
      "default": false
    },
    {
      "id": "mpu6050_b",
      "name": "Second MPU6050",
      "kind": "imu",
      "kind_name": "IMU (redundant)",
      "bus": "I2C1",
      "addr_options": [
        "0x68",
        "0x69"
      ],
      "default_addr": "0x68",
      "pins": [
        "PB6",
        "PB7"
      ],
      "driver": "yes",
      "in_target": false,
      "purpose": "A second IMU for redundancy. Same chip, so the I2C address must differ (AD0 pin high = 0x69).",
      "default": false
    },
    {
      "id": "gps_m8n",
      "name": "u-blox M8N GPS",
      "kind": "gps",
      "kind_name": "GPS",
      "bus": "USART1",
      "pins": [
        "PA9",
        "PA10"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Position on Earth. Needed for waypoints, position hold and return-home.",
      "default": false
    },
    {
      "id": "bmp280",
      "name": "BMP280",
      "kind": "baro",
      "kind_name": "Barometer",
      "bus": "I2C1",
      "addr_options": [
        "0x76",
        "0x77"
      ],
      "default_addr": "0x76",
      "pins": [
        "PB6",
        "PB7"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Cheaper barometer (height from air pressure). No driver in ANSA 0.3; the BMP388 is the supported one.",
      "default": false
    },
    {
      "id": "ist8310",
      "name": "IST8310",
      "kind": "mag",
      "kind_name": "Magnetometer (compass)",
      "bus": "I2C1",
      "addr_options": [
        "0x0E"
      ],
      "default_addr": "0x0E",
      "pins": [
        "PB6",
        "PB7"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Compass for heading. No driver in ANSA 0.3.",
      "default": false
    },
    {
      "id": "qmc5883p",
      "name": "QMC5883P",
      "kind": "mag",
      "kind_name": "Magnetometer (compass)",
      "bus": "I2C1",
      "addr_options": [
        "0x2C"
      ],
      "default_addr": "0x2C",
      "pins": [
        "PB6",
        "PB7"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Compass for heading. No driver in ANSA 0.3.",
      "default": false
    },
    {
      "id": "neom9n",
      "name": "u-blox NEO-M9N GPS",
      "kind": "gps",
      "kind_name": "GPS",
      "bus": "USART1",
      "pins": [
        "PA9",
        "PA10"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Higher-grade GPS for waypoints and position hold. No driver in ANSA 0.3. USART1 PA9/PA10 clash with motors 2 and 3.",
      "default": false
    },
    {
      "id": "l89h",
      "name": "Quectel L89H GNSS",
      "kind": "gps",
      "kind_name": "GPS",
      "bus": "USART1",
      "pins": [
        "PA9",
        "PA10"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Multi-band GNSS receiver. No driver in ANSA 0.3. USART1 PA9/PA10 clash with motors 2 and 3.",
      "default": false
    },
    {
      "id": "lidar",
      "name": "Benewake TFMini LiDAR",
      "kind": "range",
      "kind_name": "Rangefinder",
      "bus": "USART1",
      "pins": [
        "PA9",
        "PA10"
      ],
      "driver": "no",
      "in_target": false,
      "purpose": "Short-range distance sensor for landing height and obstacle checks. No driver in ANSA 0.3. USART1 PA9/PA10 clash with motors 2 and 3.",
      "default": false
    },
    {
      "id": "simonk30a_x4",
      "name": "4x SimonK 30A ESC (PWM)",
      "kind": "motor",
      "kind_name": "Motor output (ESC)",
      "bus": "TIM1",
      "pins": [
        "PA8",
        "PA9",
        "PA10",
        "PA11"
      ],
      "driver": "no",
      "in_target": false,
      "rate": "Standard PWM 1000–2000 µs, 50–490 Hz. No DShot, no telemetry. 2–3S LiPo, 30 A, BEC 5 V / 2 A.",
      "purpose": "Four single 30 A ESCs with SimonK firmware (Robu listing: 2–3S LiPo, BEC 5 V / 2 A for the receiver, reverse-polarity protection, recommended with A2212 motors). ANSA 0.3 outputs DShot only, so a PWM motor-output driver must be written before these can spin motors.",
      "bec": "5 V / 2 A",
      "source": "Robu.in product page (pasted by the user, 2026-12-11)",
      "default": false,
      "protocols": [
        "PWM"
      ],
      "contA": 30,
      "burstA": 40,
      "cells": [
        2,
        3
      ],
      "motor_warning": "SimonK 30A needs a PWM motor-output driver, which ANSA 0.3 does not have yet (it outputs DShot only)."
    }
  ],
  "purposes": [
    {
      "id": "manual_angle",
      "name": "Manual / angle-mode flight",
      "desc": "Pilot flies with sticks; the drone self-levels. First flights.",
      "requires": [
        "imu",
        "rc",
        "motor"
      ],
      "in_target": true
    },
    {
      "id": "fpv_acro",
      "name": "FPV racing (acro)",
      "desc": "Rate mode, no self-level. Fast and agile.",
      "requires": [
        "imu",
        "rc",
        "motor"
      ],
      "in_target": false,
      "missing_note": "Acro/rate mode is not exposed in the 0.3 flight build (angle mode only)."
    },
    {
      "id": "photo",
      "name": "Photography / position hold",
      "desc": "Hover in place for steady shots.",
      "requires": [
        "imu",
        "rc",
        "motor",
        "baro",
        "gps",
        "mag"
      ],
      "in_target": false
    },
    {
      "id": "waypoint",
      "name": "Autonomous waypoint flight",
      "desc": "Fly a mission of GPS points by itself.",
      "requires": [
        "imu",
        "rc",
        "motor",
        "baro",
        "gps",
        "mag"
      ],
      "in_target": false
    }
  ],
  "modes": [
    {
      "id": "angle",
      "name": "Angle (self-level)",
      "requires": [
        "imu",
        "rc"
      ],
      "in_target": true,
      "desc": "Stick = tilt angle, max 30 deg. Yaw stick = rate, max 120 deg/s."
    },
    {
      "id": "manual_throttle",
      "name": "Manual throttle",
      "requires": [
        "rc"
      ],
      "in_target": true,
      "desc": "The pilot controls height directly with the throttle stick."
    },
    {
      "id": "acro",
      "name": "Acro / rate",
      "requires": [
        "imu",
        "rc"
      ],
      "in_target": false,
      "desc": "Stick = rotation rate. Not in the 0.3 build."
    },
    {
      "id": "alt_hold",
      "name": "Altitude hold",
      "requires": [
        "baro"
      ],
      "in_target": false,
      "desc": "Holds height with the barometer. Not in the 0.3 build."
    },
    {
      "id": "pos_hold",
      "name": "Position hold",
      "requires": [
        "gps",
        "mag"
      ],
      "in_target": false,
      "desc": "Holds position with GPS."
    },
    {
      "id": "mission",
      "name": "Mission (waypoints)",
      "requires": [
        "gps",
        "mag",
        "baro"
      ],
      "in_target": false,
      "desc": "Flies GPS waypoints."
    }
  ],
  "safety": [
    {
      "id": "rc_loss_disarm",
      "name": "RC lost -> hold level 1 s, then disarm",
      "requires": [
        "rc"
      ],
      "in_target": true,
      "fixed": true,
      "desc": "First second holds level with last throttle, then motors stop (drone falls). Fly low."
    },
    {
      "id": "kill_ch5",
      "name": "Kill switch on CH5",
      "requires": [
        "rc"
      ],
      "in_target": true,
      "fixed": true,
      "desc": "Switch OFF read on 2 frames in a row (~20 ms) stops motors. Re-arm needs OFF->ON with throttle low."
    },
    {
      "id": "arm_checks",
      "name": "Arm checks (throttle low, level, sensors fresh)",
      "requires": [
        "imu",
        "rc"
      ],
      "in_target": true,
      "fixed": true,
      "desc": "Arming is refused if throttle is not low, the frame tilts > limit, or IMU/baro data is stale."
    },
    {
      "id": "imu_stop_cut",
      "name": "IMU data stops -> motors cut (~130 ms)",
      "requires": [
        "imu"
      ],
      "in_target": true,
      "fixed": true,
      "desc": "A sensor fault puts the FSM in EMERGENCY; the pilot keeps control unless IMU data really stops."
    },
    {
      "id": "batt_low_rth",
      "name": "Battery low -> return home",
      "requires": [
        "battery",
        "gps"
      ],
      "in_target": false,
      "fixed": false,
      "desc": "Needs a battery monitor and GPS. 0.3 has neither: use a LiPo alarm."
    },
    {
      "id": "gps_lost_land",
      "name": "GPS lost -> land",
      "requires": [
        "gps"
      ],
      "in_target": false,
      "fixed": false,
      "desc": "Needs GPS."
    }
  ],
  "builds": [
    {
      "id": "Debug",
      "file": "ANSA_F411.bin",
      "motors": false,
      "flags": [
        "-DCMAKE_BUILD_TYPE=Debug"
      ],
      "desc": "Debug symbols, motors compiled out. Safe on the bench."
    },
    {
      "id": "Release",
      "file": "ANSA_F411.bin",
      "motors": false,
      "flags": [
        "-DCMAKE_BUILD_TYPE=Release"
      ],
      "desc": "Optimised, motors compiled out. Sensor bring-up (test steps 4a-4e)."
    },
    {
      "id": "Bench",
      "file": "ANSA_F411_BENCH.bin",
      "motors": false,
      "flags": [
        "-DCMAKE_BUILD_TYPE=Release",
        "-DANSA_BENCH_ARM_TEST=ON"
      ],
      "desc": "UART 'arm'/'disarm' commands. Bench only, never for flight."
    },
    {
      "id": "Flight",
      "file": "ANSA_F411_FLIGHT.bin",
      "motors": true,
      "flags": [
        "-DCMAKE_BUILD_TYPE=Release",
        "-DANSA_FLIGHT_MANUAL=ON"
      ],
      "desc": "MOTORS LIVE: iBUS PA12 + DShot PA8-PA11. Props OFF until test step 10."
    }
  ],
  "motors": [
    {
      "id": "a2212_1000",
      "name": "A2212 1000KV",
      "kv": 1000,
      "cells": [
        2,
        3
      ],
      "maxA": 12,
      "weightG": 50,
      "recProp": "1045 on 3S",
      "note": "Typical shop datasheet values; check your own motor."
    }
  ],
  "props": [
    {
      "id": "p1045",
      "name": "1045 propeller (10 × 4.5 in)",
      "inch": 10,
      "pitchIn": 4.5
    }
  ],
  "batteries": [
    {
      "id": "lipo3s",
      "name": "3S LiPo",
      "cells": 3,
      "vNom": 11.1,
      "vFull": 12.6
    },
    {
      "id": "lipo4s",
      "name": "4S LiPo",
      "cells": 4,
      "vNom": 14.8,
      "vFull": 16.8
    }
  ]
};
