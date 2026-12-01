# MAKHEX AI Watch — Waveshare ESP32-S3 2.06-inch AMOLED

Community engineering release, 2026-12-01. Public source port (review branch): https://github.com/polygoku/waveshare-amoled-206-debug/tree/78df77c4bbb6805c69323d047402859b48f30204/esp32

## Hardware and build

- Manufacturer: https://www.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.06
- Factory software and recovery: https://github.com/waveshareteam/ESP32-S3-Touch-AMOLED-2.06
- ESP32-S3R8, 32 MB flash, 8 MB PSRAM, CO5300 410 x 502 AMOLED, FT3168 touch in original board documentation, AXP2101 PMU, QMI8658 IMU, PCF85063 RTC. Manufacturer also documents ES7210 microphone ADC plus ES8311 codec; compare real revision and BSP.
- From the pinned public repo follow esp32/README.md and devices/README.md, ESP-IDF 6.0.1 baseline and devices/sdkconfig.muse-waveshare-s3-206. Inspect the actual board source and dependency versions. Use a fresh build directory and your own SDK token; never copy anyone's credentials. Recover vendor image before custom flashing.
- Verify display, touch, GPIO0 BOOT, PMU, audio playback and microphone capture on USB power. Test pairing and push-to-talk before considering native wake-to-call adaptation. Later BSP versions may use different touch controllers; do not silently substitute.
- Battery-included and no-battery versions exist. Verify actual cell polarity and protection and charging limits; never assume waterproofing or runtime. No medical/health monitoring promises.

## Status

Public review source is available; no new physical acceptance test was performed for this publication. Hardware fulfillment requires a fresh exact-variant quote. Share versioned logs and measurements at https://makhex.com/projects/waveshare-ai-watch/#discussion.
