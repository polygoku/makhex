<!--
Copyright (c) Meta Platforms, Inc. and affiliates.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
-->

# Freenove FNK0104N: Hey Muse and live conversation

This integration starts from Muse Gadget SDK upstream commit
[`fbfe3b0f717f7f468d0a94aa370ea0ca1a94ebfe`](https://github.com/facebookincubator/muse-gadget-sdk/commit/fbfe3b0f717f7f468d0a94aa370ea0ca1a94ebfe).
It adds the existing FNK0104N board driver and a bridge from the official
"Hey Muse" detector to Muse's live-call implementation. The upstream commit
alone does not contain these local integration changes.

**Deployed and smoke-tested on the paired FNK0104N on 2026-11-24.** The
board boots, the Muse service admits native calls, a synthetic Hey Muse trial
starts a call, explicit hang-up is confirmed, and official wake listening
persists across reboot. These checks
do not establish wake accuracy in the room or perceived microphone and
speaker quality; controlled acoustic trials remain necessary.

## Hardware and source boundaries

The target is the FNK0104N with ESP32-S3, 16 MB flash, 8 MB octal PSRAM,
320├ù480 ST77922 QSPI touch display, ES8311 speaker and one onboard microphone.
Its native USB Serial/JTAG interface is `303a:1001`. The FNK0104B has different
pins and must not be selected for this device.

- `components/muse/boards/board_freenove_fnk0104n.c` retains the working
  custom driver's panel, touch and audio paths.
- `components/muse_wakeword` supplies the official detector/model.
- `muse_wakeword_glue.c` and `muse_voice.c` connect an accepted wake to a
  live call, suspend wake detection during the call, and rearm afterward.
- `muse_voice_call.cpp` and `muse_voice_call_core.c` handle the live-call
  protocol, incoming audio and call lifecycle.

## Reproducible build

Use **ESP-IDF v6.0.3**, activated through that installation's `export.sh`.
Build from `esp32/` in a separate build directory. Do not copy the previous
firmware's complete generated `sdkconfig`: newer memory and DMA-reserve
settings must come from this SDK's defaults.

The overlay order is significant:

1. `sdkconfig.defaults`
2. `devices/sdkconfig.muse`
3. `devices/sdkconfig.muse-freenove-fnk0104n`
4. `devices/sdkconfig.muse-wakeword`
5. `devices/sdkconfig.muse-freenove-live-call`
6. An absolute path to a private credential overlay, containing only the
   locally required credential settings.

Replace `ABSOLUTE_PRIVATE_CREDENTIAL_OVERLAY` below with that private path.
Keep the path and its contents outside the committed source tree.

```sh
idf.py -B build-hey-muse-live \
  -DIDF_TARGET=esp32s3 \
  -DSDKCONFIG=build-hey-muse-live/sdkconfig \
  -DSDKCONFIG_DEFAULTS='sdkconfig.defaults;devices/sdkconfig.muse;devices/sdkconfig.muse-freenove-fnk0104n;devices/sdkconfig.muse-wakeword;devices/sdkconfig.muse-freenove-live-call;ABSOLUTE_PRIVATE_CREDENTIAL_OVERLAY' \
  build
```

The board alias is `fnk0104n`, mapping to `freenove-fnk0104n`. Its ordinary
helper build does not add the live-call feature overlay; use the explicit
command above for this profile. Reconfiguration of an existing build does
not necessarily override values already in its generated `sdkconfig`.

Check the generated configuration for the selected FNK0104N board,
`MUSE_WAKEWORD_ENABLE=y`, `MUSE_REALTIME_VOICE=y` and
`MUSE_WAKEWORD_START_CALL=y`. Confirm the signed application fits a 4 MB OTA
slot and that the build uses the retained partition table below.

Never commit credential overlays, generated configurations, private recordings,
private wake templates, firmware binaries or build logs containing secrets.

## Preserve the installed layout

The partition table stays at **`0x10000`**. The board overlay selects
`partitions_muse_freenove_fnk0104n.csv`:

| Partition | Offset | Size |
|---|---:|---:|
| `nvs` | `0x11000` | 48 KB |
| `otadata` | `0x1d000` | 8 KB |
| `phy_init` | `0x1f000` | 4 KB |
| `ota_0` | `0x20000` | 4 MB |
| `ota_1` | `0x420000` | 4 MB |
| `prod_data` | `0x820000` | 4 KB |
| `prod_bak` | `0x821000` | 4 KB |
| `model` | `0x830000` | 5 MB |

This is an **application-only update** of the already-paired board. Before
writing, read back the active slot and retain backups of its application and
OTA-selection data. Write the candidate to the selected inactive application
slot, verify its bytes, and only then change the boot selection using the
existing table offset and geometry. Confirm that the selected image boots
and the control connection validates it. Keep a known-working image available
in the other slot and retain its rollback procedure.

Do not use an unreviewed whole-image flash command for this migration. Leave
the bootloader, partition table, NVS and model region intact. Upstream's
ordinary `partitions_muse.csv` places `apps` and `files` over the existing
model area; this profile deliberately retains `model` and disables WASM apps.
Do not erase flash, alter eFuses, or enable secure boot/flash encryption as
part of this update.

### Rollback of the verified device

For this deployment, OTA0 holds the verified previous firmware and OTA1
holds this candidate. Close any serial monitor, activate the same IDF
installation, and run from `esp32/`:

```sh
PYTHONPATH="$IDF_PATH/components/partition_table" \
python "$IDF_PATH/components/app_update/otatool.py" \
  --port /dev/ttyACM0 --baud 460800 \
  --partition-table-offset 0x10000 \
  --partition-table-file build-hey-muse-live/partition_table/partition-table.bin \
  switch_ota_partition --slot 0
```

This changes boot selection; it does not rewrite either application image.
Confirm that the next boot loads `0x20000` and reconnects. This slot assignment
is specific to the verified deployment; recheck it before using the command
on another board or after later updates.

## Using the profile

Enable listening locally with **Sound > Wake word**. The persisted opt-in is
also available over the local serial console as `>wake.on`; `>wake.off`
disables it and `>wake` reports status. The full detector instructions are in
[`components/muse_wakeword/README.md`](../components/muse_wakeword/README.md).

1. Say **"Hey Muse"**, then wait for **LISTENING** before saying the request.
   The wake phrase and idle pre-roll are not sent as call audio.
2. Once the call is open, continue the conversation without repeating the
   wake phrase for each turn.
3. A short BOOT-button tap can start a call; pressing again hangs up.
   Holding the button outside a call retains the voice-note behavior.

The Freenove profile is **half duplex**: the microphone closes while Muse's
reply is audible and for 300 ms afterward. Wait for listening before replying;
speaking over the device is not supported by this profile. Software acoustic
echo cancellation is disabled.

The client ends a call after **45 seconds of inactivity** or a maximum of
**900 seconds (15 minutes)**. Active speech and work are handled by the call
lifecycle rather than treating every silent audio frame as idle. The service
may apply its own limits. After a call ends, wake detection has a **two-second
rearm interval** to discard the speaker tail before accepting another wake.
This does not change the official wake model or prove a false-trigger rate.

Live-call replies use audio returned by the Muse service. **TinyVoca is not in
this new live-call audio path.** The older firmware and its model partition
remain available for rollback; preserving the model does not mean the new
call uses its previous voice. The service must admit calls using this paired
device's credentials before the microphone opens.

## Deployment findings

See [the validation report](freenove-hey-muse-validation.md) for the
reconciled host-test results, supported optional skips, and frozen code
hashes: 1,670 test methods passed with no unresolved failures or errors.

Validated on the physical FNK0104N on 2026-11-24:

- ESP-IDF 6.0.3 completed the hardware build. The signed application is
  2,363,392 bytes, leaving 43.7% of the 4 MB application slot free.
- Application SHA-256:
  `8b100b8fb514f34997f2cd6552bd8899b7149cd4a1256f802f42e788af527f77`.
- The generated partition table exactly matches the installed table. Its
  SHA-256 is `0a75c4b4ec5efedb309b43fa550d4953c291373ef3958e01fef56f82bab66114`.
- The new app was written to OTA1 at `0x420000`, verified, then selected.
  The bootloader loaded that slot, and the control connection validated it.
- Display, 8 MB PSRAM, audio at 16 kHz, saved volume 77 and microphone gain
  33 dB initialized. The official ExecuTorch runner loaded its 23,492-byte
  model at the unchanged default cutoff of 0.22.
- A button-started native call returned HTTP 200 and was admitted in
  1,743 ms. An explicit hang-up was confirmed. The completed call reported
  153 received audio frames played, zero dropped frames, zero bad-audio
  frames, and zero bad protocol lines. Frame counters do not establish
  perceived audio quality.
- An espeak-ng synthetic "Hey Muse" phrase played through the test computer's built-in
  speaker produced an official neural wake event on its first attempt. The
  resulting native call was admitted in 1,557 ms. An unrelated sentence
  played beforehand produced no wake event. Explicit hang-up was confirmed;
  that call reported 154 played audio frames and zero dropped, bad-audio or
  bad-protocol frames. This small bench check is not a false-trigger-rate or
  natural-speech recognition measurement.
- A separate 95-second observation recorded no wake events, audio tap drops
  or panic. Room activity was not controlled.
- `wake.on` persisted. The console reported enabled and listening, and a
  subsequent boot loaded the saved opt-in. No panic was observed during
  these smoke checks.
- Current-firmware readback was verified before deployment. Its image stays
  in OTA0 for rollback, SHA-256
  `b9ff3d10d5ff63cad8bea34a62643b781e83d66852f52e8089a5ba0bedeeaf60`.
  The previous OTA1 image, NVS, OTA metadata and partition table were also
  backed up privately before writing.

The pre-upgrade measurement was an 18-second telemetry observation, not a
new microphone WAV recording. It recorded zero read errors. It cannot
support a before/after listening-quality comparison.

Still to validate with controlled speech: recognition of the user's own Hey
Muse, a representative ordinary-speech/noise set, multiple conversational
turns, perceived reply quality, and the physical 45-second idle/two-second
rearm behavior.
Keep transcripts, pairing data and private recordings out of this document.
