import { isIsoDate, REVISED_RULES_APPLY_ON } from "./dates";
import { parseDelay } from "./delayParser";
import type {
  AssessmentStatus,
  CompensationEstimate,
  DistanceCategory,
  EligibilityResult,
  FlightInput,
  Jurisdiction,
  RuleReference,
} from "./types";

const CARE_NOT_INFERRED =
  "Fixed compensation is separate from care and assistance. Meals, two communications, and a hotel if an overnight stay is necessary depend on the departure delay in Article 6 (2, 3, or 4 hours by distance), not on the arrival delay used for compensation. This check does not treat the arrival delay as the departure delay. A departure delay of at least 5 hours can also open a choice of reimbursement under Articles 6 and 8; that choice is not calculated here.";

const CARE_WHILE_WAITING =
  "Care and assistance under Article 9 can apply while you wait, including meals and, if an overnight stay is necessary, a hotel and transport to it. That is separate from any fixed compensation, and it is not decided by the arrival-delay figure.";

const EXTRAORDINARY_EXCEPTION =
  "Compensation is not payable if the airline proves extraordinary circumstances that could not have been avoided even if all reasonable measures were taken. A statement by the airline is not that proof.";

type Scope = "in" | "out" | "need" | "unsupported";

type BuildInput = {
  status: AssessmentStatus;
  reasons: string[];
  missing?: string[];
  exceptions?: string[];
  rules?: RuleReference[];
  sourceIds?: string[];
  compensation?: CompensationEstimate | null;
  care?: string;
  notes?: string[];
};

export function assessEligibility(flight: FlightInput, today: string): EligibilityResult {
  if (!isIsoDate(flight.date)) {
    return result({
      status: "more_information_needed",
      reasons: ["A valid flight date is required before any rule is applied."],
      missing: ["Flight date"],
      care: "Care and assistance are not assessed without a flight date.",
    });
  }

  if (flight.date > today) {
    return result({
      status: "more_information_needed",
      reasons: [
        "This date is still in the future, so the flight is not assessed as a completed disruption.",
      ],
      missing: ["A flight date that is today or earlier"],
      rules: [ruleScope()],
      sourceIds: ["eu261", "yourEurope"],
    });
  }

  if (flight.date >= REVISED_RULES_APPLY_ON) {
    return result({
      status: "outside_supported_scope",
      reasons: [
        "Regulation (EU) 2026/2202 applies from 23 October 2027. This check assesses earlier flights under Regulation (EC) No 261/2004 and does not apply the amended rules.",
      ],
      rules: [
        {
          citation: "Regulation (EU) 2026/2202, Article 3",
          summary: "The amending regulation applies from 23 October 2027.",
          sourceId: "revised2026",
        },
      ],
      sourceIds: ["revised2026", "eu261"],
      care: "Care and assistance under the amended regulation are not assessed here.",
    });
  }

  const scope = resolveScope(flight);
  if (scope === "unsupported") {
    return result({
      status: "outside_supported_scope",
      reasons: [unsupportedScopeReason(flight)],
      rules: [ruleScope()],
      sourceIds: ["eu261", "yourEurope", "dgacInfo"],
      notes: [
        "Flights departing from an EU Member State are still assessed when you select France or another EU Member State as the departure.",
      ],
    });
  }
  if (scope === "out") {
    return result({
      status: "outside_eu261_scope",
      reasons: [outsideScopeReason(flight)],
      rules: [ruleScope()],
      sourceIds: ["eu261", "yourEurope"],
      care: "EU261 care and assistance follow the same scope as compensation. They are not indicated for this routing.",
    });
  }

  const missing = scopeGaps(flight);
  if (flight.reservationConfirmed === "no") {
    return result({
      status: "unlikely_eligible",
      reasons: [
        "Regulation (EC) No 261/2004 applies to passengers with a confirmed reservation. The reservation entered here was not confirmed.",
      ],
      rules: [ruleReservation()],
      sourceIds: ["eu261", "yourEurope"],
    });
  }
  if (flight.reservationConfirmed === "" || flight.reservationConfirmed === "unknown") {
    missing.push("Whether the reservation was confirmed");
  }

  if (!flight.disruption) missing.push("Disruption type");

  const checkInMatters =
    flight.disruption === "Delayed" ||
    flight.disruption === "Denied boarding" ||
    (flight.disruption === "Missed connection" && flight.connectionBooking !== "separate");
  if (checkInMatters) {
    if (flight.checkedInOnTime === "no") {
      return result({
        status: "unlikely_eligible",
        reasons: [
          "Except where the flight is cancelled, the regulation applies when the passenger has checked in at the time indicated, or at least 45 minutes before departure if no time was indicated. The check-in entered here was not on time.",
        ],
        rules: [ruleReservation()],
        sourceIds: ["eu261", "yourEurope"],
      });
    }
    if (flight.checkedInOnTime === "" || flight.checkedInOnTime === "unknown") {
      missing.push("Whether check-in was on time");
    }
  }

  if (scope === "need" || missing.length > 0 && !flight.disruption) {
    return needMore(missing.length ? missing : ["Departure region, arrival region, or operating-carrier licence"]);
  }

  switch (flight.disruption) {
    case "Delayed":
      return assessDelay(flight, missing);
    case "Cancelled":
      return assessCancellation(flight, missing);
    case "Denied boarding":
      return assessDeniedBoarding(flight, missing);
    case "Missed connection":
      return assessMissedConnection(flight, missing);
    default:
      return needMore(missing);
  }
}

function assessDelay(flight: FlightInput, priorMissing: string[]): EligibilityResult {
  const missing = [...priorMissing];
  const delay = readArrivalDelay(flight, missing);
  const rules = flight.disruption === "Missed connection"
    ? [...missedRules(), ...delayRules()]
    : delayRules();
  if (delay === null) {
    readDistance(flight, missing);
    collectCause(flight, missing);
    return needMore(unique(missing), rules);
  }
  if (delay < 180) {
    return result({
      status: "unlikely_eligible",
      reasons: [
        `The arrival delay is ${delay} minutes. Fixed compensation here requires an arrival at the final destination at least 3 hours after the scheduled arrival time.`,
      ],
      rules,
      sourceIds: ["yourEurope", "eu261"],
      care: CARE_NOT_INFERRED,
      notes: franceNotes(flight),
    });
  }
  const distance = readDistance(flight, missing);
  collectCause(flight, missing);
  if (distance === "over_3500" && intraEu(flight) === "unknown") {
    missing.push(
      "Arrival region, which decides whether a flight over 3,500 km stays at the intra-EU amount (€400) or uses the €600 long-haul amount, halved to €300 when arrival is at least 3 hours and under 4",
    );
  }
  if (distance === null || missing.length > 0) return needMore(unique(missing), rules);
  const compensation = delayCompensation(distance, intraEu(flight) === true, delay);
  return eligible(
    flight,
    compensation,
    [
      flight.disruption === "Missed connection"
        ? `The connections were on one booking originating in the EU, and the final arrival was at least 3 hours late (${delay} minutes).`
        : `The flight is inside the EU261 scope used by this check, and the final arrival was at least 3 hours late (${delay} minutes).`,
      causeSentence(flight),
    ],
    rules,
  );
}

function assessCancellation(flight: FlightInput, priorMissing: string[]): EligibilityResult {
  if (!flight.cancellationNotice || flight.cancellationNotice === "unknown") {
    return needMore(
      unique([
        ...priorMissing,
        flight.cancellationNotice === "unknown"
          ? "The cancellation notice period"
          : "When the airline told you about the cancellation",
      ]),
      cancellationRules(),
    );
  }
  if (flight.cancellationNotice === "at_least_14_days") return cancellationExempt(flight);
  if (!flight.rerouteStatus || flight.rerouteStatus === "unknown") {
    return needMore(
      unique([...priorMissing, "Whether rerouting was offered"]),
      cancellationRules(),
    );
  }
  const exemption = cancellationExemption(flight);
  if (exemption === "unknown") {
    return needMore(
      [
        "How much earlier the alternative flight departed, and how late it arrived, so the Article 5(1)(c) exception can be applied",
      ],
      cancellationRules(),
    );
  }
  if (exemption === "exempt") return cancellationExempt(flight);

  const missing = [...priorMissing];
  collectCause(flight, missing);
  const distance = readDistance(flight, missing);
  if (distance === "over_3500" && intraEu(flight) === "unknown") {
    missing.push("Arrival region for a flight over 3,500 km");
  }
  if (distance === null || missing.length > 0) return needMore(unique(missing), cancellationRules());
  const compensation = cancellationCompensation(flight, distance, intraEu(flight) === true);
  return eligible(
    flight,
    compensation.estimate,
    [
      "The cancellation was notified less than 14 days before departure, and the rerouting exception in Article 5(1)(c) is not met on the facts entered.",
      compensation.reductionNote,
      causeSentence(flight),
    ].filter(Boolean),
    cancellationRules(),
    CARE_WHILE_WAITING,
  );
}

function assessDeniedBoarding(flight: FlightInput, missing: string[]): EligibilityResult {
  if (!flight.deniedBoarding) missing.push("Whether denied boarding was involuntary");
  if (flight.deniedBoarding === "unknown") {
    return needMore(
      unique([...missing, "Whether you gave up the seat voluntarily"]),
      deniedRules(),
    );
  }
  if (flight.deniedBoarding === "voluntary") {
    return result({
      status: "unlikely_eligible",
      reasons: [
        "Passengers who voluntarily give up a seat in exchange for benefits are not owed the Article 7 compensation that applies to denied boarding against their will. Any benefit already agreed is a matter of that agreement, not an extra automatic payment.",
      ],
      rules: deniedRules(),
      sourceIds: ["eu261", "yourEurope"],
      care: CARE_WHILE_WAITING,
    });
  }
  if (flight.reasonableGrounds === "yes") {
    return result({
      status: "unlikely_eligible",
      reasons: [
        "Your Europe describes compensation for denied boarding as subject to an exception for reasonable health, safety, or security grounds, and for missing travel documents. The answer entered here says one of those grounds applied.",
      ],
      rules: deniedRules(),
      sourceIds: ["yourEurope", "eu261"],
    });
  }
  if (flight.reasonableGrounds === "" ) {
    missing.push("Whether boarding was refused for health, safety, security, or travel documents");
  }
  const distance = readDistance(flight, missing);
  if (missing.length > 0 || distance === null) return needMore(unique(missing), deniedRules());
  if (distance === "over_3500" && intraEu(flight) === "unknown") {
    return needMore(["Arrival region for a flight over 3,500 km"], deniedRules());
  }
  const amount = baseAmount(distance, intraEu(flight) === true);
  const exceptions = [
    flight.reasonableGrounds === "unknown"
      ? "If boarding was refused for reasonable health, safety, or security grounds, or for missing travel documents, compensation would not be due. That was marked unknown and is not treated as established."
      : "",
    EXTRAORDINARY_EXCEPTION,
  ].filter(Boolean);
  return eligible(
    flight,
    {
      amountEur: amount,
      reduced: false,
      explanation: `Involuntary denied boarding can give rise to €${amount}. It does not depend on a 3-hour delay. The amount is conditional and is not a guaranteed award.`,
    },
    [
      "Denied boarding against the passenger's will, with a confirmed reservation and timely check-in, can qualify for Article 7 compensation.",
    ],
    deniedRules(),
    CARE_WHILE_WAITING,
    exceptions,
  );
}

function assessMissedConnection(flight: FlightInput, missing: string[]): EligibilityResult {
  if (!flight.connectionBooking || flight.connectionBooking === "unknown") {
    return needMore(
      unique([
        ...missing,
        "Whether the flights were on a single booking or separate tickets",
      ]),
      missedRules(),
    );
  }
  if (flight.connectionBooking === "separate") {
    return result({
      status: "outside_supported_scope",
      reasons: [
        "A missed connection on separate tickets is not assessed as one journey here. A delay of the first flight can still matter on its own if that flight arrived at least 3 hours late, but this check does not rebuild that separate-ticket analysis from a missed-connection answer.",
      ],
      rules: missedRules(),
      sourceIds: ["yourEurope", "eu261"],
      care: CARE_NOT_INFERRED,
    });
  }
  if (flight.departure !== "france" && flight.departure !== "other_eu") {
    return result({
      status: "outside_supported_scope",
      reasons: [
        "For a single booking, Your Europe describes missed-connection compensation when the journey originates in the EU and the final arrival is at least 3 hours late. Journeys that originate outside the EU depend on which leg was operated by an EU airline. That split is outside this check.",
      ],
      rules: missedRules(),
      sourceIds: ["yourEurope", "eu261"],
    });
  }
  return assessDelay(flight, missing);
}

function eligible(
  flight: FlightInput,
  compensation: CompensationEstimate,
  reasons: string[],
  rules: RuleReference[] = delayRules(),
  care = CARE_NOT_INFERRED,
  extraExceptions: string[] = [],
): EligibilityResult {
  const exceptions = [...extraExceptions];
  if (flight.cause === "extraordinary_claimed") {
    exceptions.unshift(
      "You recorded that the airline cited extraordinary circumstances. That citation is not treated as proved. " +
        EXTRAORDINARY_EXCEPTION,
    );
  } else {
    exceptions.push(EXTRAORDINARY_EXCEPTION);
  }
  return result({
    status: "potentially_eligible",
    reasons: reasons.filter(Boolean),
    exceptions,
    rules,
    sourceIds: [
      "eu261",
      "yourEurope",
      ...(flight.disruption === "Missed connection" ? ["folkerts" as const] : []),
      ...(flight.departure === "france" || flight.arrival === "france" ? ["servicePublic" as const] : []),
    ],
    compensation,
    care,
    notes: franceNotes(flight),
  });
}

function cancellationExempt(flight: FlightInput): EligibilityResult {
  return result({
    status: "unlikely_eligible",
    reasons: [
      flight.cancellationNotice === "at_least_14_days"
        ? "The cancellation was notified at least 14 days before departure. Article 5 does not provide fixed compensation in that case."
        : "The rerouting entered here falls inside the Article 5(1)(c) exception, so fixed compensation is not due on these facts.",
      "A refund or a different rerouting choice under Article 8 can still exist. That choice is separate from fixed compensation.",
    ],
    rules: cancellationRules(),
    sourceIds: ["eu261", "yourEurope"],
    care: CARE_WHILE_WAITING,
    notes: franceNotes(flight),
  });
}

function needMore(missing: string[], rules: RuleReference[] = [ruleScope()]): EligibilityResult {
  return result({
    status: "more_information_needed",
    reasons: [
      "The facts entered so far do not support a compensation figure. Nothing below is a finding that the flight qualifies.",
    ],
    missing: unique(missing),
    rules,
    sourceIds: ["eu261", "yourEurope"],
  });
}

function result(input: BuildInput): EligibilityResult {
  return {
    status: input.status,
    compensation: input.compensation ?? null,
    reasons: input.reasons,
    missingInformation: input.missing ?? [],
    exceptions: input.exceptions ?? [],
    rules: input.rules ?? [],
    sourceIds: input.sourceIds ?? [],
    care: { summary: input.care ?? CARE_NOT_INFERRED },
    notes: input.notes ?? [],
  };
}

function resolveScope(flight: FlightInput): Scope {
  const { departure, arrival, carrier } = flight;
  if (!departure || !arrival || !carrier) return "need";
  if (departure === "eea_switzerland" || (arrival === "eea_switzerland" && departure === "other_non_eu")) {
    return "unsupported";
  }
  if (departure === "france" || departure === "other_eu") return "in";
  if (departure === "unknown") return "need";
  if (arrival === "unknown" || arrival === "eea_switzerland") {
    return arrival === "eea_switzerland" ? "unsupported" : "need";
  }
  if (arrival === "other_non_eu") return "out";
  if (carrier === "unknown") return "need";
  if (carrier === "eu") return "in";
  if (carrier === "eea_switzerland") return "unsupported";
  return "out";
}

function scopeGaps(flight: FlightInput): string[] {
  const missing: string[] = [];
  if (!flight.departure || flight.departure === "unknown") {
    missing.push("Departure region");
  }
  if (!flight.arrival || flight.arrival === "unknown") {
    if (!(flight.departure === "france" || flight.departure === "other_eu") || flight.distance === "over_3500") {
      missing.push("Arrival region");
    }
  }
  if (!flight.carrier || flight.carrier === "unknown") {
    if (flight.departure === "other_non_eu") missing.push("Operating-carrier licence");
  }
  return missing;
}

function outsideScopeReason(flight: FlightInput): string {
  if (flight.departure === "other_non_eu" && (flight.arrival === "france" || flight.arrival === "other_eu") && flight.carrier === "other") {
    return "A flight that departs outside the EU and arrives in the EU is covered only when the operating carrier is licensed in an EU Member State. The carrier entered here is not.";
  }
  return "Article 3 covers flights departing from an EU Member State, and flights departing from a non-EU country to the EU when the operating carrier is an EU carrier. This routing is outside that scope.";
}

function unsupportedScopeReason(flight: FlightInput): string {
  if (flight.departure === "eea_switzerland") {
    return "Departures from Iceland, Norway, Liechtenstein, or Switzerland can fall under arrangements that apply similar rights. Those arrangements are outside this check, which assesses Regulation (EC) No 261/2004 for EU departures and for non-EU departures operated by an EU carrier into the EU.";
  }
  if (flight.carrier === "eea_switzerland") {
    return "An operating carrier licensed in Norway, Iceland, or Switzerland, on a flight into the EU from a further non-EU country, is not assessed under the EU-carrier rule in Article 3(1)(b). Use the official guidance for that carrier's licensing country.";
  }
  return "This combination involves Iceland, Norway, Liechtenstein, or Switzerland in a way this check does not assess. EU Member State departures remain available when that is the departure you select.";
}

function readArrivalDelay(flight: FlightInput, missing: string[]): number | null {
  if (flight.arrivalDelayUnknown) {
    missing.push("Arrival delay at the final destination");
    return null;
  }
  const parsed = parseDelay(flight.arrivalDelayText);
  if (!parsed.ok) {
    missing.push(
      parsed.reason === "empty"
        ? "Arrival delay at the final destination"
        : "An arrival delay written as a duration, such as 4h 30m",
    );
    return null;
  }
  return parsed.minutes;
}

function readDistance(flight: FlightInput, missing: string[]): DistanceCategory | null {
  if (!flight.distance || flight.distance === "unknown") {
    missing.push("Flight distance category");
    return null;
  }
  return flight.distance;
}

function collectCause(flight: FlightInput, missing: string[]): void {
  if (!flight.cause) missing.push("What you know about the cause, or Unknown");
}

function intraEu(flight: FlightInput): boolean | "unknown" {
  const eu = (value: Jurisdiction) => value === "france" || value === "other_eu";
  if (!eu(flight.departure)) return false;
  if (flight.arrival === "unknown" || flight.arrival === "") return "unknown";
  return eu(flight.arrival);
}

function baseAmount(distance: DistanceCategory, intra: boolean): number {
  if (distance === "up_to_1500") return 250;
  if (distance === "between_1500_and_3500") return 400;
  if (intra) return 400;
  return 600;
}

function delayCompensation(
  distance: DistanceCategory,
  intra: boolean,
  minutes: number,
): CompensationEstimate {
  const full = baseAmount(distance, intra);
  if (!intra && distance === "over_3500" && minutes < 240) {
    return {
      amountEur: full / 2,
      reduced: true,
      explanation: `The Article 7 amount for this distance is €${full}. Your Europe halves it to €${full / 2} when a non-intra-EU flight over 3,500 km arrives at least 3 hours late and less than 4 hours late. €${full / 2} is that reduction, not a separate distance category. It is conditional, not a guaranteed award.`,
    };
  }
  return {
    amountEur: full,
    reduced: false,
    explanation: `The conditional Article 7 amount for this distance is €${full}. It is not a guaranteed award.`,
  };
}

function cancellationExemption(flight: FlightInput): "exempt" | "not_exempt" | "unknown" {
  if (flight.rerouteStatus === "not_offered") return "not_exempt";
  if (flight.rerouteStatus !== "offered") return "unknown";
  const early = earlyMinutes(flight);
  const arrival = rerouteArrivalMinutes(flight);
  if (flight.cancellationNotice === "from_7_to_13_days") {
    if (early === "unknown") return "unknown";
    if (early > 120) return "not_exempt";
    if (arrival === "unknown") return "unknown";
    return arrival < 240 ? "exempt" : "not_exempt";
  }
  if (early === "unknown") return "unknown";
  if (early > 60) return "not_exempt";
  if (arrival === "unknown") return "unknown";
  return arrival < 120 ? "exempt" : "not_exempt";
}

function earlyMinutes(flight: FlightInput): number | "unknown" {
  if (flight.rerouteEarlyUnknown) return "unknown";
  if (flight.rerouteDidNotDepartEarlier) return 0;
  const parsed = parseDelay(flight.rerouteEarlyText);
  return parsed.ok ? parsed.minutes : "unknown";
}

function rerouteArrivalMinutes(flight: FlightInput): number | "unknown" {
  if (flight.rerouteArrivalUnknown) return "unknown";
  const parsed = parseDelay(flight.rerouteArrivalText);
  return parsed.ok ? parsed.minutes : "unknown";
}

function cancellationCompensation(
  flight: FlightInput,
  distance: DistanceCategory,
  intra: boolean,
): { estimate: CompensationEstimate; reductionNote: string } {
  const full = baseAmount(distance, intra);
  const arrival = rerouteArrivalMinutes(flight);
  if (flight.rerouteStatus !== "offered" || arrival === "unknown") {
    return {
      estimate: {
        amountEur: full,
        reduced: false,
        explanation: `Up to €${full} under Article 7. If the airline offered rerouting and the alternative arrived inside the Article 7(2) window, the amount can be reduced by 50%. ${
          arrival === "unknown" && flight.rerouteStatus === "offered"
            ? "The alternative arrival delay was not entered, so the reduction is not applied."
            : "No rerouting arrival was entered."
        }`,
      },
      reductionNote:
        flight.rerouteStatus === "offered"
          ? "A 50% reduction is not applied because the alternative arrival delay is unknown."
          : "",
    };
  }
  const window = reductionWindow(distance, intra);
  if (arrival <= window) {
    return {
      estimate: {
        amountEur: full / 2,
        reduced: true,
        explanation: `Rerouting was offered and the alternative arrival is within the Article 7(2) window, so the conditional amount is halved to €${full / 2}. It is not a guaranteed award.`,
      },
      reductionNote: "Article 7(2) reduces the amount by 50% on the rerouting arrival entered here.",
    };
  }
  return {
    estimate: {
      amountEur: full,
      reduced: false,
      explanation: `The alternative arrived outside the Article 7(2) reduction window, so the conditional amount stays €${full}.`,
    },
    reductionNote: "",
  };
}

function reductionWindow(distance: DistanceCategory, intra: boolean): number {
  if (distance === "up_to_1500") return 120;
  if (distance === "over_3500" && !intra) return 240;
  return 180;
}

function causeSentence(flight: FlightInput): string {
  if (flight.cause === "airline_operational") {
    return "The cause was entered as an airline operational issue. It is not treated as established extraordinary circumstances.";
  }
  if (flight.cause === "extraordinary_claimed") {
    return "The airline's extraordinary-circumstances explanation remains something the airline has to prove.";
  }
  return "The cause was marked unknown. That does not by itself remove compensation.";
}

function franceNotes(flight: FlightInput): string[] {
  if (flight.departure !== "france" && flight.arrival !== "france") return [];
  return [
    "French public guidance describes a 5-year period to claim the lump-sum amount, and, since 6 February 2026, mediation before a French court in many cases. This check does not calculate a personal deadline or file a mediation.",
  ];
}

function ruleScope(): RuleReference {
  return {
    citation: "Regulation (EC) No 261/2004, Article 3",
    summary: "Scope depends on the departure airport and, for a non-EU departure, on an EU operating carrier into the EU.",
    sourceId: "eu261",
  };
}

function ruleReservation(): RuleReference {
  return {
    citation: "Regulation (EC) No 261/2004, Article 3(2)",
    summary: "The passenger needs a confirmed reservation and, except for cancellation, timely check-in.",
    sourceId: "eu261",
  };
}

function delayRules(): RuleReference[] {
  return [
    {
      citation: "Your Europe compensation table for delay at arrival",
      summary:
        "At least 3 hours late: €250 up to 1,500 km, €400 above 1,500 km within the EU or for other flights of 1,500–3,500 km, and €600 over 3,500 km outside the EU. That €600 amount is halved to €300 before 4 hours. €300 is not its own distance band.",
      sourceId: "yourEurope",
    },
    {
      citation: "Regulation (EC) No 261/2004, Articles 6 and 7",
      summary: "Article 7 sets the distance amounts. Long arrival delay is assessed from the 3-hour threshold published by Your Europe.",
      sourceId: "eu261",
    },
  ];
}

function cancellationRules(): RuleReference[] {
  return [
    {
      citation: "Regulation (EC) No 261/2004, Article 5",
      summary:
        "No fixed compensation if notice was at least 14 days, or if the shorter-notice rerouting window was met. Otherwise Article 7 can apply, subject to extraordinary circumstances.",
      sourceId: "eu261",
    },
    {
      citation: "Regulation (EC) No 261/2004, Article 7(2)",
      summary: "Rerouting that arrives inside 2, 3, or 4 hours, by distance, can reduce compensation by 50%.",
      sourceId: "eu261",
    },
  ];
}

function deniedRules(): RuleReference[] {
  return [
    {
      citation: "Regulation (EC) No 261/2004, Articles 4 and 7",
      summary: "Involuntary denied boarding can qualify for the Article 7 amount. Volunteers are directed to the benefits they agreed.",
      sourceId: "eu261",
    },
    {
      citation: "Your Europe — denied boarding",
      summary: "Compensation is described as subject to reasonable health, safety, security, or travel-document grounds.",
      sourceId: "yourEurope",
    },
  ];
}

function missedRules(): RuleReference[] {
  return [
    {
      citation: "CJEU, Folkerts, C-11/11",
      summary:
        "Article 7 can apply to directly connecting flights when the final arrival is at least 3 hours late. Exactly 3 hours is included. Your Europe's phrase \"more than 3 hours\" is not used to exclude that boundary.",
      sourceId: "folkerts",
    },
    {
      citation: "Your Europe — missed connection",
      summary: "Separate tickets are not assessed as one journey here. A journey that does not depart the EU is outside this check.",
      sourceId: "yourEurope",
    },
  ];
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

export const STATUS_LABEL: Record<AssessmentStatus, string> = {
  potentially_eligible: "POTENTIALLY ELIGIBLE",
  unlikely_eligible: "UNLIKELY TO BE ELIGIBLE",
  more_information_needed: "MORE INFORMATION NEEDED",
  outside_eu261_scope: "OUTSIDE EU261 SCOPE",
  outside_supported_scope: "OUTSIDE THIS CHECK'S SCOPE",
};

export function compensationHeadline(resultValue: EligibilityResult): string | null {
  if (!resultValue.compensation) return null;
  return `Up to €${resultValue.compensation.amountEur}`;
}
