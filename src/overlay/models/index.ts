import type { ComponentType } from "react";
import type { VisualModel, VisualModelProps } from "@/core/types/config";
import { BorderPulse } from "./BorderPulse";
import { ScreenFlash } from "./ScreenFlash";
import { CornerBanner } from "./CornerBanner";
import { Vignette } from "./Vignette";
import { ScreenDim } from "./ScreenDim";
import { ShakeFrame } from "./ShakeFrame";
import { GiantText } from "./GiantText";
import { AngryPet } from "./AngryPet";

export const VISUAL_MODELS: Record<VisualModel, ComponentType<VisualModelProps>> = {
  border_pulse: BorderPulse,
  screen_flash: ScreenFlash,
  corner_banner: CornerBanner,
  vignette: Vignette,
  screen_dim: ScreenDim,
  shake_frame: ShakeFrame,
  giant_text: GiantText,
  angry_pet: AngryPet,
};
