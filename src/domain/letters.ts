import { formatDisplayDate, formatMinutes } from "./dates";
import { parseDelay } from "./delayParser";
import type {
  ClaimState,
  EligibilityResult,
  FlightInput,
  LetterKind,
  RejectionReason,
} from "./types";

export function renderLetter(
  kind: LetterKind,
  flight: FlightInput,
  claim: ClaimState,
  eligibility: EligibilityResult,
): string {
  const airline = flight.airline.trim() || "[AIRLINE]";
  const flightNumber = flight.flightNumber.trim() || "[FLIGHT NUMBER]";
  const route = flight.route.trim() || "[ROUTE]";
  const date = flight.date ? formatDisplayDate(flight.date) : "[FLIGHT DATE]";
  const amount = eligibility.compensation
    ? `EUR ${eligibility.compensation.amountEur}`
    : "[NO FIXED AMOUNT IS STATED]";
  const delay = describeDelay(flight);
  const subject = subjectFor(kind, flightNumber);
  const body = bodyFor(kind, {
    airline,
    flightNumber,
    route,
    date,
    amount,
    delay,
    flight,
    claim,
    reduced: eligibility.compensation?.reduced ?? false,
  });

  return `${subject}

Dear ${airline},

${body}

My name: [YOUR FULL NAME]
Booking reference: [BOOKING REFERENCE]
${kind === "initial-claim" ? "" : "Claim reference, if I have one: [CLAIM REFERENCE]\n"}Passenger contact: [YOUR EMAIL AND PHONE]

Please reply in writing. This draft has not been sent.

Kind regards
[YOUR FULL NAME]

---
Draft prepared in Claimly from the details above. It is legal information for me to edit, not legal advice, and it is not a filing with any authority.`;
}

export function letterFilename(flightNumber: string, kind: LetterKind): string {
  const slug = flightNumber.trim().replace(/[^\w.-]+/g, "") || "flight";
  return `${slug}-${kind}.txt`;
}

export async function copyText(
  text: string,
  clipboard?: { writeText?: (value: string) => Promise<void> } | null,
): Promise<"copied" | "failed" | "unavailable"> {
  if (!clipboard?.writeText) return "unavailable";
  try {
    await clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

function subjectFor(kind: LetterKind, flightNumber: string): string {
  switch (kind) {
    case "initial-claim":
      return `Subject: Compensation request for flight ${flightNumber}`;
    case "follow-up":
      return `Subject: Follow-up on flight ${flightNumber} compensation request`;
    case "reconsideration":
      return `Subject: Request for reconsideration of flight ${flightNumber}`;
    case "voucher-clarification":
      return `Subject: Clarification of the voucher offered for flight ${flightNumber}`;
  }
}

function bodyFor(
  kind: LetterKind,
  facts: {
    airline: string;
    flightNumber: string;
    route: string;
    date: string;
    amount: string;
    delay: string;
    flight: FlightInput;
    claim: ClaimState;
    reduced: boolean;
  },
): string {
  const what = disruptionSentence(facts.flight, facts.delay);
  const money = facts.reduced
    ? `The conditional amount I am asking you to review is ${facts.amount}. Where the times I entered call for a reduction, that reduction is already reflected in the figure. It is a request, not a statement that payment is guaranteed.`
    : `The conditional Article 7 amount I am asking you to review is ${facts.amount}, unless you prove extraordinary circumstances that could not have been avoided even if all reasonable measures were taken.`;

  switch (kind) {
    case "initial-claim":
      return `I am requesting compensation under Regulation (EC) No 261/2004 for flight ${facts.flightNumber} (${facts.route}) on ${facts.date}.

${what}

${money}

This request does not replace any separate claim for reimbursement of expenses or for assistance that was not provided.`;
    case "follow-up":
      return `I am following up on my compensation request for flight ${facts.flightNumber} (${facts.route}) on ${facts.date}. I first wrote to you on ${submissionPhrase(facts.claim)}.

${what}

${money}

Please send a written update, including the specific basis of any extraordinary-circumstances explanation.`;
    case "reconsideration":
      return `I am asking you to reconsider the rejection of my compensation request for flight ${facts.flightNumber} (${facts.route}) on ${facts.date}. I first wrote to you on ${submissionPhrase(facts.claim)}.

${what}

${rejectionParagraph(facts.claim.rejectionReason)}

${money}`;
    case "voucher-clarification":
      return voucherBody(facts.flight, facts.claim, what, facts.amount);
  }
}

function voucherBody(
  flight: FlightInput,
  claim: ClaimState,
  what: string,
  amount: string,
): string {
  const intro = `I am writing about the voucher offered for flight ${flight.flightNumber} (${flight.route}) on ${flight.date ? formatDisplayDate(flight.date) : "[FLIGHT DATE]"}.

${what}`;
  if (claim.voucherChoice === "accepted") {
    return `${intro}

I have accepted a voucher. Please confirm in writing the value, expiry, and any conditions I agreed to. This letter does not ask for a second payment on top of a voucher I have already accepted.`;
  }
  if (claim.voucherChoice === "declined") {
    return `${intro}

I do not accept the voucher. Please confirm that the offer remains optional and review my request for compensation in money of ${amount}, unless you prove extraordinary circumstances that could not have been avoided even if all reasonable measures were taken. Accepting or refusing a voucher is my choice; this letter is not a statement that payment is guaranteed.`;
  }
  return `${intro}

I have not decided whether to accept the voucher. Please confirm in writing that the voucher is optional, the cash amount you say is due (${amount} is the conditional figure from my own check), the voucher value and expiry, and the deadline for my decision. I am not accepting the voucher by sending this letter.`;
}

function disruptionSentence(flight: FlightInput, delay: string): string {
  switch (flight.disruption) {
    case "Cancelled":
      return "The flight was cancelled.";
    case "Denied boarding":
      return flight.deniedBoarding === "involuntary"
        ? "I was denied boarding against my will."
        : "I was denied boarding. [DESCRIBE WHETHER YOU VOLUNTEERED]";
    case "Missed connection":
      return `I missed a connecting flight on the same booking and arrived ${delay} late at the final destination.`;
    default:
      return `The flight arrived ${delay} late at the final destination.`;
  }
}

function describeDelay(flight: FlightInput): string {
  if (flight.arrivalDelayUnknown) return "[ARRIVAL DELAY]";
  const parsed = parseDelay(flight.arrivalDelayText);
  return parsed.ok ? parsed.text : "[ARRIVAL DELAY]";
}

function submissionPhrase(claim: ClaimState): string {
  if (claim.submissionDateUnknown || !claim.submissionDate) {
    return "[DATE YOU FIRST WROTE TO THE AIRLINE]";
  }
  return formatDisplayDate(claim.submissionDate);
}

function rejectionParagraph(reason: RejectionReason | null): string {
  switch (reason) {
    case "extraordinary_circumstances":
      return "The rejection cites extraordinary circumstances. Please send the specific event and the measures taken. I do not treat the citation itself as proof.";
    case "outside_scope":
      return "The rejection says the flight is outside Regulation (EC) No 261/2004. Please identify the departure airport and the operating carrier your decision relies on.";
    case "delay_too_short":
      return "The rejection says the delay was too short. Please state the scheduled and actual arrival times at the final destination that you used.";
    case "notice_or_rerouting":
      return "The rejection relies on cancellation notice or rerouting. Please state when I was told and the departure and arrival times of any alternative flight.";
    case "other":
      return "Please explain the refusal in enough detail that I can compare it with the itinerary and the regulation.";
    default:
      return "The written reason was not available to me. Please send it, or confirm that you will reconsider without treating an unexplained refusal as final.";
  }
}
