import type { VisualModelProps } from "../../types/config";
import { MAX_OPACITY } from "../../constants";

export function Vignette({ intensity, color, preview }: VisualModelProps) {
  const opacity = Math.min(0.2 + intensity * 0.09, MAX_OPACITY);
  const radius = preview ? "20%" : "45%";

  return (
    <div
      className="pointer-events-none fixed inset-0"
      style={{
        background: `radial-gradient(ellipse at center, transparent ${radius}, ${color} 150%)`,
        opacity,
      }}
    />
  );
}
