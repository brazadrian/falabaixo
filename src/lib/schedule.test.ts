import { describe, expect, it } from "vitest";
import { findActiveScheduleRule, resolveActiveProfileId } from "./schedule";
import type { AppConfig, ScheduleRule } from "../types/config";

function ruleAt(startTime: string, endTime: string, days: number[] = [0, 1, 2, 3, 4, 5, 6]): ScheduleRule {
  return {
    id: "r1",
    enabled: true,
    days: days as ScheduleRule["days"],
    startTime,
    endTime,
    profileId: "madrugada",
  };
}

function dateAt(dayOfWeek: number, hh: number, mm: number): Date {
  // 2026-01-04 é um domingo (dayOfWeek 0); soma dias para alcançar o dia desejado.
  const base = new Date(2026, 0, 4 + dayOfWeek, hh, mm, 0);
  return base;
}

describe("findActiveScheduleRule", () => {
  it("acha regra normal dentro do range no mesmo dia", () => {
    const rule = ruleAt("09:00", "17:00");
    expect(findActiveScheduleRule([rule], dateAt(2, 12, 0))).toBe(rule);
    expect(findActiveScheduleRule([rule], dateAt(2, 8, 0))).toBeNull();
  });

  it("cruza a meia-noite corretamente (23:00-07:00)", () => {
    const rule = ruleAt("23:00", "07:00");
    // 23:30 do próprio dia: dentro.
    expect(findActiveScheduleRule([rule], dateAt(3, 23, 30))).toBe(rule);
    // 03:00 do dia seguinte: ainda dentro, mesmo com o dia da semana diferente.
    expect(findActiveScheduleRule([rule], dateAt(4, 3, 0))).toBe(rule);
    // 12:00: fora.
    expect(findActiveScheduleRule([rule], dateAt(3, 12, 0))).toBeNull();
  });

  it("respeita os dias configurados", () => {
    const rule = ruleAt("09:00", "17:00", [1, 2, 3, 4, 5]); // seg-sex
    expect(findActiveScheduleRule([rule], dateAt(0, 12, 0))).toBeNull(); // domingo
    expect(findActiveScheduleRule([rule], dateAt(2, 12, 0))).toBe(rule); // terça
  });
});

describe("resolveActiveProfileId", () => {
  const baseConfig = {
    activeProfileId: "dia",
    schedule: {
      enabled: true,
      outsideSchedule: "pause" as const,
      rules: [ruleAt("00:00", "07:00")],
    },
  } as AppConfig;

  it("usa o perfil da regra ativa", () => {
    expect(resolveActiveProfileId(baseConfig, dateAt(1, 3, 0))).toBe("madrugada");
  });

  it("retorna null fora da agenda quando outsideSchedule=pause", () => {
    expect(resolveActiveProfileId(baseConfig, dateAt(1, 12, 0))).toBeNull();
  });

  it("mantém o perfil ativo fora da agenda quando outsideSchedule=keep", () => {
    const cfg = { ...baseConfig, schedule: { ...baseConfig.schedule, outsideSchedule: "keep" as const } };
    expect(resolveActiveProfileId(cfg, dateAt(1, 12, 0))).toBe("dia");
  });
});
