import { describe, it, expect } from "vitest";
import {
  levelToDb,
  dbToLevel,
  levelToSplEstimate,
  formatDb,
  levelBand,
  FLOOR_DB,
  CEIL_DB,
  THRESHOLD_PRESETS,
} from "./level";

describe("level math and conversions", () => {
  it("maps 0 level to FLOOR_DB (-60 dBFS)", () => {
    expect(levelToDb(0)).toBe(FLOOR_DB);
  });

  it("maps 100 level to CEIL_DB (-6 dBFS)", () => {
    expect(levelToDb(100)).toBe(CEIL_DB);
  });

  it("maps midpoint level to -33 dBFS", () => {
    expect(levelToDb(50)).toBe(-33);
  });

  it("converts db back to level symmetrically", () => {
    expect(dbToLevel(FLOOR_DB)).toBe(0);
    expect(dbToLevel(CEIL_DB)).toBe(100);
    expect(dbToLevel(-33)).toBe(50);
  });

  it("clamps dbToLevel outside bounds", () => {
    expect(dbToLevel(-100)).toBe(0);
    expect(dbToLevel(10)).toBe(100);
  });

  it("estimates realistic sound pressure in dB SPL", () => {
    expect(levelToSplEstimate(0)).toBe(35);
    expect(levelToSplEstimate(100)).toBe(90);
    expect(levelToSplEstimate(50)).toBe(63);
  });

  it("formats human-readable string with both units", () => {
    const formatted = formatDb(50);
    expect(formatted).toContain("dB SPL");
    expect(formatted).toContain("dBFS");
    expect(formatted).toContain("~63 dB SPL");
  });

  it("returns correct level band descriptors", () => {
    expect(levelBand(10).label).toBe("Silêncio");
    expect(levelBand(30).label).toBe("Sussurro");
    expect(levelBand(50).label).toBe("Conversa normal");
    expect(levelBand(70).label).toBe("Voz alta");
    expect(levelBand(90).label).toBe("Grito");
  });

  it("has valid threshold presets", () => {
    expect(THRESHOLD_PRESETS.length).toBeGreaterThanOrEqual(3);
    for (const preset of THRESHOLD_PRESETS) {
      expect(preset.warn).toBeLessThan(preset.critical);
      expect(preset.warn).toBeGreaterThanOrEqual(0);
      expect(preset.critical).toBeLessThanOrEqual(100);
    }
  });
});
