import { emptyClaim, emptyFlight } from "../domain/defaults";
import type { ClaimState, EvidenceId, FlightInput } from "../domain/types";

export type DemoScenario = {
  id: string;
  label: string;
  description: string;
  flight: FlightInput;
  claim: ClaimState;
  evidenceChecks: Partial<Record<EvidenceId, boolean>>;
};

function demoFlight(overrides: Partial<FlightInput>): FlightInput {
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

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "cdg-jfk-waiting",
    label: "Fictional · CDG → JFK, long delay, waiting",
    description:
      "Not a real flight. Paris CDG to New York JFK, 4h 35m late, claim submitted 22 October 2026, about six weeks before a 4 December 2026 demo. Booking confirmation and boarding pass start checked.",
    flight: demoFlight({}),
    claim: {
      ...emptyClaim(),
      status: "waiting",
      submissionDate: "2026-10-22",
    },
    evidenceChecks: { booking: true, boarding_pass: true },
  },
  {
    id: "cdg-jfk-dgac-ready",
    label: "Fictional · CDG → JFK, two-month wait complete",
    description:
      "Not a real flight. The flight is 10 January 2026 and the airline was contacted on 15 January 2026. Two calendar months were complete on 15 March 2026.",
    flight: demoFlight({ flightNumber: "NW 118", date: "2026-01-10" }),
    claim: {
      ...emptyClaim(),
      status: "waiting",
      submissionDate: "2026-01-15",
    },
    evidenceChecks: {},
  },
  {
    id: "ory-lis-short",
    label: "Fictional · ORY → LIS, 90-minute delay",
    description:
      "Not a real flight. Paris Orly to Lisbon, intra-EU, 1,500 km or less, arrival delay 90 minutes.",
    flight: demoFlight({
      flightNumber: "NW 220",
      date: "2026-11-02",
      route: "Paris ORY → Lisbon LIS",
      arrival: "other_eu",
      distance: "up_to_1500",
      arrivalDelayText: "90m",
    }),
    claim: emptyClaim(),
    evidenceChecks: {},
  },
  {
    id: "jfk-cdg-outside",
    label: "Fictional · JFK → CDG, non-EU carrier",
    description:
      "Not a real flight. New York to Paris on a carrier licensed outside the EU. Used to show a routing outside Article 3.",
    flight: demoFlight({
      flightNumber: "OA 880",
      date: "2026-08-01",
      route: "New York JFK → Paris CDG",
      airline: "Oceanic Air",
      departure: "other_non_eu",
      arrival: "france",
      carrier: "other",
      arrivalDelayText: "5h",
    }),
    claim: emptyClaim(),
    evidenceChecks: {},
  },
];

export function findDemo(id: string): DemoScenario | undefined {
  return DEMO_SCENARIOS.find((scenario) => scenario.id === id);
}
