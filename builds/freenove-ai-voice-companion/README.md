# Freenove AI Voice Companion — MAKHEX original

Community engineering release, 2026-12-01. Original prototype on Freenove FNK0104N (not another size). One exact board kit; check included speaker and data cable. No paid kit qualification.

## Reproduce the November 24 live-call port

- Upstream: https://github.com/facebookincubator/muse-gadget-sdk/commit/fbfe3b0f717f7f468d0a94aa370ea0ca1a94ebfe
- ESP-IDF **6.0.3**, ESP32-S3, 16 MB flash, 8 MB PSRAM, 320 x 480 ST77922 QSPI, ES8311 audio.
- Public release patch and notes, when present in this directory, retain Apache-2.0 notices. Use the pinned source, not an arbitrary SDK revision. Do not commit any private overlay or generated configuration.
- Review exact board schematic and restore path: https://github.com/Freenove/Freenove_ESP32_S3_Display
- LCD backlight is GPIO41; GPIO42 is tearing-effect output, not backlight. Verify actual board revision before using pin mappings.
- Configure the ordered overlays: sdkconfig.defaults; devices/sdkconfig.muse; devices/sdkconfig.muse-freenove-fnk0104n; devices/sdkconfig.muse-wakeword; devices/sdkconfig.muse-freenove-live-call; your private local credential overlay. Use a clean build directory and ESP32-S3 target.
- Preserve the validated partition table at 0x10000, two 4 MB OTA slots, and existing recovery path; never blindly erase device flash. Confirm image fits the intended slot. Read handoff notes before flashing.
- Obtain your own SDK token and pair with your own Muse account. Cloud connectivity is required; inspect the provider terms.

## Evidence and acceptance

2026-11-24 original physical device smoke: boot, native call admission, synthetic official wake, hang-up and wake rearm across reboot. The original host validation reconciled 1,670 passing methods and 24 supported skipped methods; not a new test run by this website release. Real-room acoustics, false triggers, long replies and generalization to other boards remain unverified. Test each before considering a distributable binary.

## Community

Use https://makhex.com/projects/freenove-ai-voice-companion/#discussion for reproducible issues and the project cart for hardware. No credentials, family data, private voice samples or device images in issue attachments.

## Release files

- [Board and live-call patch](freenove-hey-muse-live.patch) (apply from the pinned upstream repository root with git apply --check, then git apply).
- [Detailed build and validation handoff](freenove-hey-muse-live.md).
- [Host validation evidence](freenove-hey-muse-validation.md).
- [Apache License 2.0](LICENSE-APACHE-2.0.txt).

Release packaging check: the functional patch applies cleanly to the pinned upstream commit. Two nonessential upstream documentation-index edits were omitted because their surrounding text differed; the detailed port notes remain included.
