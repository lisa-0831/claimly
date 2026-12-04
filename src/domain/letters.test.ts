import { describe, expect, it } from "vitest";
import { emptyClaim, emptyFlight } from "./defaults";
import { assessEligibility } from "./eligibility";
import { copyText, letterFilename, renderLetter } from "./letters";
import type { FlightInput } from "./types";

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

describe("letters", () => {
  it("uses the entered flight and leaves unknown identity as placeholders", () => {
    const eligibility = assessEligibility(flight, "2026-12-03");
    const letter = renderLetter("initial-claim", flight, emptyClaim(), eligibility);
    expect(letter).toContain("NW 452");
    expect(letter).toContain("Paris CDG → New York JFK");
    expect(letter).toContain("Northwind Air");
    expect(letter).toContain("4h 35m");
    expect(letter).toContain("EUR 600");
    expect(letter).toContain("[YOUR FULL NAME]");
    expect(letter).toContain("[BOOKING REFERENCE]");
    expect(letter).toContain("Kind regards");
    expect(letter).not.toContain("Please reply in writing");
    expect(letter).not.toContain("This draft has not been sent");
    expect(letter).not.toContain("Draft prepared in Claimly");
    expect(letter).not.toContain("ABC123");
    expect(letterFilename("NW 452", "initial-claim")).toBe("NW452-initial-claim.txt");
  });

  it("changes the draft with the claim status and does not report a failed copy as success", async () => {
    const eligibility = assessEligibility(flight, "2026-12-03");
    const followUp = renderLetter(
      "follow-up",
      flight,
      { ...emptyClaim(), status: "waiting", submissionDate: "2026-10-22" },
      eligibility,
    );
    expect(followUp).toContain("Oct 22, 2026");
    expect(followUp).not.toContain("arrived 4h 30m");
    expect(followUp).not.toContain("Please reply in writing");
    const rejected = renderLetter(
      "reconsideration",
      flight,
      {
        ...emptyClaim(),
        status: "rejected",
        submissionDate: "2026-10-22",
        rejectionReason: "extraordinary_circumstances",
      },
      eligibility,
    );
    expect(rejected).toMatch(/extraordinary circumstances/i);
    expect(rejected).not.toContain("This draft has not been sent");
    expect(rejected).not.toContain("Draft prepared in Claimly");
    const accepted = renderLetter(
      "voucher-clarification",
      flight,
      { ...emptyClaim(), status: "voucher", voucherChoice: "accepted" },
      eligibility,
    );
    expect(accepted).toMatch(/does not ask for a second payment/i);
    expect(await copyText("hello", null)).toBe("unavailable");
    expect(
      await copyText("hello", {
        writeText: async () => {
          throw new Error("denied");
        },
      }),
    ).toBe("failed");
    expect(await copyText("hello", { writeText: async () => undefined })).toBe("copied");
  });
});
