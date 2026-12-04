import { describe, expect, it } from "vitest";
import { emptyClaim, emptyFlight } from "./defaults";
import { buildEvidence, evidenceProgress } from "./evidence";
import { assessEligibility } from "./eligibility";
import type { FlightInput } from "./types";
import { canOpenStep, validateFlight } from "./validation";

const flight: FlightInput = {
  ...emptyFlight(),
  flightNumber: "NW 452",
  date: "2026-09-28",
  route: "Paris CDG → New York JFK",
  airline: "Northwind Air",
  departure: "france",
  arrival: "other_non_eu",
  carrier: "eu",
  distance: "over_3500",
  reservationConfirmed: "yes",
  checkedInOnTime: "yes",
  disruption: "Delayed",
  cause: "unknown",
  arrivalDelayText: "4h 35m",
};

describe("evidence and navigation guards", () => {
  it("does not pre-check evidence and changes the list with claim status", () => {
    const eligibility = assessEligibility(flight, "2026-12-03");
    const initial = buildEvidence(flight, emptyClaim(), eligibility);
    expect(evidenceProgress(initial, {}).ready).toBe(0);
    expect(initial.map((item) => item.id)).not.toContain("decision_record");
    const rejected = buildEvidence(
      flight,
      { ...emptyClaim(), status: "rejected", rejectionReason: "other" },
      eligibility,
    );
    expect(rejected.map((item) => item.id)).toContain("decision_record");
    const kept = { booking: true, decision_record: true };
    expect(evidenceProgress(initial, kept).ready).toBe(1);
    expect(evidenceProgress(rejected, kept).ready).toBe(2);
  });

  it("blocks forward movement until the required answers exist", () => {
    expect(Object.keys(validateFlight(emptyFlight(), "2026-12-03")).length).toBeGreaterThan(0);
    expect(canOpenStep(1, emptyFlight(), emptyClaim(), "2026-12-03")).toBe(false);
    expect(canOpenStep(2, flight, emptyClaim(), "2026-12-03")).toBe(true);
    expect(canOpenStep(3, flight, emptyClaim(), "2026-12-03")).toBe(false);
    expect(
      canOpenStep(3, flight, { ...emptyClaim(), status: "not-yet" }, "2026-12-03"),
    ).toBe(true);
    expect(validateFlight({ ...flight, date: "2026-12-04" }, "2026-12-03").date).toMatch(/future/i);
  });
});
