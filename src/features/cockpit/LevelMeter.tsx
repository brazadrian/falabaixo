import { useLiveStore } from "@/core/store/liveStore";
import { getDictionary } from "@/core/i18n";
import type { Dictionary } from "@/core/i18n/pt-BR";
import { formatDb } from "@/core/lib/level";

function bandLabel(level: number, t: Dictionary): string {
  if (level < 20) return t.meter.bandSilent;
  if (level < 40) return t.meter.bandWhisper;
  if (level < 60) return t.meter.bandNormal;
  if (level < 80) return t.meter.bandLoud;
  return t.meter.bandShouting;
}

function bandColor(level: number): string {
  if (level < 60) return "from-ok/80 to-ok";
  if (level < 80) return "from-warn/80 to-warn";
  return "from-danger/80 to-danger";
}

function bandText(level: number): string {
  if (level < 60) return "text-ok";
  if (level < 80) return "text-warn";
  return "text-danger";
}

export function LevelMeter() {
  const level = useLiveStore((s) => s.level);
  const peak = useLiveStore((s) => s.peak);
  const noiseFloor = useLiveStore((s) => s.noiseFloor);
  const t = getDictionary("pt-BR");
  const label = bandLabel(level, t);

  return (
    <div className="card p-5 transition-shadow">
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-faint">
            {t.meter.title}
          </span>
          <div className="mt-1 flex items-center gap-2">
            <span className={`text-base font-bold ${bandText(level)}`}>{label}</span>
            <span className="font-mono text-xs font-semibold text-muted">
              ({formatDb(level)})
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="tabular-nums text-4xl font-extrabold leading-none text-text">
            {level}
          </span>
          <span className="text-[10px] font-semibold text-faint">/ 100</span>
        </div>
      </div>

      <div
        role="meter"
        aria-valuenow={level}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${t.meter.title} ${level}, ${label}`}
        className="relative mt-4 h-3.5 w-full overflow-hidden rounded-full bg-bg ring-1 ring-inset ring-border/80 shadow-inner"
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-75 ease-out shadow-sm ${bandColor(level)}`}
          style={{ width: `${Math.min(Math.max(level, 0), 100)}%` }}
        />
        <div
          className="absolute top-0 h-full w-1 -translate-x-1/2 rounded-full bg-white shadow-md transition-all duration-150"
          style={{ left: `${Math.min(Math.max(peak, 0), 100)}%` }}
          aria-hidden
        />
      </div>

      <div className="mt-2.5 flex justify-between text-xs font-medium text-faint">
        <span className="tabular-nums">
          {t.meter.noiseFloor}: <strong className="text-muted">{Math.round(noiseFloor)} dBFS</strong>
        </span>
        <span className="tabular-nums">
          Pico: <strong className="text-muted">{Math.round(peak)}</strong>
        </span>
      </div>
    </div>
  );
}
