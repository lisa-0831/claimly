import { describe, expect, it } from "vitest";
import { emptyFlight } from "./defaults";
import { addCalendarMonths, twoCalendarMonthsComplete } from "./dates";
import { assessEligibility } from "./eligibility";
import type { FlightInput } from "./types";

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
    arrivalDelayText: "4h 35m",
    ...overrides,
  };
}

describe("delay compensation boundaries", () => {
  it("treats an EU departure delayed at least 3 hours as potentially eligible", () => {
    const result = assessEligibility(flight({ arrivalDelayText: "3h", distance: "up_to_1500", arrival: "other_eu" }), TODAY);
    expect(result.status).toBe("potentially_eligible");
    expect(result.compensation?.amountEur).toBe(250);
  });

  it("pays €250 at exactly 3 hours and nothing at 2 hours 59 minutes", () => {
    expect(assessEligibility(flight({ arrivalDelayText: "2h 59m", distance: "up_to_1500" }), TODAY).compensation).toBeNull();
    expect(assessEligibility(flight({ arrivalDelayText: "2h 59m", distance: "up_to_1500" }), TODAY).status).toBe("unlikely_eligible");
    expect(assessEligibility(flight({ arrivalDelayText: "3h", distance: "up_to_1500" }), TODAY).compensation?.amountEur).toBe(250);
  });

  it("uses €400 for medium-haul and for intra-EU flights over 3,500 km", () => {
    expect(
      assessEligibility(
        flight({ arrivalDelayText: "3h", distance: "between_1500_and_3500", arrival: "other_non_eu" }),
        TODAY,
      ).compensation?.amountEur,
    ).toBe(400);
    const intraLong = assessEligibility(
      flight({
        arrivalDelayText: "5h",
        distance: "over_3500",
        departure: "france",
        arrival: "other_eu",
        route: "Paris CDG → Saint-Denis RUN",
      }),
      TODAY,
    );
    expect(intraLong.compensation?.amountEur).toBe(400);
    expect(intraLong.compensation?.reduced).toBe(false);
  });

  it("halves only non-intra-EU long-haul delays before 4 hours", () => {
    const reduced = assessEligibility(flight({ arrivalDelayText: "3h" }), TODAY).compensation;
    expect(reduced).toMatchObject({ amountEur: 300, reduced: true });
    expect(reduced?.explanation).toMatch(/halves it to €300/);
    expect(reduced?.explanation).toMatch(/not a separate distance category/);
    expect(assessEligibility(flight({ arrivalDelayText: "3h 59m" }), TODAY).compensation?.amountEur).toBe(300);
    expect(assessEligibility(flight({ arrivalDelayText: "4h" }), TODAY).compensation).toMatchObject({
      amountEur: 600,
      reduced: false,
    });
    expect(
      assessEligibility(flight({ arrivalDelayText: "3h", distance: "up_to_1500" }), TODAY).compensation?.amountEur,
    ).toBe(250);
    expect(
      assessEligibility(flight({ arrivalDelayText: "2h 30m" }), TODAY).status,
    ).toBe("unlikely_eligible");
    expect(assessEligibility(flight({ arrivalDelayText: "2h 30m" }), TODAY).compensation).toBeNull();
  });

  it("does not show €600 when the distance is unknown", () => {
    const result = assessEligibility(flight({ distance: "unknown", arrivalDelayText: "5h" }), TODAY);
    expect(result.status).toBe("more_information_needed");
    expect(result.compensation).toBeNull();
  });

  it("keeps an unknown cause and a claimed extraordinary circumstance conditional", () => {
    const unknown = assessEligibility(flight({ cause: "unknown", arrivalDelayText: "4h" }), TODAY);
    expect(unknown.status).toBe("potentially_eligible");
    expect(unknown.compensation?.amountEur).toBe(600);
    const claimed = assessEligibility(flight({ cause: "extraordinary_claimed", arrivalDelayText: "4h" }), TODAY);
    expect(claimed.status).toBe("potentially_eligible");
    expect(claimed.exceptions.join(" ")).toMatch(/not treated as proved/i);
  });

  it("does not infer carrier scope when the departure is already in the EU", () => {
    const result = assessEligibility(flight({ carrier: "unknown", arrivalDelayText: "4h" }), TODAY);
    expect(result.status).toBe("potentially_eligible");
    expect(result.compensation?.amountEur).toBe(600);
  });
});

describe("scope combinations", () => {
  it("covers a non-EU departure into the EU on an EU carrier and excludes other carriers", () => {
    const covered = assessEligibility(
      flight({
        departure: "other_non_eu",
        arrival: "france",
        carrier: "eu",
        route: "New York JFK → Paris CDG",
        arrivalDelayText: "4h",
      }),
      TODAY,
    );
    expect(covered.status).toBe("potentially_eligible");
    expect(covered.compensation?.amountEur).toBe(600);
    const excluded = assessEligibility(
      flight({
        departure: "other_non_eu",
        arrival: "france",
        carrier: "other",
        arrivalDelayText: "5h",
      }),
      TODAY,
    );
    expect(excluded.status).toBe("outside_eu261_scope");
    expect(excluded.compensation).toBeNull();
  });

  it("excludes a non-EU to non-EU routing", () => {
    const result = assessEligibility(
      flight({ departure: "other_non_eu", arrival: "other_non_eu", carrier: "eu", arrivalDelayText: "6h" }),
      TODAY,
    );
    expect(result.status).toBe("outside_eu261_scope");
  });

  it("asks for the carrier when a non-EU departure arrives in the EU", () => {
    const result = assessEligibility(
      flight({ departure: "other_non_eu", arrival: "france", carrier: "unknown", arrivalDelayText: "4h" }),
      TODAY,
    );
    expect(result.status).toBe("more_information_needed");
    expect(result.compensation).toBeNull();
  });

  it("does not assess Iceland, Norway, or Switzerland departures as EU261", () => {
    const result = assessEligibility(flight({ departure: "eea_switzerland", arrival: "france" }), TODAY);
    expect(result.status).toBe("outside_supported_scope");
    expect(result.compensation).toBeNull();
  });
});

describe("cancellation, denied boarding, and missed connections", () => {
  it("withholds compensation when cancellation notice was at least 14 days", () => {
    const result = assessEligibility(
      flight({ disruption: "Cancelled", cancellationNotice: "at_least_14_days", distance: "unknown" }),
      TODAY,
    );
    expect(result.status).toBe("unlikely_eligible");
    expect(result.compensation).toBeNull();
  });

  it("applies the Article 5 and Article 7(2) boundaries", () => {
    const exempt = assessEligibility(
      flight({
        disruption: "Cancelled",
        cancellationNotice: "less_than_7_days",
        rerouteStatus: "offered",
        rerouteEarlyText: "1h",
        rerouteArrivalText: "1h 59m",
        distance: "up_to_1500",
        arrival: "other_eu",
      }),
      TODAY,
    );
    expect(exempt.status).toBe("unlikely_eligible");

    const halved = assessEligibility(
      flight({
        disruption: "Cancelled",
        cancellationNotice: "less_than_7_days",
        rerouteStatus: "offered",
        rerouteEarlyText: "1h",
        rerouteArrivalText: "2h",
        distance: "up_to_1500",
        arrival: "other_eu",
        cause: "unknown",
      }),
      TODAY,
    );
    expect(halved.status).toBe("potentially_eligible");
    expect(halved.compensation?.amountEur).toBe(125);

    const longFull = assessEligibility(
      flight({
        disruption: "Cancelled",
        cancellationNotice: "less_than_7_days",
        rerouteStatus: "offered",
        rerouteDidNotDepartEarlier: true,
        rerouteArrivalText: "4h 1m",
        cause: "airline_operational",
      }),
      TODAY,
    );
    expect(longFull.compensation?.amountEur).toBe(600);

    const longHalf = assessEligibility(
      flight({
        disruption: "Cancelled",
        cancellationNotice: "from_7_to_13_days",
        rerouteStatus: "offered",
        rerouteEarlyText: "3h",
        rerouteArrivalText: "4h",
        cause: "unknown",
      }),
      TODAY,
    );
    expect(longHalf.compensation?.amountEur).toBe(300);
  });

  it("assesses involuntary denied boarding and stops for volunteers", () => {
    const involuntary = assessEligibility(
      flight({
        disruption: "Denied boarding",
        deniedBoarding: "involuntary",
        reasonableGrounds: "no",
        distance: "up_to_1500",
        arrival: "other_eu",
        cause: "airline_operational",
      }),
      TODAY,
    );
    expect(involuntary.compensation?.amountEur).toBe(250);
    const volunteer = assessEligibility(
      flight({ disruption: "Denied boarding", deniedBoarding: "voluntary", distance: "over_3500" }),
      TODAY,
    );
    expect(volunteer.status).toBe("unlikely_eligible");
    expect(volunteer.compensation).toBeNull();
    expect(
      assessEligibility(
        flight({ disruption: "Denied boarding", deniedBoarding: "unknown" }),
        TODAY,
      ).status,
    ).toBe("more_information_needed");
  });

  it("supports a single-booking missed connection and refuses separate tickets", () => {
    const under = assessEligibility(
      flight({ disruption: "Missed connection", connectionBooking: "single", arrivalDelayText: "2h 59m" }),
      TODAY,
    );
    expect(under.status).toBe("unlikely_eligible");
    expect(under.compensation).toBeNull();
    const exact = assessEligibility(
      flight({ disruption: "Missed connection", connectionBooking: "single", arrivalDelayText: "3h" }),
      TODAY,
    );
    expect(exact.status).toBe("potentially_eligible");
    expect(exact.compensation).toMatchObject({ amountEur: 300, reduced: true });
    expect(exact.sourceIds).toContain("folkerts");
    const single = assessEligibility(
      flight({ disruption: "Missed connection", connectionBooking: "single", arrivalDelayText: "3h 1m" }),
      TODAY,
    );
    expect(single.status).toBe("potentially_eligible");
    expect(single.compensation).toMatchObject({ amountEur: 300, reduced: true });
    const separate = assessEligibility(
      flight({ disruption: "Missed connection", connectionBooking: "separate", arrivalDelayText: "8h" }),
      TODAY,
    );
    expect(separate.status).toBe("outside_supported_scope");
    expect(separate.compensation).toBeNull();
  });
});

describe("dates and passenger conditions", () => {
  it("rejects future and impossible dates", () => {
    expect(assessEligibility(flight({ date: "2026-12-04" }), TODAY).status).toBe("more_information_needed");
    expect(assessEligibility(flight({ date: "2026-02-31" }), TODAY).compensation).toBeNull();
  });

  it("keeps 22 October 2027 on the current rules and stops on 23 October 2027", () => {
    const before = assessEligibility(flight({ date: "2027-10-22", arrivalDelayText: "4h" }), "2027-10-22");
    expect(before.status).toBe("potentially_eligible");
    expect(before.compensation?.amountEur).toBe(600);
    const onDate = assessEligibility(flight({ date: "2027-10-23", arrivalDelayText: "4h" }), "2027-10-23");
    expect(onDate.status).toBe("outside_supported_scope");
    expect(onDate.compensation).toBeNull();
    expect(onDate.reasons.join(" ")).toMatch(/23 October 2027/);
    expect(onDate.reasons.join(" ")).toMatch(/2026\/2202/);
  });

  it("requires a confirmed reservation and timely check-in for a delay", () => {
    expect(assessEligibility(flight({ reservationConfirmed: "no" }), TODAY).status).toBe("unlikely_eligible");
    expect(assessEligibility(flight({ checkedInOnTime: "no" }), TODAY).status).toBe("unlikely_eligible");
  });
});

describe("calendar months", () => {
  it("does not treat two calendar months as 60 days", () => {
    expect(addCalendarMonths("2026-01-31", 2)).toBe("2026-03-31");
    expect(twoCalendarMonthsComplete("2026-01-31", "2026-03-30")).toBe(false);
    expect(twoCalendarMonthsComplete("2026-01-31", "2026-03-31")).toBe(true);
    expect(addCalendarMonths("2026-10-03", 2)).toBe("2026-12-03");
    expect(twoCalendarMonthsComplete("2026-10-03", "2026-12-02")).toBe(false);
    expect(twoCalendarMonthsComplete("2026-10-03", "2026-12-03")).toBe(true);
  });
});
