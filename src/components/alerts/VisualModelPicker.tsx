import { VISUAL_MODELS } from "../../overlay/models";
import type { VisualModel } from "../../types/config";
import { getDictionary } from "../../i18n";
import { Check } from "lucide-react";

interface Props {
  value: VisualModel;
  onChange: (model: VisualModel) => void;
}

export function VisualModelPicker({ value, onChange }: Props) {
  const t = getDictionary("pt-BR");

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {(Object.keys(VISUAL_MODELS) as VisualModel[]).map((model) => {
        const Model = VISUAL_MODELS[model];
        const selected = model === value;
        const label = t.visualModels[model] ?? model;
        return (
          <button
            key={model}
            type="button"
            onClick={() => onChange(model)}
            className={`group relative aspect-[16/10] w-full overflow-hidden rounded-xl border bg-elevated/40 text-left transition-all ${
              selected
                ? "border-accent ring-2 ring-accent/60 shadow-md shadow-accent/10"
                : "border-border/80 hover:border-borderStrong hover:shadow-sm"
            }`}
            title={label}
          >
            <div className="relative h-full w-full overflow-hidden bg-bg/80 transition-transform duration-200 group-hover:scale-[1.02]">
              <Model intensity={3} escalation={0} color="#F85149" reducedMotion={false} preview />
            </div>

            {selected && (
              <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[#0F1113] shadow-sm">
                <Check size={12} strokeWidth={3} />
              </span>
            )}

            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 via-black/60 to-transparent px-2.5 pb-2 pt-5">
              <span className="truncate text-xs font-semibold text-white">
                {label}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
