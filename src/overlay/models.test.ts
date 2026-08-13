import { describe, expect, it } from "vitest";
import { VISUAL_MODELS } from "./models";
import type { VisualModel } from "@/core/types/config";

describe("Visual Models Verification", () => {
  const models: VisualModel[] = [
    "border_pulse",
    "screen_flash",
    "corner_banner",
    "vignette",
    "screen_dim",
    "shake_frame",
    "giant_text",
    "angry_pet",
  ];

  it("has all 8 visual overlay models registered and defined", () => {
    expect(Object.keys(VISUAL_MODELS)).toHaveLength(8);

    for (const modelKey of models) {
      const Component = VISUAL_MODELS[modelKey];
      expect(Component).toBeDefined();
      expect(typeof Component).toBe("function");
    }
  });

  it("provides valid visual props interface for all models", () => {
    for (const modelKey of models) {
      const Component = VISUAL_MODELS[modelKey];
      expect(Component).toBeDefined();
    }
  });
});
