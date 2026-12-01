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

# Freenove FNK0104N: Hey Muse live-call validation

Validated on 2026-11-24 against upstream
`fbfe3b0f717f7f468d0a94aa370ea0ca1a94ebfe`, with the FNK0104N board port
and opt-in `MUSE_WAKEWORD_START_CALL` integration.

## Reconciled host-test result

| Result | Distinct test methods |
|---|---:|
| Passed | 1,670 |
| Supported optional skips | 17 |
| Methods in the skipped host neural-runner class | 7 |
| Current frozen-source inventory | 1,694 |
| Unresolved failures or errors | 0 |

The seven neural-runner methods belong to one class whose dependency check
skips its class setup. Therefore unittest reports **18 skip records**: 17
individual methods and one class. They are not counted as passing tests.

These are reconciled results across the original full discovery, targeted
retests of failed or dependency-skipped cases, and the final wake/call tests.
Each method is counted once. The original discovery attempted 1,613 methods;
subsequent runs covered methods previously blocked by class setup and the
18 new wake/call methods added during integration. No broad rerun was needed.

The final feature suites passed:

| Suite | Result |
|---|---:|
| Wake-to-call glue, including flag-off behavior | 12 / 12 |
| Voice/UI lifecycle | 80 / 80 |
| Native live-call transport/state handling | 80 / 80 |
| Model-independent wake-word tests | 32 / 32 |

The voice/UI result includes all six added methods and the final change that
discards microphone reads begun before call admission, including the loop
pass receiving READY. The final voice/UI suite was rerun after that change.
The unchanged native-call and model-independent suites do not compile or
exercise that full-UI loop.

Reviewed behaviors include one call per verified neural wake; duplicate and
stale-event rejection; disable/re-enable during inference; physical-input
generation changes; full-queue recovery; suppression during calls and
playback; post-call rearming; no wake pre-roll handoff; and no voice-note
fallback when a wake-started call cannot be admitted. The official neural
model and its thresholds were not changed.

### Host environment corrections

The initial failures were resolved without changing firmware or test
assertions:

- CMake 3.31.6 and Ninja 1.11.1.1 were installed in scratch for existing host
  fixtures. All three simulator source-selection cases then passed.
- The existing pinned cJSON 1.7.19 source was supplied to fixtures that use
  either `CJSON_SOURCE_DIR` or the ignored managed-component path.
- The exact pinned FreeInk source,
  `2c047df7792cedece1191503793f18f5d8f1c695`, resolved three blocked classes;
  all 43 tests in those classes passed.
- AddressSanitizer and UndefinedBehaviorSanitizer remained enabled.
  LeakSanitizer was disabled because it terminates with a ptrace/runtime
  incompatibility in this host environment. Leak detection is not claimed.
- The existing Wi-Fi fixture's strict-C11 `strnlen` declaration failure was
  reproduced on the pristine pinned upstream checkout. Its supported
  `CC` option was set to `cc -D_POSIX_C_SOURCE=200809L`; both Wi-Fi fixture
  tests passed with that host feature-test macro.

### Supported skips retained

| Missing optional local dependency | Skipped methods |
|---|---:|
| WASI/wasm32 compiler | 4 |
| Mbed TLS / PSA Crypto / IDF HACL source for real-crypto fixtures | 3 |
| Local IDF Kconfig environment for the all-board power-overlay check | 1 |
| PySide6 and NumPy for viewer fixtures | 4 |
| pyserial for the viewer PTY fixture | 1 |
| Native LVGL source | 1 |
| libvpx and libx264 encoders | 2 |
| Pinned `ppk2-api==0.9.2` | 1 |
| Host ExecuTorch, esp-nn and microfrontend registry components | 7 in one class |

The missing local neural-runner dependencies do not describe the device
build: its pinned dependencies compiled successfully, and the deployed
ExecuTorch model ran on the board as described below.

## Build and device verification

The firmware built with **ESP-IDF 6.0.3**. The application is **2,363,392
bytes**, leaving **43.7%** of its 4 MiB slot free. The generated partition
binary matched the installed partition table exactly. Deployment wrote the
application to OTA1, preserving the installed partition layout and pairing.

Device checks completed on test computer:

- Display and ES8311 audio initialized; the official ExecuTorch wake model
  loaded successfully. The connection reached the normal OTA validation
  point, and the device remained healthy through reboot.
- A manual native call received HTTP 200 and became live in **1,743 ms**.
  It played 153 audio frames with **zero dropped or bad frames**, and an
  explicit hangup was confirmed.
- Wake listening persisted through reboot. Neural inference remained
  healthy through 500 logged inferences.
- One synthetic spoken **"Hey Muse"** produced an official wake event and
  opened a native call in **1,557 ms**. The call played 154 frames with
  **zero dropped or bad frames**, and hangup was confirmed.
- An unrelated spoken sentence presented before that positive test did not
  trigger a wake. The final state was enabled and listening, with one wake
  counted and zero wake input drops.

This is a successful build, lifecycle, transport and basic acoustic smoke
test. It does not establish a measured false-wake rate or verify recognition
of the user's voice at different distances and noise levels. The user's
next acoustic test should say "Hey Muse", wait for LISTENING, and then speak
the request. With no call open, ordinary conversation should leave the
device idle; follow-up speech during an open call is intentionally accepted.

## Frozen code checked by the final feature suites

| File | SHA-256 |
|---|---|
| `components/muse/muse_wakeword_glue.c` | `9e516b7645910b9c7f2078eb64344010d4e574c3eb4ed0fcd6b1b6728fc4b811` |
| `components/muse/muse_voice.c` | `2f8cecaadd830f2184c68a209772836ab9882caed703de83674256376e051031` |

No credentials, recorded user audio, private host logs, provisioning files
or flash backups are included in this report.
