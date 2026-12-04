import { describe, expect, it } from "vitest";
import { calculateArrivalDelay, parseDelay } from "./delayParser";

describe("parseDelay", () => {
  it("parses unambiguous durations", () => {
    expect(parseDelay("4h 30m")).toMatchObject({ ok: true, minutes: 270 });
    expect(parseDelay("4h30m")).toMatchObject({ ok: true, minutes: 270 });
    expect(parseDelay("4 hours 30 minutes")).toMatchObject({ ok: true, minutes: 270 });
    expect(parseDelay("270 minutes")).toMatchObject({ ok: true, minutes: 270 });
    expect(parseDelay("3h")).toMatchObject({ ok: true, minutes: 180 });
    expect(parseDelay("90m")).toMatchObject({ ok: true, minutes: 90 });
    expect(parseDelay("4.5 hours")).toMatchObject({ ok: true, minutes: 270 });
  });

  it("refuses ambiguous or empty input instead of inventing a delay", () => {
    expect(parseDelay("")).toMatchObject({ ok: false, reason: "empty" });
    expect(parseDelay("4:30").ok).toBe(false);
    expect(parseDelay("4.30").ok).toBe(false);
    expect(parseDelay("about 4 hours").ok).toBe(false);
    expect(parseDelay("4").ok).toBe(false);
    expect(parseDelay("4h 30m 10s").ok).toBe(false);
  });
});

describe("calculateArrivalDelay", () => {
  it("calculates the entered times, including midnight rollover", () => {
    expect(calculateArrivalDelay("2026-09-28T16:30", "2026-09-28T21:05")).toMatchObject({
      ok: true,
      minutes: 275,
      text: "4h 35m",
    });
    expect(calculateArrivalDelay("2026-09-28T23:30", "2026-09-29T01:00")).toMatchObject({
      ok: true,
      minutes: 90,
    });
  });

  it("does not guess when the actual arrival is earlier", () => {
    const result = calculateArrivalDelay("2026-09-28T21:00", "2026-09-28T16:30");
    expect(result).toMatchObject({ ok: false, reason: "negative" });
  });
});
