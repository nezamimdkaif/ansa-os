"""Tests for the compatibility engine. Run: python3 -m unittest discover -s tests (from web_sample/)."""
import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import compat

CORE = [{"id": "mpu6050", "addr": "0x68"}, {"id": "bmp388"}, {"id": "ibus_rx"}, {"id": "dshot_esc"}]
SAFE = ["rc_loss_disarm", "kill_ch5", "arm_checks", "imu_stop_cut"]


def cfg(**kw):
    base = dict(vehicle="drone", frame="quad_x", board="f411_blackpill", sensors=list(CORE),
                purpose="manual_angle", modes=["angle", "manual_throttle"], safety=list(SAFE), build="Release")
    base.update(kw)
    return base


def sensor(r, sid):
    return next(s for s in r["sensors"] if s["id"] == sid)


class TestEngine(unittest.TestCase):
    def test_f411_reference_config_fully_supported(self):
        r = compat.check_config(cfg())
        self.assertEqual(r["result"], "supported", r["problems"])
        for s in r["sensors"]:
            self.assertEqual(s["status"], "supported", s)
            self.assertEqual(len(s["checks"]), 6)

    def test_second_imu_same_address_is_incompatible(self):
        r = compat.check_config(cfg(sensors=CORE + [{"id": "mpu6050_b", "addr": "0x68"}]))
        self.assertEqual(r["result"], "incompatible")
        self.assertEqual(sensor(r, "mpu6050_b")["status"], "incompatible")
        self.assertTrue(any("0x68" in p["text"] for p in r["problems"]))

    def test_second_imu_other_address_is_only_partial(self):
        r = compat.check_config(cfg(sensors=CORE + [{"id": "mpu6050_b", "addr": "0x69"}]))
        self.assertEqual(r["result"], "partial")
        self.assertEqual(sensor(r, "mpu6050_b")["status"], "partial")

    def test_gps_clashes_with_motor_pins(self):
        r = compat.check_config(cfg(sensors=CORE + [{"id": "gps_m8n"}]))
        self.assertEqual(sensor(r, "gps_m8n")["status"], "incompatible")
        pins = next(c for c in sensor(r, "gps_m8n")["checks"] if c["check"].startswith("3"))
        self.assertIn("PA9", pins["reason"])
        # motors keep their pins whatever order the user clicked
        r2 = compat.check_config(cfg(sensors=[{"id": "gps_m8n"}] + CORE))
        self.assertEqual(sensor(r2, "dshot_esc")["status"], "supported")

    def test_waypoint_not_available_without_gps(self):
        r = compat.check_config(cfg(purpose="waypoint"))
        self.assertEqual(r["result"], "partial")
        wp = next(p for p in r["purposes"] if p["id"] == "waypoint")
        self.assertFalse(wp["available"])
        self.assertIn("GPS", wp["reason"])
        self.assertTrue(next(p for p in r["purposes"] if p["id"] == "manual_angle")["available"])

    def test_missing_imu_is_incompatible(self):
        r = compat.check_config(cfg(sensors=[s for s in CORE if s["id"] != "mpu6050"]))
        self.assertEqual(r["result"], "incompatible")

    def test_mag_driver_disabled_is_partial(self):
        r = compat.check_config(cfg(sensors=CORE + [{"id": "hmc5883l"}]))
        self.assertEqual(sensor(r, "hmc5883l")["status"], "partial")
        self.assertEqual(r["result"], "partial")

    def test_flight_build_needs_ack(self):
        self.assertEqual(compat.check_config(cfg(build="Flight"))["result"], "incompatible")
        self.assertEqual(compat.check_config(cfg(build="Flight", motors_live_ack=True))["result"], "supported")

    def test_planned_items_blocked(self):
        for kw in ({"vehicle": "rover"}, {"frame": "hexa_x"}, {"board": "pixhawk"}):
            self.assertEqual(compat.check_config(cfg(**kw))["result"], "incompatible", kw)

    def test_unavailable_mode_and_safety_are_partial(self):
        self.assertEqual(compat.check_config(cfg(modes=["angle", "pos_hold"]))["result"], "partial")
        self.assertEqual(compat.check_config(cfg(safety=SAFE + ["gps_lost_land"]))["result"], "partial")

    def test_bad_input_never_crashes(self):
        for c in ({}, None, {"sensors": [{"id": "nope"}]}, cfg(sensors=[{"id": "mpu6050", "addr": "0x99"}]),
                  cfg(sensors=CORE + [{"id": "mpu6050"}])):
            self.assertIn(compat.check_config(c)["result"], ("supported", "partial", "incompatible"))
        self.assertEqual(compat.check_config({})["result"], "incompatible")

    def test_pin_map(self):
        pins = compat.check_config(cfg())["pins"]
        for p in ("PB6", "PB7", "PB10", "PB13", "PB14", "PB15", "PA8", "PA9", "PA10", "PA11", "PA12", "PA2", "PA3"):
            self.assertIn(p, pins)
        self.assertIn("CS", pins["PB13"])

    def test_build_command_flags(self):
        conf, build, b = compat.build_command("/src", "/out/Flight", "Flight")
        self.assertIn("-DANSA_FLIGHT_MANUAL=ON", conf)
        self.assertTrue(b["motors"])
        self.assertIsNone(compat.build_command("/src", "/out/x", "../evil"))


if __name__ == "__main__":
    unittest.main()
