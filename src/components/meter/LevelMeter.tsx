import { useLiveStore } from "../../store/liveStore";
import { getDictionary } from "../../i18n";

function bandLabel(level: number): string {
  if (level < 20) return "Silencioso";
  if (level < 40) return "Sussurro";
  if (level < 60) return "Conversa normal";
  if (level < 80) return "Alto";
  return "Gritando";
}

function bandColor(level: number): string {
  if (level < 60) return "bg-ok";
  if (level < 80) return "bg-warn";
  return "bg-danger";
}

export function LevelMeter() {
  const level = useLiveStore((s) => s.level);
  const peak = useLiveStore((s) => s.peak);
  const noiseFloor = useLiveStore((s) => s.noiseFloor);
  const t = getDictionary("pt-BR");

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted">{t.meter.title.toUpperCase()}</span>
        <span className="tabular-nums text-2xl font-semibold">{level}</span>
      </div>

      <div
        role="meter"
        aria-valuenow={level}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`Nível ${level}, ${bandLabel(level)}`}
        className="relative mt-3 h-4 w-full overflow-hidden rounded-full bg-bg"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${bandColor(level)}`}
          style={{ width: `${level}%` }}
        />
        <div
          className="absolute top-0 h-full w-0.5 bg-text/60"
          style={{ left: `${peak}%` }}
        />
      </div>

      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>{bandLabel(level)}</span>
        <span>
          {t.meter.noiseFloor}: {Math.round(noiseFloor)}
        </span>
      </div>
    </div>
  );
}
