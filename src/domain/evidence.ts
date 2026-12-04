import type { ClaimState, EligibilityResult, EvidenceItem, FlightInput } from "./types";

export function buildEvidence(
  flight: FlightInput,
  claim: ClaimState,
  eligibility: EligibilityResult | null,
): EvidenceItem[] {
  const items: EvidenceItem[] = [
    {
      id: "booking",
      name: "Booking confirmation",
      help: "The reservation email or e-ticket with the passenger name, flight, and date.",
    },
    {
      id: "boarding_pass",
      name: "Boarding pass",
      help:
        flight.disruption === "Denied boarding"
          ? "The pass if one was issued. If boarding was refused before that, keep the refusal message instead."
          : "The pass issued for this flight, or the airline message if you never received one.",
    },
    {
      id: "disruption_proof",
      name: disruptionProofName(flight.disruption),
      help: `A record of the ${disruptionNoun(flight.disruption)} from the airline, airport display, or your own timestamped note. This check does not look up live flight data.`,
    },
  ];

  if (claim.status === "waiting" || claim.status === "rejected" || claim.status === "voucher") {
    items.push(
      {
        id: "airline_correspondence",
        name: "Airline correspondence",
        help: "Emails or letters about the disruption, your claim, a rejection, or an offer.",
      },
      {
        id: "submission_confirmation",
        name: "Claim submission confirmation",
        help: "The message or receipt that shows when you first wrote to the airline.",
      },
    );
  }

  if (claim.status === "rejected") {
    items.push({
      id: "decision_record",
      name: "Rejection message",
      help: "The airline's written reason. A citation of extraordinary circumstances is not itself proof.",
    });
  }

  if (claim.status === "voucher") {
    items.push({
      id: "decision_record",
      name: "Voucher offer",
      help: "The offer itself, including any expiry date and whether cash was also offered.",
    });
  }

  const careMayMatter =
    eligibility?.status === "potentially_eligible" ||
    eligibility?.status === "unlikely_eligible" ||
    flight.disruption === "Cancelled" ||
    flight.disruption === "Denied boarding";
  if (careMayMatter) {
    items.push({
      id: "receipts",
      name: "Meal or hotel receipts",
      help: "Keep these if you paid because assistance was not provided. Receipts support reimbursement of those costs. They are not the fixed compensation amount.",
    });
  }

  return items;
}

function disruptionNoun(disruption: FlightInput["disruption"]): string {
  switch (disruption) {
    case "Delayed":
      return "delay";
    case "Cancelled":
      return "cancellation";
    case "Denied boarding":
      return "denied boarding";
    case "Missed connection":
      return "missed connection";
    default:
      return "disruption";
  }
}

function disruptionProofName(disruption: FlightInput["disruption"]): string {
  switch (disruption) {
    case "Cancelled":
      return "Cancellation notice";
    case "Denied boarding":
      return "Denied-boarding record";
    case "Missed connection":
      return "Connection and arrival record";
    default:
      return "Proof of delay";
  }
}

export function evidenceProgress(
  items: EvidenceItem[],
  checks: Partial<Record<EvidenceItem["id"], boolean>>,
): { ready: number; total: number } {
  return {
    ready: items.filter((item) => checks[item.id]).length,
    total: items.length,
  };
}
