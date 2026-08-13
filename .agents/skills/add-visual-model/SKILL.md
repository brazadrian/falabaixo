---
name: add-visual-model
description: Complete step-by-step developer workflow and template for creating a new visual overlay model in FalaBaixo.
---

# FalaBaixo: Add Visual Overlay Model Skill

Use this skill whenever you or a contributor want to add a new visual alert style (overlay model) to FalaBaixo.

## Overview
Visual models are transparent full-screen overlay components rendered inside `src/overlay/models/` and registered across TypeScript, Rust, and i18n dictionaries.

---

## 5-Step Implementation Checklist

### Step 1: Register Model in TypeScript Schema
In [`src/types/config.ts`](file:///Users/jhonatacarvalho/Documents/projetos/falabaixo/src/types/config.ts):
```ts
export const VisualModelSchema = z.enum([
  "border_pulse",
  "screen_flash",
  "corner_banner",
  "vignette",
  "screen_dim",
  "shake_frame",
  "giant_text",
  "angry_pet",
  "my_new_model", // <-- Add your new model ID here
]);
```

### Step 2: Register in Rust Enum
In [`src-tauri/src/config/schema.rs`](file:///Users/jhonatacarvalho/Documents/projetos/falabaixo/src-tauri/src/config/schema.rs):
```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VisualModel {
    BorderPulse,
    ScreenFlash,
    CornerBanner,
    Vignette,
    ScreenDim,
    ShakeFrame,
    GiantText,
    AngryPet,
    MyNewModel, // <-- Add here
}
```

### Step 3: Create Component in `src/overlay/models/MyNewModel.tsx`
```tsx
import type { VisualModelProps } from "../../types/config";

/**
 * Modelo de Alerta: MyNewModel
 * @param intensity 1..5 (configurado no perfil)
 * @param escalation 0..1 (quanto o som ultrapassou o limiar)
 * @param color cor configurada (hex)
 * @param reducedMotion preferência de acessibilidade
 * @param preview se é miniatura de escolha (grid) ou overlay real
 */
export function MyNewModel({ intensity, escalation, color, reducedMotion, preview }: VisualModelProps) {
  return (
    <div
      className="pointer-events-none fixed inset-0 flex items-center justify-center"
      style={{
        opacity: preview ? 0.9 : Math.min(1, 0.4 + escalation * 0.6),
      }}
    >
      <div
        className="rounded-2xl p-6 text-white font-bold"
        style={{ backgroundColor: color }}
      >
        <span>Exemplo de Alerta!</span>
      </div>
    </div>
  );
}
```

### Step 4: Register in `src/overlay/OverlayRoot.tsx` and `src/components/alerts/VisualModelPicker.tsx`
Import and map your component in the renderer lookup map.

### Step 5: Add i18n Translations and Vitest Verification
1. Add name in `src/i18n/pt-BR.ts` and `src/i18n/en-US.ts` under `visualModels`.
2. Add test in `src/overlay/models.test.ts`.
3. Run `npm test` and `cargo test`.
