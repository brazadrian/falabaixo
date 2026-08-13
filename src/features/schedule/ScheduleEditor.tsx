import { useConfigStore } from "@/core/store/configStore";
import { getDictionary } from "@/core/i18n";

export function ScheduleEditor() {
  const config = useConfigStore((s) => s.config);
  const patch = useConfigStore((s) => s.patch);
  const t = getDictionary("pt-BR");
  if (!config) return null;
  const { schedule } = config;

  function updateRule(id: string, field: "startTime" | "endTime", value: string) {
    const rules = schedule.rules.map((r) => (r.id === id ? { ...r, [field]: value } : r));
    patch({ schedule: { rules } });
  }

  function toggleDay(id: string, day: number) {
    const rule = schedule.rules.find((r) => r.id === id);
    if (!rule) return;
    const days = rule.days.includes(day as never)
      ? rule.days.filter((d) => d !== day)
      : [...rule.days, day].sort();
    const rules = schedule.rules.map((r) => (r.id === id ? { ...r, days } : r));
    patch({ schedule: { rules: rules as never } });
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="accent-accent"
          checked={schedule.enabled}
          onChange={(e) => patch({ schedule: { enabled: e.target.checked } })}
        />
        {t.schedule.enabled}
      </label>

      {schedule.rules.map((rule) => (
        <div key={rule.id} className="rounded-xl2 border border-border bg-elevated/40 p-3">
          <div className="flex items-center gap-2 text-sm">
            <input
              type="time"
              value={rule.startTime}
              onChange={(e) => updateRule(rule.id, "startTime", e.target.value)}
              className="input"
            />
            <span className="text-muted">até</span>
            <input
              type="time"
              value={rule.endTime}
              onChange={(e) => updateRule(rule.id, "endTime", e.target.value)}
              className="input"
            />
          </div>
          <div className="mt-2 flex gap-1">
            {t.schedule.days.map((label, day) => (
              <button
                key={day}
                onClick={() => toggleDay(rule.id, day)}
                className={`h-7 w-9 rounded-lg text-xs transition-colors ${
                  rule.days.includes(day as never)
                    ? "bg-accent/20 font-medium text-accent ring-1 ring-inset ring-accent/40"
                    : "bg-bg text-faint hover:text-text"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="outside-schedule"
            checked={schedule.outsideSchedule === "pause"}
            onChange={() => patch({ schedule: { outsideSchedule: "pause" } })}
          />
          {t.schedule.outsideSchedulePause}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="outside-schedule"
            checked={schedule.outsideSchedule === "keep"}
            onChange={() => patch({ schedule: { outsideSchedule: "keep" } })}
          />
          {t.schedule.outsideScheduleKeep}
        </label>
      </div>
    </div>
  );
}
