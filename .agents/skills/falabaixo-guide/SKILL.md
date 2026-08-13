---
name: falabaixo-guide
description: Comprehensive development guide, Tauri IPC patterns, architecture reference, and PR workflow for FalaBaixo contributors.
---

# FalaBaixo: Core Architecture & Developer Guide

## 1. System Architecture
FalaBaixo is a lightweight, Local-First desktop app built with **Tauri 2.0 (Rust) + React 18 (TypeScript) + Tailwind CSS + Framer Motion**.

### Windows & Multi-Window IPC
1. **Main Window (`index.html`)**: The primary control panel, settings, cockpit, and calibration wizard.
2. **Overlay Window (`overlay.html`)**: Transparent, always-on-top, click-through (`NSMainMenuWindowLevel` on macOS, fullscreen overlay on Windows/Linux) window receiving real-time detection events.

### State & Storage
- **Rust Backend**: Uses atomic state and background threads for CPAL audio streaming (10ms blocks), A-weighting RMS analysis, and the detector state machine.
- **Frontend**: Zustand stores (`useConfigStore` and `useLiveStore`) with automatic persistence via Tauri plugin store.

---

## 2. Testing Guidelines
Always ensure:
- Rust tests pass: `cargo test` (in `src-tauri/`)
- Frontend tests pass: `npm test`
- Build succeeds: `npm run build`
- No unused variables or TypeScript lint errors.
