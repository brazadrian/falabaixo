---
name: add-sound-model
description: Step-by-step developer guide for adding new procedural sound synthesizers or audio formats in FalaBaixo.
---

# FalaBaixo: Add Sound Alert Model Skill

Use this skill when adding a new procedural audio sound generator (synthesis) or sound alert option in FalaBaixo.

## Overview
Built-in sounds in FalaBaixo are generated programmatically in Rust (using pure sine, square waves, envelopes, and harmonics) or played from custom sound files via Rodio/Symphonia decoders.

---

## 4-Step Implementation Checklist

### Step 1: Register in Schemas
1. TypeScript: [`src/types/config.ts`](file:///Users/jhonatacarvalho/Documents/projetos/falabaixo/src/types/config.ts) `SoundModelSchema`.
2. Rust: [`src-tauri/src/config/schema.rs`](file:///Users/jhonatacarvalho/Documents/projetos/falabaixo/src-tauri/src/config/schema.rs) `SoundModel`.

### Step 2: Implement Audio Synthesis in Rust
In `src-tauri/src/alerts/player.rs`:
Generate audio samples (e.g. 44.1kHz f32 mono) with envelope ADSR (Attack, Decay, Sustain, Release) and peak safety clamp at -6 dBFS.

### Step 3: Register in i18n
Add translations in `src/i18n/pt-BR.ts` and `src/i18n/en-US.ts` under `soundModels`.

### Step 4: Validate Tests
Run `cargo test` and `npm test` to verify zero regressions.
