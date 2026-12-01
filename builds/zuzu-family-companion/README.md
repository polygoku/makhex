# Zuzu — MAKHEX original family companion

Community architecture and build guide, 2026-12-01. Physical home prototype on Lenovo ThinkSmart View CD-18781Y; current architecture is native Debian 13, Rust/Slint UI and local Python services using protected Unix sockets. This guide is not a flashable distribution.

## Reproduction path

1. Obtain the exact CD-18781Y with the matching original adapter. Confirm touchscreen, Wi-Fi, audio and device ownership; make a verified recovery backup including device-specific calibration. OS conversion can brick hardware.
2. Read the original Debian port https://github.com/m0s4ik/thinksmart-view-debian/tree/02821bc601a0e0dde477777e5d86d7161da44a5a and native home-companion source https://github.com/m0s4ik/home-companion/tree/4c4044aab10a4228a014f29c0f05181be402d105. Follow model-specific recovery and boot instructions, not a generic Android flash guide.
3. Use Debian 13; build a native Rust/Slint dashboard with local Python services, SQLite and Unix sockets. Implement My Day (local calendar), Family Chat (trusted household LAN only), Learning Lab (synthetic exercises), and Talk to Zuzu (optional consent-based AI).
4. Develop and validate the app on desktop with synthetic data before ARM64 deployment. Confirm touch orientation, clock/time sync, Wi-Fi reconnection, audio and rollback; use a new empty database and private runtime configuration. Never share another device's recovery partitions, identity or Wi-Fi configuration.
5. Optional voice: https://github.com/facebookincubator/muse-gadget-sdk — use a separate personal account and device token; verify setup, wake/call/end/rearm and physical audio. Google calendar and music providers require independent authentication, permissions and service availability. Keep integrations opt-in, especially for children. No safety certification or unattended supervision claim.

## Source and licensing

Native companion and adapted UI are GPL-3.0-or-later. Upstream dependencies retain their licenses; when distributing a derivative binary, provide corresponding source and required notices. The household production repository is private; this guide and public upstream sources are the initial community release, not a claim that the complete custom Zuzu source or image is published. A clean source package must exclude personal records, credentials and device-specific material.

## Acceptance and community

A physical native home prototype has been used. Replicate with synthetic profiles, test recovery, display, chat, calendar and consent controls, then optional integrations. Report reproducible issues at https://makhex.com/projects/zuzu-family-companion/#discussion.
