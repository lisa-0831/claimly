import { describe, expect, it } from "vitest";
import { findDemo } from "../data/demoScenarios";
import { emptyClaim } from "./defaults";
import { assessEligibility } from "./eligibility";
import { buildNextSteps } from "./nextSteps";
import type { ClaimState, FlightInput } from "./types";
import { emptyFlight } from "./defaults";

const TODAY = "2026-12-03";

function flight(overrides: Partial<FlightInput> = {}): FlightInput {
  return {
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
    arrivalDelayText: "4h",
    ...overrides,
  };
}

function claim(overrides: Partial<ClaimState> = {}): ClaimState {
  return { ...emptyClaim(), status: "not-yet", ...overrides };
}

function planFor(flightOverrides: Partial<FlightInput>, claimOverrides: Partial<ClaimState>, today = TODAY) {
  const details = flight(flightOverrides);
  const eligibility = assessEligibility(details, today);
  return buildNextSteps(details, claim(claimOverrides), eligibility, today);
}

describe("next steps", () => {
  it("tells a passenger who has not written yet to contact the airline, not the DGAC", () => {
    const plan = planFor({}, { status: "not-yet" });
    expect(plan.letter).toBe("initial-claim");
    expect(plan.dgac.recommended).toBe(false);
    expect(plan.dgac.formUrl).toBeNull();
    expect(JSON.stringify(plan.actions)).not.toMatch(/signalement/);
    expect(plan.actions[0]?.title).toMatch(/airline/i);
  });

  it("distinguishes two calendar months from a shorter wait", () => {
    const before = planFor({}, { status: "waiting", submissionDate: "2026-10-03" }, "2026-12-02");
    expect(before.dgac.recommended).toBe(false);
    expect(before.dgac.thresholdIso).toBe("2026-12-03");
    expect(before.letter).toBe("follow-up");
    const exact = planFor({}, { status: "waiting", submissionDate: "2026-10-03" }, "2026-12-03");
    expect(exact.dgac.recommended).toBe(true);
    expect(exact.dgac.formUrl).toMatch(/signalement/);
    const past = planFor({}, { status: "waiting", submissionDate: "2026-01-15" });
    expect(past.dgac.recommended).toBe(true);
  });

  it("does not use a 60-day threshold for the January 31 boundary", () => {
    const flightDate = flight({ date: "2026-01-20" });
    const eligibility = assessEligibility(flightDate, "2026-03-31");
    const onAnniversary = buildNextSteps(
      flightDate,
      claim({ status: "waiting", submissionDate: "2026-01-31" }),
      eligibility,
      "2026-03-31",
    );
    const dayBefore = buildNextSteps(
      flightDate,
      claim({ status: "waiting", submissionDate: "2026-01-31" }),
      eligibility,
      "2026-03-30",
    );
    expect(dayBefore.dgac.recommended).toBe(false);
    expect(onAnniversary.dgac.recommended).toBe(true);
  });

  it("cannot recommend the DGAC without a submission date or French competence", () => {
    const unknownDate = planFor({}, { status: "waiting", submissionDateUnknown: true });
    expect(unknownDate.dgac.recommended).toBe(false);
    expect(unknownDate.dgac.explanation).toMatch(/submission date|date you wrote/i);
    const spain = planFor(
      { departure: "other_eu", arrival: "other_eu", route: "Madrid MAD → Rome FCO", distance: "between_1500_and_3500" },
      { status: "waiting", submissionDate: "2026-01-15" },
    );
    expect(spain.dgac.recommended).toBe(false);
    expect(spain.dgac.formUrl).toBeNull();
  });

  it("uses reconsideration for a rejection and does not make the DGAC the automatic step", () => {
    const plan = planFor({}, {
      status: "rejected",
      submissionDate: "2026-01-15",
      rejectionReason: "extraordinary_circumstances",
    });
    expect(plan.letter).toBe("reconsideration");
    expect(plan.dgac.recommended).toBe(false);
    expect(plan.dgac.mentioned).toBe(true);
    expect(plan.actions[0]?.title).toMatch(/reconsider/i);
    expect(plan.mediation?.href).toMatch(/mtv\.travel/);
  });

  it("keeps a voucher conditional and does not demand another payment by default", () => {
    const plan = planFor({}, { status: "voucher", voucherChoice: "not_decided" });
    expect(plan.letter).toBe("voucher-clarification");
    expect(plan.dgac.recommended).toBe(false);
    expect(plan.summary).not.toMatch(/guaranteed/i);
  });

  it("does not generate a compensation letter when the assessment is not positive", () => {
    const plan = planFor({ arrivalDelayText: "90m" }, { status: "not-yet" });
    expect(plan.letter).toBeNull();
    expect(JSON.stringify(plan.actions)).not.toMatch(/signalement/);
  });

  it("keeps the 4 December 2026 waiting demo inside two calendar months, then drops the amount at 2h 30m", () => {
    const demo = findDemo("cdg-jfk-waiting");
    expect(demo?.flight.flightNumber).toBe("NW 452");
    expect(demo?.flight.date).toBe("2026-09-28");
    expect(demo?.claim.submissionDate).toBe("2026-10-22");
    const eligibility = assessEligibility(demo!.flight, "2026-12-04");
    expect(eligibility.status).toBe("potentially_eligible");
    expect(eligibility.compensation).toMatchObject({ amountEur: 600, reduced: false });
    const plan = buildNextSteps(demo!.flight, demo!.claim, eligibility, "2026-12-04");
    expect(plan.letter).toBe("follow-up");
    expect(plan.dgac.recommended).toBe(false);
    expect(plan.dgac.formUrl).toBeNull();
    expect(plan.dgac.thresholdIso).toBe("2026-12-22");

    const shortened = { ...demo!.flight, arrivalDelayText: "2h 30m" };
    const shorter = assessEligibility(shortened, "2026-12-04");
    expect(shorter.status).toBe("unlikely_eligible");
    expect(shorter.compensation).toBeNull();
    const shorterPlan = buildNextSteps(shortened, demo!.claim, shorter, "2026-12-04");
    expect(shorterPlan.letter).toBeNull();
    expect(shorterPlan.dgac.recommended).toBe(false);
    expect(shorterPlan.dgac.formUrl).toBeNull();
  });
});
