import type { ClaimState, FlightInput } from "./types";

export function emptyFlight(): FlightInput {
  return {
    flightNumber: "",
    date: "",
    route: "",
    airline: "",
    departure: "",
    arrival: "",
    carrier: "",
    distance: "",
    reservationConfirmed: "",
    checkedInOnTime: "",
    disruption: "",
    cause: "",
    arrivalDelayText: "",
    arrivalDelayUnknown: false,
    cancellationNotice: "",
    rerouteStatus: "",
    rerouteDidNotDepartEarlier: false,
    rerouteEarlyText: "",
    rerouteEarlyUnknown: false,
    rerouteArrivalText: "",
    rerouteArrivalUnknown: false,
    deniedBoarding: "",
    reasonableGrounds: "",
    connectionBooking: "",
  };
}

export function emptyClaim(): ClaimState {
  return {
    status: null,
    submissionDate: "",
    submissionDateUnknown: false,
    rejectionReason: null,
    voucherChoice: null,
  };
}
