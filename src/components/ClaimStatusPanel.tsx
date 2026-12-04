import { addCalendarMonths, formatDisplayDate, twoCalendarMonthsComplete } from "../domain/dates";
import { compensationHeadline, STATUS_LABEL } from "../domain/eligibility";
import { isIsoDate } from "../domain/dates";
import type { ClaimState, EligibilityResult, FieldErrors, FlightInput, RejectionReason, VoucherChoice } from "../domain/types";
import { ClockIcon, FileXIcon, SendIcon, TicketIcon } from "./Icons";
import { ErrorSummary, PageIntro, PrimaryButton, StickyAction } from "./Chrome";

const options = [
  { id: "not-yet" as const, title: "Not yet", description: "Start with a request to the airline.", icon: <SendIcon size={17} /> },
  { id: "waiting" as const, title: "Submitted, still waiting", description: "No response to your claim yet.", icon: <ClockIcon size={17} /> },
  { id: "rejected" as const, title: "Rejected", description: "Review the reason and your options.", icon: <FileXIcon size={17} /> },
  { id: "voucher" as const, title: "Offered a voucher", description: "Check the offer before you decide.", icon: <TicketIcon size={17} /> },
];

const rejectionReasons: { value: RejectionReason; label: string }[] = [
  { value: "extraordinary_circumstances", label: "Airline cited extraordinary circumstances" },
  { value: "outside_scope", label: "Airline said the flight is outside EU261" },
  { value: "delay_too_short", label: "Airline said the delay was too short" },
  { value: "notice_or_rerouting", label: "Airline cited notice or rerouting" },
  { value: "other", label: "Another reason" },
  { value: "unknown", label: "I don't know the reason" },
];

const voucherChoices: { value: VoucherChoice; label: string }[] = [
  { value: "not_decided", label: "I have not decided" },
  { value: "accepted", label: "I accepted the voucher" },
  { value: "declined", label: "I declined the voucher" },
];

export function ClaimStatusPanel({
  flight,
  claim,
  result,
  errors,
  showErrors,
  today,
  onChange,
  onBack,
  onNext,
}: {
  flight: FlightInput;
  claim: ClaimState;
  result: EligibilityResult;
  errors: FieldErrors;
  showErrors: boolean;
  today: string;
  onChange: (patch: Partial<ClaimState>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const headline = compensationHeadline(result);
  const needsDate = claim.status === "waiting" || claim.status === "rejected";

  return (
    <>
      <PageIntro
        desktopLabel="STEP 03 / CLAIM STATUS"
        description="Your answer changes the suggested next step. It does not change the eligibility result."
        mobileDescription="This chooses the next step. The eligibility result stays as it is."
        mobileTitle="Have you contacted the airline?"
        title="Have you already contacted the airline?"
      />

      <div className="editorial-grid claim-layout">
        <section className="main-column">
          <div className="status-list">
            {options.map((option) => {
              const active = claim.status === option.id;
              return (
                <div className={`status-option ${active ? "active" : ""}`} key={option.id}>
                  <button
                    aria-pressed={active}
                    className="status-trigger"
                    onClick={() => onChange({ status: option.id })}
                    type="button"
                  >
                    <span className="status-icon">{option.icon}</span>
                    <span className="status-copy">
                      <strong>{option.title}</strong>
                      <small>{option.description}</small>
                    </span>
                    <span className="radio-indicator" aria-hidden="true" />
                  </button>
                  {active && needsDate && option.id === claim.status && (
                    <DateDetail
                      claim={claim}
                      error={showErrors ? errors.submissionDate : undefined}
                      flightDate={flight.date}
                      onChange={onChange}
                      today={today}
                    />
                  )}
                  {active && claim.status === "rejected" && (
                    <div className="waiting-detail">
                      <label className="field">
                        <span className="field-label">REJECTION REASON</span>
                        <div className="input-shell">
                          <select
                            aria-invalid={Boolean(showErrors && errors.rejectionReason)}
                            onChange={(event) =>
                              onChange({ rejectionReason: event.target.value as RejectionReason })
                            }
                            value={claim.rejectionReason ?? ""}
                          >
                            <option value="">Select</option>
                            {rejectionReasons.map((reason) => (
                              <option key={reason.value} value={reason.value}>
                                {reason.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        {showErrors && errors.rejectionReason && (
                          <span className="field-error">{errors.rejectionReason}</span>
                        )}
                      </label>
                    </div>
                  )}
                  {active && claim.status === "voucher" && (
                    <div className="waiting-detail">
                      <label className="field">
                        <span className="field-label">HAVE YOU ACCEPTED THE VOUCHER?</span>
                        <div className="input-shell">
                          <select
                            aria-invalid={Boolean(showErrors && errors.voucherChoice)}
                            onChange={(event) =>
                              onChange({ voucherChoice: event.target.value as VoucherChoice })
                            }
                            value={claim.voucherChoice ?? ""}
                          >
                            <option value="">Select</option>
                            {voucherChoices.map((choice) => (
                              <option key={choice.value} value={choice.value}>
                                {choice.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        {showErrors && errors.voucherChoice && (
                          <span className="field-error">{errors.voucherChoice}</span>
                        )}
                      </label>
                      <div className="guidance-callout">
                        <strong>Accepting a voucher is a choice.</strong>
                        <span>It is not automatically another payment, and it is not recorded here as a waiver unless you say you accepted it.</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <ErrorSummary errors={showErrors && errors.status ? [errors.status] : []} />
          <div className="desktop-actions">
            <PrimaryButton onClick={onBack} secondary>
              Back
            </PrimaryButton>
            <PrimaryButton onClick={onNext}>See my next steps</PrimaryButton>
          </div>
        </section>

        <aside className="margin-column">
          <div className="dossier-ledger">
            <span className="mono-label muted">YOUR CHECK SO FAR</span>
            <div className="ledger-status">
              <span className={`status-badge ${result.status === "potentially_eligible" ? "" : result.status === "unlikely_eligible" ? "is-warn" : "is-neutral"}`}>
                <span>{STATUS_LABEL[result.status]}</span>
              </span>
            </div>
            <strong className="ledger-amount">{headline ?? "No fixed amount"}</strong>
            <dl className="ledger-meta">
              <div>
                <dt>FLIGHT</dt>
                <dd>{flight.flightNumber}</dd>
              </div>
              <div>
                <dt>DATE</dt>
                <dd>{formatDisplayDate(flight.date)}</dd>
              </div>
              <div>
                <dt>ROUTE</dt>
                <dd>{flight.route}</dd>
              </div>
              <div>
                <dt>DELAY</dt>
                <dd>{flight.arrivalDelayUnknown ? "Unknown" : flight.arrivalDelayText || "—"}</dd>
              </div>
            </dl>
            <div className="hairline" />
            <p className="ledger-footnote">{result.rules[0]?.citation ?? "No compensation rule is cited for this result."}</p>
          </div>
        </aside>
      </div>

      <StickyAction note="Next: evidence and resolution routes" onClick={onNext}>
        See my next steps
      </StickyAction>
    </>
  );
}

function DateDetail({
  claim,
  flightDate,
  today,
  error,
  onChange,
}: {
  claim: ClaimState;
  flightDate: string;
  today: string;
  error?: string;
  onChange: (patch: Partial<ClaimState>) => void;
}) {
  const known = !claim.submissionDateUnknown && isIsoDate(claim.submissionDate);
  const threshold = known ? addCalendarMonths(claim.submissionDate, 2) : null;
  const complete = known && threshold ? twoCalendarMonthsComplete(claim.submissionDate, today) : false;

  return (
    <div className="waiting-detail">
      <label className="field">
        <span className="field-label">WHEN DID YOU SUBMIT?</span>
        <div className="input-shell">
          <input
            aria-invalid={Boolean(error)}
            disabled={claim.submissionDateUnknown}
            max={today}
            min={isIsoDate(flightDate) ? flightDate : undefined}
            onChange={(event) => onChange({ submissionDate: event.target.value, submissionDateUnknown: false })}
            type="date"
            value={claim.submissionDate}
          />
        </div>
        {error && <span className="field-error">{error}</span>}
      </label>
      <label className="inline-check">
        <input
          checked={claim.submissionDateUnknown}
          onChange={(event) => onChange({ submissionDateUnknown: event.target.checked })}
          type="checkbox"
        />
        <span>I don't know the submission date</span>
      </label>
      <div className="guidance-callout">
        <strong>
          {claim.submissionDateUnknown
            ? "The two-month wait cannot be calculated yet."
            : threshold
              ? complete
                ? `Two calendar months were complete on ${formatDisplayDate(threshold)}.`
                : `Two calendar months are complete on ${formatDisplayDate(threshold)}.`
              : "Enter the submission date to calculate two calendar months."}
        </strong>
        <span>This is a calendar-month count, not 60 days. It does not by itself open a DGAC report.</span>
      </div>
    </div>
  );
}
