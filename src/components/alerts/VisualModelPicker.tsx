import { VISUAL_MODELS } from "../../overlay/models";
import type { VisualModel } from "../../types/config";
import { getDictionary } from "../../i18n";

interface Props {
  value: VisualModel;
  onChange: (model: VisualModel) => void;
}

export function VisualModelPicker({ value, onChange }: Props) {
  const t = getDictionary("pt-BR");

  return (
    <div className="grid grid-cols-4 gap-2">
      {(Object.keys(VISUAL_MODELS) as VisualModel[]).map((model) => {
        const Model = VISUAL_MODELS[model];
        const selected = model === value;
        const label = t.visualModels[model];
        return (
          <button
            key={model}
            onClick={() => onChange(model)}
            className={`relative h-[90px] w-[160px] overflow-hidden rounded-md border bg-bg text-left ${
              selected ? "border-ok" : "border-border"
            }`}
            title={label}
          >
            <div className="relative h-full w-full">
              <Model intensity={3} escalation={0} color="#F85149" reducedMotion={false} preview />
            </div>
            <span className="absolute bottom-0 left-0 right-0 truncate bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
