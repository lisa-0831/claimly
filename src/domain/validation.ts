import { isIsoDate } from "./dates";
import { delayFieldMessage, parseDelay } from "./delayParser";
import type { ClaimState, FieldErrors, FlightInput } from "./types";

export function validateFlight(flight: FlightInput, today: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!flight.flightNumber.trim()) errors.flightNumber = "Enter the flight number.";
  if (!flight.date) errors.date = "Enter the flight date.";
  else if (!isIsoDate(flight.date)) errors.date = "Enter a real calendar date.";
  else if (flight.date > today) {
    errors.date = "This date is still in the future. Use a flight that has already operated.";
  }
  if (!flight.route.trim()) errors.route = "Enter the route.";
  if (!flight.airline.trim()) errors.airline = "Enter the operating airline.";
  if (!flight.departure) errors.departure = "Select the departure region.";
  if (!flight.arrival) errors.arrival = "Select the arrival region.";
  if (!flight.carrier) errors.carrier = "Select where the operating carrier is licensed.";
  if (!flight.distance) errors.distance = "Select a distance category, or Unknown.";
  if (!flight.reservationConfirmed) {
    errors.reservationConfirmed = "Select whether the reservation was confirmed.";
  }
  if (!flight.disruption) errors.disruption = "Select what happened.";

  if (flight.disruption && flight.disruption !== "Cancelled" && flight.disruption !== "Denied boarding") {
    if (!flight.checkedInOnTime) errors.checkedInOnTime = "Select whether check-in was on time.";
  }
  if (flight.disruption === "Denied boarding") {
    if (!flight.checkedInOnTime) errors.checkedInOnTime = "Select whether check-in was on time.";
    if (!flight.deniedBoarding) errors.deniedBoarding = "Select whether boarding was refused against your will.";
    if (flight.deniedBoarding === "involuntary" && !flight.reasonableGrounds) {
      errors.reasonableGrounds = "Select whether health, safety, security, or documents were the reason.";
    }
  }

  if (flight.disruption === "Missed connection" && !flight.connectionBooking) {
    errors.connectionBooking = "Select whether the flights were on one booking.";
  }

  const delayNeeded =
    flight.disruption === "Delayed" ||
    (flight.disruption === "Missed connection" && flight.connectionBooking === "single");
  if (delayNeeded && !flight.arrivalDelayUnknown) {
    const parsed = parseDelay(flight.arrivalDelayText);
    if (!parsed.ok) errors.arrivalDelay = delayFieldMessage(parsed.reason);
  }

  const causeNeeded =
    flight.disruption === "Delayed" ||
    flight.disruption === "Cancelled" ||
    (flight.disruption === "Missed connection" && flight.connectionBooking === "single") ||
    (flight.disruption === "Denied boarding" && flight.deniedBoarding === "involuntary");
  if (causeNeeded && !flight.cause) {
    errors.cause = "Select what you know about the cause, or Unknown.";
  }

  if (flight.disruption === "Cancelled") {
    if (!flight.cancellationNotice) {
      errors.cancellationNotice = "Select when you were told about the cancellation.";
    } else if (
      flight.cancellationNotice === "from_7_to_13_days" ||
      flight.cancellationNotice === "less_than_7_days"
    ) {
      if (!flight.rerouteStatus) errors.rerouteStatus = "Select whether rerouting was offered.";
      if (flight.rerouteStatus === "offered") {
        if (!flight.rerouteEarlyUnknown && !flight.rerouteDidNotDepartEarlier) {
          const early = parseDelay(flight.rerouteEarlyText);
          if (!early.ok) {
            errors.rerouteEarly =
              early.reason === "empty"
                ? "Enter how much earlier it departed, mark that it was not earlier, or mark this unknown."
                : delayFieldMessage(early.reason);
          }
        }
        if (!flight.rerouteArrivalUnknown) {
          const arrival = parseDelay(flight.rerouteArrivalText);
          if (!arrival.ok) {
            errors.rerouteArrival =
              arrival.reason === "empty"
                ? "Enter how late the alternative arrived, or mark it unknown."
                : delayFieldMessage(arrival.reason);
          }
        }
      }
    }
  }

  return errors;
}

export function validateClaim(
  claim: ClaimState,
  flightDate: string,
  today: string,
): FieldErrors {
  const errors: FieldErrors = {};
  if (!claim.status) errors.status = "Select the current status of your claim.";
  const needsDate = claim.status === "waiting" || claim.status === "rejected";
  if (needsDate && !claim.submissionDateUnknown) {
    if (!claim.submissionDate) {
      errors.submissionDate = "Enter the date you submitted the claim, or mark it as unknown.";
    } else if (!isIsoDate(claim.submissionDate)) {
      errors.submissionDate = "Enter a real submission date.";
    } else if (claim.submissionDate > today) {
      errors.submissionDate = "The submission date cannot be in the future.";
    } else if (isIsoDate(flightDate) && claim.submissionDate < flightDate) {
      errors.submissionDate = "The submission date is before the flight date.";
    }
  }
  if (claim.status === "rejected" && !claim.rejectionReason) {
    errors.rejectionReason = "Select the rejection reason, or that you do not know it.";
  }
  if (claim.status === "voucher" && !claim.voucherChoice) {
    errors.voucherChoice = "Select whether you have accepted the voucher.";
  }
  return errors;
}

export function canOpenStep(
  step: number,
  flight: FlightInput,
  claim: ClaimState,
  today: string,
): boolean {
  if (step <= 0) return true;
  if (Object.keys(validateFlight(flight, today)).length > 0) return false;
  if (step <= 2) return true;
  return Object.keys(validateClaim(claim, flight.date, today)).length === 0;
}
