import type { AppConfig, ScheduleRule } from "../types/config";

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** true se `nowMinutes` (0-1439) cai dentro de [start,end), suportando faixas
 * que cruzam a meia-noite (ex: 23:00-07:00). */
function isWithinRange(nowMinutes: number, startMinutes: number, endMinutes: number): boolean {
  if (startMinutes === endMinutes) return true; // faixa de 24h
  if (startMinutes < endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  }
  return nowMinutes >= startMinutes || nowMinutes < endMinutes;
}

/** Encontra a regra de agenda ativa para `now`, ou null se nenhuma bater
 * (GOAL §9: ScheduleRule, "endTime pode cruzar meia-noite"). */
export function findActiveScheduleRule(rules: ScheduleRule[], now: Date): ScheduleRule | null {
  const day = now.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (!rule.days.includes(day)) {
      // Para faixas que cruzam a meia-noite, o dia relevante para o início
      // é o dia anterior — checa isso também.
      const startMinutes = timeToMinutes(rule.startTime);
      const endMinutes = timeToMinutes(rule.endTime);
      if (startMinutes > endMinutes) {
        const prevDay = ((day + 6) % 7) as typeof day;
        if (rule.days.includes(prevDay) && nowMinutes < endMinutes) {
          return rule;
        }
      }
      continue;
    }
    const startMinutes = timeToMinutes(rule.startTime);
    const endMinutes = timeToMinutes(rule.endTime);
    if (isWithinRange(nowMinutes, startMinutes, endMinutes)) {
      return rule;
    }
  }
  return null;
}

/** Resolve qual perfil deve estar ativo agora, dado o config e a agenda. */
export function resolveActiveProfileId(config: AppConfig, now: Date): string | null {
  if (!config.schedule.enabled) {
    return config.activeProfileId;
  }
  const rule = findActiveScheduleRule(config.schedule.rules, now);
  if (rule) {
    return rule.profileId;
  }
  return config.schedule.outsideSchedule === "keep" ? config.activeProfileId : null;
}
