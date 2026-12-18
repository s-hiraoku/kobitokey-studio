# Changelog

All notable changes to this project are tracked here.
This project uses SemVer for app version metadata.

## [Unreleased]

- Dependencies: all npm and Cargo packages moved to their latest minor / patch releases, which clears every `npm audit` finding (including the high-severity `protobufjs` advisory pulled in through the ZMK Studio client). Renovate now bundles minor and patch updates into one weekly PR (Mondays, Tokyo time) instead of one PR per package.
- Direct Mode's diff tab now shows what you edited against the device as read on connect ("編集差分"), with per-key revert / write; comparing with a keymap file is now an opt-in "keymap と比較" button that only appears once your own keymap is loaded, never against the bundled sample.

## [0.2.0] - 2026-10-31

- New "Soft" look: Outfit + Zen Maru Gothic with DM Mono, warm paper surfaces, a teal accent, rounder controls and a new app mark, in light and dark.
- Motion polish: buttons answer a press with a small scale, drawers slide and fade their contents in (the `[` / `]` shortcuts snap instantly), toasts, the Direct draft bar and the flash confirm dialog ease in, the selected key gets a clear teal halo, and reduced-motion keeps fades while dropping movement.
- Layer list and key inspector are drawers that collapse to a slim rail (toggle buttons or the `[` / `]` keys), remembered per browser.
- Direct Mode: the connect screen is shorter, with a USB / Bluetooth picker; the connected screen drops the duplicated device card and reload button so the keyboard gets the space, and drafts show as a compact bar only once there is something to write.
- Direct Mode can batch-save, add / rename / reorder / delete layers, back up and restore the keymap, and warns about changes not yet saved on the device.
- Direct key diffs match custom behaviors by keycode, so the same key no longer shows up as a difference; the bottom dock can be resized by dragging.
- Build & Flash shows the release flow as one stepper, highlights the button for the current step, and groups the GitHub connection fields.
- Console layout: firmware actions live in the top bar, the keyboard sits on its own canvas with a bottom dock, and the inspector is flatter.

## [0.1.0] - 2026-06-12

- Established the initial version management baseline for KobitoKey Studio.
