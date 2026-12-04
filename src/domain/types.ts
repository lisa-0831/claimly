export const DISRUPTIONS = [
  "Delayed",
  "Cancelled",
  "Denied boarding",
  "Missed connection",
] as const;

export type DisruptionType = (typeof DISRUPTIONS)[number];

export type Jurisdiction =
  | ""
  | "france"
  | "other_eu"
  | "eea_switzerland"
  | "other_non_eu"
  | "unknown";

export type CarrierLicence = "" | "eu" | "eea_switzerland" | "other" | "unknown";

export type DistanceCategory =
  | ""
  | "up_to_1500"
  | "between_1500_and_3500"
  | "over_3500"
  | "unknown";

export type YesNoUnknown = "" | "yes" | "no" | "unknown";

export type DisruptionCause =
  | ""
  | "unknown"
  | "airline_operational"
  | "extraordinary_claimed";

export type CancellationNotice =
  | ""
  | "at_least_14_days"
  | "from_7_to_13_days"
  | "less_than_7_days"
  | "unknown";

export type RerouteStatus = "" | "not_offered" | "offered" | "unknown";

export type DeniedBoardingKind = "" | "involuntary" | "voluntary" | "unknown";

export type ConnectionBooking = "" | "single" | "separate" | "unknown";

export type FlightInput = {
  flightNumber: string;
  date: string;
  route: string;
  airline: string;
  departure: Jurisdiction;
  arrival: Jurisdiction;
  carrier: CarrierLicence;
  distance: DistanceCategory;
  reservationConfirmed: YesNoUnknown;
  checkedInOnTime: YesNoUnknown;
  disruption: DisruptionType | "";
  cause: DisruptionCause;
  arrivalDelayText: string;
  arrivalDelayUnknown: boolean;
  cancellationNotice: CancellationNotice;
  rerouteStatus: RerouteStatus;
  rerouteDidNotDepartEarlier: boolean;
  rerouteEarlyText: string;
  rerouteEarlyUnknown: boolean;
  rerouteArrivalText: string;
  rerouteArrivalUnknown: boolean;
  deniedBoarding: DeniedBoardingKind;
  reasonableGrounds: YesNoUnknown;
  connectionBooking: ConnectionBooking;
};

export type ClaimStatusId = "not-yet" | "waiting" | "rejected" | "voucher";

export type RejectionReason =
  | "extraordinary_circumstances"
  | "outside_scope"
  | "delay_too_short"
  | "notice_or_rerouting"
  | "other"
  | "unknown";

export type VoucherChoice = "not_decided" | "accepted" | "declined";

export type ClaimState = {
  status: ClaimStatusId | null;
  submissionDate: string;
  submissionDateUnknown: boolean;
  rejectionReason: RejectionReason | null;
  voucherChoice: VoucherChoice | null;
};

export type AssessmentStatus =
  | "potentially_eligible"
  | "unlikely_eligible"
  | "more_information_needed"
  | "outside_eu261_scope"
  | "outside_supported_scope";

export type RuleReference = {
  citation: string;
  summary: string;
  sourceId: string;
};

export type CareExplanation = {
  summary: string;
};

export type CompensationEstimate = {
  amountEur: number;
  reduced: boolean;
  explanation: string;
};

export type EligibilityResult = {
  status: AssessmentStatus;
  compensation: CompensationEstimate | null;
  reasons: string[];
  missingInformation: string[];
  exceptions: string[];
  rules: RuleReference[];
  sourceIds: string[];
  care: CareExplanation;
  notes: string[];
};

export type EvidenceId =
  | "booking"
  | "boarding_pass"
  | "disruption_proof"
  | "airline_correspondence"
  | "submission_confirmation"
  | "decision_record"
  | "receipts";

export type EvidenceItem = {
  id: EvidenceId;
  name: string;
  help: string;
};

export type LetterKind =
  | "initial-claim"
  | "follow-up"
  | "reconsideration"
  | "voucher-clarification";

export type PlanLink = {
  href: string;
  label: string;
};

export type PlanAction = {
  id: string;
  title: string;
  detail: string;
  letter: LetterKind | null;
  link: PlanLink | null;
};

export type DgacGuidance = {
  recommended: boolean;
  mentioned: boolean;
  formUrl: string | null;
  infoUrl: string;
  thresholdIso: string | null;
  explanation: string;
};

export type NextStepPlan = {
  summary: string;
  actions: PlanAction[];
  letter: LetterKind | null;
  dgac: DgacGuidance;
  mediation: PlanLink | null;
};

export type FieldErrors = Partial<Record<string, string>>;
