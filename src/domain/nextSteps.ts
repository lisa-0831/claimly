import { addCalendarMonths, formatDisplayDate, twoCalendarMonthsComplete } from "./dates";
import type {
  ClaimState,
  DgacGuidance,
  EligibilityResult,
  FlightInput,
  LetterKind,
  NextStepPlan,
  PlanAction,
} from "./types";
import { sourceUrl } from "./sources";

const DGAC_INFO = sourceUrl("dgacInfo");
const DGAC_FORM = sourceUrl("dgacForm");
const MTV = sourceUrl("mtv");
const MTV_MEMBERS = "https://www.mtv.travel/les-adherents/";

export function buildNextSteps(
  flight: FlightInput,
  claim: ClaimState,
  eligibility: EligibilityResult,
  today: string,
): NextStepPlan {
  const dgac = dgacGuidance(flight, claim, eligibility, today);
  const mediation = franceMediation(flight, claim, dgac);
  const letter = chooseLetter(claim, eligibility);
  const actions = actionsFor(flight, claim, eligibility, dgac, letter);
  return {
    summary: summaryFor(eligibility, claim, dgac),
    actions,
    letter,
    dgac,
    mediation,
  };
}

function chooseLetter(claim: ClaimState, eligibility: EligibilityResult): LetterKind | null {
  if (eligibility.status !== "potentially_eligible" || !claim.status) return null;
  switch (claim.status) {
    case "not-yet":
      return "initial-claim";
    case "waiting":
      return "follow-up";
    case "rejected":
      return "reconsideration";
    case "voucher":
      return "voucher-clarification";
  }
}

function summaryFor(
  eligibility: EligibilityResult,
  claim: ClaimState,
  dgac: DgacGuidance,
): string {
  if (eligibility.status === "more_information_needed") {
    return "The next step is to fill the gaps below. A compensation demand is not justified from the facts entered so far.";
  }
  if (eligibility.status === "outside_eu261_scope") {
    return "This routing is outside the EU261 scope used by this check. The official texts below explain that boundary. No compensation demand is generated.";
  }
  if (eligibility.status === "outside_supported_scope") {
    return "This check cannot complete the assessment. Use the official sources rather than a compensation demand generated here.";
  }
  if (eligibility.status === "unlikely_eligible") {
    return "The facts entered do not support fixed compensation. The notes below separate that result from assistance, reimbursement, and any reply you already received.";
  }
  if (!claim.status) {
    return "The eligibility result is unchanged by claim status. Select how far the claim has gone to see a next step.";
  }
  if (dgac.recommended) {
    return "You have waited at least two calendar months after contacting the airline, and the French DGAC is the enforcement body described for this routing. A DGAC report monitors compliance. It does not award compensation.";
  }
  return "The eligibility result does not change because of the claim status. The next step below follows that status.";
}

function actionsFor(
  flight: FlightInput,
  claim: ClaimState,
  eligibility: EligibilityResult,
  dgac: DgacGuidance,
  letter: LetterKind | null,
): PlanAction[] {
  if (eligibility.status === "more_information_needed") {
    return [
      {
        id: "gather",
        title: "Collect the missing facts before writing to anyone",
        detail: eligibility.missingInformation.join(" "),
        letter: null,
        link: {
          href: sourceUrl("yourEurope"),
          label: "Your Europe air passenger rights ↗",
        },
      },
    ];
  }
  if (
    eligibility.status === "outside_eu261_scope" ||
    eligibility.status === "outside_supported_scope"
  ) {
    return [
      {
        id: "read-scope",
        title: "Read the scope rules from the official text",
        detail: eligibility.reasons[0] ?? "This scenario is not given a compensation figure.",
        letter: null,
        link: {
          href: sourceUrl("yourEurope"),
          label: "Your Europe air passenger rights ↗",
        },
      },
      {
        id: "regulation",
        title: "Open Regulation (EC) No 261/2004",
        detail: "Article 3 is the scope rule. Regulation (EU) 2026/2202 is linked from the result when the flight date falls on or after 23 October 2027.",
        letter: null,
        link: {
          href: sourceUrl("eu261"),
          label: "Regulation (EC) No 261/2004 ↗",
        },
      },
    ];
  }
  if (eligibility.status === "unlikely_eligible") {
    return [
      {
        id: "why-not",
        title: "Use the reason on the eligibility screen",
        detail: eligibility.reasons[0] ?? "Fixed compensation is not supported on these facts.",
        letter: null,
        link: {
          href: sourceUrl("yourEurope"),
          label: "Compare with Your Europe ↗",
        },
      },
      {
        id: "care-separate",
        title: "Keep assistance separate from fixed compensation",
        detail: eligibility.care.summary,
        letter: null,
        link: null,
      },
    ];
  }

  switch (claim.status) {
    case "not-yet":
      return [
        {
          id: "contact-airline",
          title: "Write to the operating airline first",
          detail: `Contact ${flight.airline || "the operating airline"} with the flight details and the records you have. A report to the DGAC is not the first step. The DGAC asks for a prior complaint and at least two months.`,
          letter,
          link: null,
        },
      ];
    case "waiting":
      return waitingActions(flight, dgac, letter);
    case "rejected":
      return rejectedActions(eligibility, dgac, letter);
    case "voucher":
      return voucherActions(claim, dgac, letter);
    default:
      return [];
  }
}

function waitingActions(
  flight: FlightInput,
  dgac: DgacGuidance,
  letter: LetterKind | null,
): PlanAction[] {
  const actions: PlanAction[] = [
    {
      id: "follow-up",
      title: dgac.recommended
        ? "You can still ask the airline for a written update"
        : "Send a follow-up to the operating airline",
      detail: dgac.explanation,
      letter,
      link: null,
    },
  ];
  if (dgac.recommended && dgac.formUrl) {
    actions.push({
      id: "dgac-report",
      title: "Report the issue to the DGAC",
      detail:
        "This is regulatory monitoring. The DGAC does not decide your individual compensation request and does not replace a reply from the airline or a mediation.",
      letter: null,
      link: { href: dgac.formUrl, label: "DGAC reporting form ↗" },
    });
  } else {
    actions.push({
      id: "dgac-not-yet",
      title: "Do not report to the DGAC yet",
      detail: "The DGAC information page explains its role. It is not a claim form, and a report is not the next step yet.",
      letter: null,
      link:
        flight.departure === "france" || flight.arrival === "france"
          ? { href: DGAC_INFO, label: "DGAC information page ↗" }
          : null,
    });
  }
  return actions;
}

function rejectedActions(
  eligibility: EligibilityResult,
  dgac: DgacGuidance,
  letter: LetterKind | null,
): PlanAction[] {
  const actions: PlanAction[] = [
    {
      id: "reconsider",
      title: "Ask the airline to reconsider or explain the refusal",
      detail:
        "A rejection is not itself a finding that compensation is impossible. Ask for the scheduled and actual times, the notice given, or the evidence behind an extraordinary-circumstances explanation.",
      letter,
      link: null,
    },
    {
      id: "paths",
      title: "Keep regulatory reporting separate from mediation",
      detail: dgac.mentioned
        ? `${dgac.explanation} Médiation Tourisme et Voyage is a different path. Check that your airline is a member before using it. The DGAC report still does not award the compensation.`
        : `${dgac.explanation} A refusal alone is not a reason to open a DGAC report.`,
      letter: null,
      link: dgac.mentioned && dgac.formUrl
        ? { href: dgac.formUrl, label: "DGAC reporting form, if you choose to report ↗" }
        : { href: sourceUrl("yourEurope"), label: "Your Europe air passenger rights ↗" },
    },
  ];
  if (eligibility.notes.length > 0) {
    actions.push({
      id: "france-note",
      title: "French time limits and mediation are national rules",
      detail: eligibility.notes[0],
      letter: null,
      link: { href: sourceUrl("servicePublic"), label: "Service Public — delayed flight ↗" },
    });
  }
  return actions;
}

function voucherActions(
  claim: ClaimState,
  dgac: DgacGuidance,
  letter: LetterKind | null,
): PlanAction[] {
  const choice =
    claim.voucherChoice === "accepted"
      ? "You recorded that the voucher was accepted. That is not a second entitlement to the same amount, and this check does not undo the acceptance."
      : claim.voucherChoice === "declined"
        ? "You recorded that the voucher was declined. The airline should still answer the underlying request. Declining a voucher does not by itself guarantee a payment."
        : "You have not recorded a decision. Compare the voucher with the conditional cash figure before accepting. Acceptance should be your choice, not the only option shown.";
  return [
    {
      id: "review-offer",
      title: "Review the voucher before you rely on it",
      detail: choice,
      letter,
      link: null,
    },
    {
      id: "voucher-dgac",
      title: "A voucher offer is not a DGAC case by itself",
      detail: dgac.explanation,
      letter: null,
      link: null,
    },
  ];
}

function dgacGuidance(
  flight: FlightInput,
  claim: ClaimState,
  eligibility: EligibilityResult,
  today: string,
): DgacGuidance {
  const base = {
    recommended: false,
    mentioned: false,
    formUrl: null,
    infoUrl: DGAC_INFO,
    thresholdIso: null as string | null,
    explanation: "",
  };
  const competence = dgacCompetence(flight);
  const contacted = claim.status === "waiting" || claim.status === "rejected" || claim.status === "voucher";

  if (claim.status === "not-yet" || !claim.status) {
    return {
      ...base,
      explanation:
        "The DGAC asks you to complain to the airline first and to wait at least two months. Reporting is not recommended before that contact.",
    };
  }

  if (!contacted) return base;

  if (claim.submissionDateUnknown || !claim.submissionDate) {
    return {
      ...base,
      explanation:
        "The two-month wait cannot be calculated without the date you wrote to the airline. Find that date in your email before considering a DGAC report. Two calendar months are not treated as 60 days.",
    };
  }

  const thresholdIso = addCalendarMonths(claim.submissionDate, 2);
  const waited = twoCalendarMonthsComplete(claim.submissionDate, today);
  const thresholdText = formatDisplayDate(thresholdIso);

  if (!waited) {
    return {
      ...base,
      thresholdIso,
      explanation: `You wrote to the airline on ${formatDisplayDate(claim.submissionDate)}. Two calendar months are complete on ${thresholdText}, not merely 60 days later. A DGAC report is not recommended before that date.`,
    };
  }

  if (competence === "unknown") {
    return {
      ...base,
      thresholdIso,
      explanation: `Two calendar months have run since ${formatDisplayDate(claim.submissionDate)} (complete on ${thresholdText}), but the departure, arrival, or operating carrier is not specific enough to say that the French DGAC is the right enforcement body.`,
    };
  }

  if (competence === "not_competent") {
    return {
      ...base,
      thresholdIso,
      explanation: `Two calendar months have run since ${formatDisplayDate(claim.submissionDate)}. The French DGAC page points a report to the enforcement body of the departure state, or of the EU arrival state when the flight left a third country on an EU, Norwegian, Icelandic, or Swiss carrier. On the regions entered here, that body is not the French DGAC.`,
    };
  }

  if (claim.status === "waiting" && eligibility.status === "potentially_eligible") {
    return {
      recommended: true,
      mentioned: true,
      formUrl: DGAC_FORM,
      infoUrl: DGAC_INFO,
      thresholdIso,
      explanation: `You wrote to the airline on ${formatDisplayDate(claim.submissionDate)}. Two calendar months were complete on ${thresholdText}. The DGAC page describes this routing as one it can receive. The report does not award compensation.`,
    };
  }

  if (claim.status === "rejected" || claim.status === "voucher") {
    return {
      recommended: false,
      mentioned: eligibility.status === "potentially_eligible",
      formUrl: eligibility.status === "potentially_eligible" ? DGAC_FORM : null,
      infoUrl: DGAC_INFO,
      thresholdIso,
      explanation:
        eligibility.status === "potentially_eligible"
          ? `The two-calendar-month wait has run (complete on ${thresholdText}) and the DGAC is the French body described for this routing. A rejection or a voucher is not by itself the reason to report. You may report after reading that the DGAC does not decide the individual request.`
          : `The wait has run, but this result does not support a compensation report. The DGAC is not recommended as a way to obtain the fixed amount.`,
    };
  }

  return {
    ...base,
    thresholdIso,
    explanation: `Two calendar months have run since ${formatDisplayDate(claim.submissionDate)}, but a DGAC report is not the next step for this result.`,
  };
}

export function dgacCompetence(
  flight: FlightInput,
): "competent" | "not_competent" | "unknown" {
  if (flight.departure === "france") return "competent";
  if (
    flight.arrival === "france" &&
    flight.departure === "other_non_eu" &&
    (flight.carrier === "eu" || flight.carrier === "eea_switzerland")
  ) {
    return "competent";
  }
  if (
    !flight.departure ||
    flight.departure === "unknown" ||
    !flight.arrival ||
    flight.arrival === "unknown" ||
    !flight.carrier ||
    flight.carrier === "unknown"
  ) {
    return "unknown";
  }
  return "not_competent";
}

function franceMediation(
  flight: FlightInput,
  claim: ClaimState,
  dgac: DgacGuidance,
): NextStepPlan["mediation"] {
  const france = flight.departure === "france" || flight.arrival === "france";
  const relevant = claim.status === "rejected" || (claim.status === "waiting" && dgac.recommended);
  if (!france || !relevant) return null;
  return {
    href: MTV,
    label: `Médiation Tourisme et Voyage ↗ — check membership at ${MTV_MEMBERS}`,
  };
}
