import { useState, type ReactNode } from "react";
import { DEMO_SCENARIOS } from "../data/demoScenarios";
import { calculateArrivalDelay, delayFieldMessage, parseDelay } from "../domain/delayParser";
import type { FieldErrors, FlightInput } from "../domain/types";
import { CalendarIcon, CheckIcon, ClockIcon, PlaneIcon, RouteIcon } from "./Icons";
import { DesktopAction, ErrorSummary, PageIntro, StickyAction } from "./Chrome";

const jurisdictions = [
  { value: "france", label: "France" },
  { value: "other_eu", label: "Another EU Member State" },
  { value: "eea_switzerland", label: "Iceland, Norway, Liechtenstein, or Switzerland" },
  { value: "other_non_eu", label: "United Kingdom or another non-EU country" },
  { value: "unknown", label: "Unknown" },
];

const carriers = [
  { value: "eu", label: "An EU Member State" },
  { value: "eea_switzerland", label: "Norway, Iceland, or Switzerland" },
  { value: "other", label: "Somewhere else" },
  { value: "unknown", label: "Unknown" },
];

const distances = [
  { value: "up_to_1500", label: "1,500 km or less" },
  { value: "between_1500_and_3500", label: "More than 1,500 km, up to 3,500 km" },
  { value: "over_3500", label: "More than 3,500 km" },
  { value: "unknown", label: "Unknown" },
];

const yesNoUnknown = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unknown", label: "Unknown" },
];

const causes = [
  { value: "unknown", label: "Unknown" },
  { value: "airline_operational", label: "Airline operational issue" },
  { value: "extraordinary_claimed", label: "Airline cited extraordinary circumstances" },
];

const notices = [
  { value: "at_least_14_days", label: "14 days or more before departure" },
  { value: "from_7_to_13_days", label: "7 to 13 days before departure" },
  { value: "less_than_7_days", label: "Less than 7 days before departure" },
  { value: "unknown", label: "Unknown" },
];

const reroutes = [
  { value: "not_offered", label: "No" },
  { value: "offered", label: "Yes" },
  { value: "unknown", label: "Unknown" },
];

const deniedKinds = [
  { value: "involuntary", label: "No, it was against my will" },
  { value: "voluntary", label: "Yes, I volunteered to give up my seat" },
  { value: "unknown", label: "Unknown" },
];

const bookings = [
  { value: "single", label: "One booking" },
  { value: "separate", label: "Separate tickets" },
  { value: "unknown", label: "Unknown" },
];

const disruptions = ["Delayed", "Cancelled", "Denied boarding", "Missed connection"] as const;

export function FlightDetails({
  flight,
  errors,
  showErrors,
  demoId,
  demoDescription,
  onChange,
  onLoadDemo,
  onNext,
}: {
  flight: FlightInput;
  errors: FieldErrors;
  showErrors: boolean;
  demoId: string | null;
  demoDescription: string | null;
  onChange: (patch: Partial<FlightInput>) => void;
  onLoadDemo: (id: string) => void;
  onNext: () => void;
}) {
  const [showMobileHelper, setShowMobileHelper] = useState(false);
  const error = (key: string) => (showErrors ? errors[key] : undefined);
  const delayMatters =
    flight.disruption === "" ||
    flight.disruption === "Delayed" ||
    (flight.disruption === "Missed connection" && flight.connectionBooking !== "separate");
  const noticeMatters =
    flight.disruption === "Cancelled" &&
    (flight.cancellationNotice === "from_7_to_13_days" ||
      flight.cancellationNotice === "less_than_7_days");

  return (
    <>
      <PageIntro
        desktopLabel="STEP 01 / FLIGHT DETAILS"
        description="Enter the facts the regulation actually uses. Route text is not treated as proof of jurisdiction or distance."
        mobileDescription="Enter the facts used by the regulation. Nothing is inferred from the route text."
        mobileTitle="What happened to your flight?"
        title="Your flight was disrupted. Let's check what you're owed."
      />

      {demoDescription && (
        <div className="demo-banner" role="note">
          <strong>Fictional demo. Not a real flight or claim.</strong>
          <p>{demoDescription}</p>
        </div>
      )}

      <div className="editorial-grid detail-layout">
        <section className="main-column">
          <div className="section-bar">
            <h2>Your flight</h2>
            <span className="mono-label muted">REQUIRED FOR A RESULT</span>
          </div>

          <div className="form-stack">
            <SelectField
              error={error("demo")}
              label="START FROM"
              onChange={onLoadDemo}
              options={DEMO_SCENARIOS.map((scenario) => ({
                value: scenario.id,
                label: scenario.label,
              }))}
              placeholder="Blank check"
              value={demoId ?? ""}
            />

            <div className="two-cols">
              <TextField
                error={error("flightNumber")}
                icon={<PlaneIcon size={15} />}
                label="FLIGHT NUMBER"
                mono
                onChange={(flightNumber) => onChange({ flightNumber })}
                value={flight.flightNumber}
              />
              <TextField
                error={error("date")}
                icon={<CalendarIcon size={15} />}
                label="DATE"
                mono
                onChange={(date) => onChange({ date })}
                type="date"
                value={flight.date}
              />
            </div>
            <TextField
              error={error("route")}
              icon={<RouteIcon size={15} />}
              label="ROUTE"
              onChange={(route) => onChange({ route })}
              value={flight.route}
            />
            <TextField
              error={error("airline")}
              icon={<PlaneIcon size={15} />}
              label="OPERATING AIRLINE"
              onChange={(airline) => onChange({ airline })}
              value={flight.airline}
            />

            <div className="hairline" />
            <p className="arrival-hint">
              Choose the region and the operating carrier yourself. This check does not look up the flight.
            </p>
            <div className="two-cols">
              <SelectField
                error={error("departure")}
                label="DEPARTURE REGION"
                onChange={(departure) => onChange({ departure: departure as FlightInput["departure"] })}
                options={jurisdictions}
                value={flight.departure}
              />
              <SelectField
                error={error("arrival")}
                label="ARRIVAL REGION"
                onChange={(arrival) => onChange({ arrival: arrival as FlightInput["arrival"] })}
                options={jurisdictions}
                value={flight.arrival}
              />
              <SelectField
                error={error("carrier")}
                label="OPERATING CARRIER LICENCE"
                onChange={(carrier) => onChange({ carrier: carrier as FlightInput["carrier"] })}
                options={carriers}
                value={flight.carrier}
              />
              <SelectField
                error={error("distance")}
                label="FLIGHT DISTANCE"
                onChange={(distance) => onChange({ distance: distance as FlightInput["distance"] })}
                options={distances}
                value={flight.distance}
              />
              <SelectField
                error={error("reservationConfirmed")}
                label="CONFIRMED RESERVATION"
                onChange={(reservationConfirmed) =>
                  onChange({ reservationConfirmed: reservationConfirmed as FlightInput["reservationConfirmed"] })
                }
                options={yesNoUnknown}
                value={flight.reservationConfirmed}
              />
              {flight.disruption !== "Cancelled" && (
                <SelectField
                  error={error("checkedInOnTime")}
                  label="CHECKED IN ON TIME"
                  onChange={(checkedInOnTime) =>
                    onChange({ checkedInOnTime: checkedInOnTime as FlightInput["checkedInOnTime"] })
                  }
                  options={yesNoUnknown}
                  value={flight.checkedInOnTime}
                />
              )}
            </div>

            <fieldset className="disruptions">
              <legend className="field-label">WHAT HAPPENED?</legend>
              <div className="choice-grid">
                {disruptions.map((item) => {
                  const selected = flight.disruption === item;
                  return (
                    <button
                      aria-pressed={selected}
                      className={selected ? "selected" : ""}
                      key={item}
                      onClick={() => onChange({ disruption: item })}
                      type="button"
                    >
                      {selected && <CheckIcon size={13} />}
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
              {error("disruption") && <span className="field-error">{error("disruption")}</span>}
            </fieldset>

            {flight.disruption !== "" && flight.disruption !== "Denied boarding" && (
              <SelectField
                error={error("cause")}
                label="CAUSE, IF YOU KNOW IT"
                onChange={(cause) => onChange({ cause: cause as FlightInput["cause"] })}
                options={causes}
                value={flight.cause}
              />
            )}

            {flight.disruption === "Denied boarding" && (
              <div className="conditional-panel">
                <SelectField
                  error={error("deniedBoarding")}
                  label="DID YOU VOLUNTEER TO GIVE UP YOUR SEAT?"
                  onChange={(deniedBoarding) =>
                    onChange({ deniedBoarding: deniedBoarding as FlightInput["deniedBoarding"] })
                  }
                  options={deniedKinds}
                  value={flight.deniedBoarding}
                />
                {flight.deniedBoarding === "involuntary" && (
                  <>
                    <SelectField
                      error={error("reasonableGrounds")}
                      label="REFUSED FOR HEALTH, SAFETY, SECURITY, OR DOCUMENTS?"
                      onChange={(reasonableGrounds) =>
                        onChange({ reasonableGrounds: reasonableGrounds as FlightInput["reasonableGrounds"] })
                      }
                      options={yesNoUnknown}
                      value={flight.reasonableGrounds}
                    />
                    <SelectField
                      error={error("cause")}
                      label="CAUSE, IF YOU KNOW IT"
                      onChange={(cause) => onChange({ cause: cause as FlightInput["cause"] })}
                      options={causes}
                      value={flight.cause}
                    />
                  </>
                )}
              </div>
            )}

            {flight.disruption === "Cancelled" && (
              <div className="conditional-panel">
                <SelectField
                  error={error("cancellationNotice")}
                  label="WHEN WERE YOU TOLD?"
                  onChange={(cancellationNotice) =>
                    onChange({ cancellationNotice: cancellationNotice as FlightInput["cancellationNotice"] })
                  }
                  options={notices}
                  value={flight.cancellationNotice}
                />
                {noticeMatters && (
                  <SelectField
                    error={error("rerouteStatus")}
                    label="WERE YOU OFFERED REROUTING?"
                    onChange={(rerouteStatus) =>
                      onChange({ rerouteStatus: rerouteStatus as FlightInput["rerouteStatus"] })
                    }
                    options={reroutes}
                    value={flight.rerouteStatus}
                  />
                )}
                {noticeMatters && flight.rerouteStatus === "offered" && (
                  <>
                    <TextField
                      error={error("rerouteEarly")}
                      icon={<ClockIcon size={15} />}
                      label="HOW MUCH EARLIER DID THE ALTERNATIVE DEPART?"
                      mono
                      onChange={(rerouteEarlyText) =>
                        onChange({
                          rerouteEarlyText,
                          rerouteDidNotDepartEarlier: false,
                          rerouteEarlyUnknown: false,
                        })
                      }
                      value={flight.rerouteEarlyText}
                    />
                    <label className="inline-check">
                      <input
                        checked={flight.rerouteDidNotDepartEarlier}
                        onChange={(event) =>
                          onChange({
                            rerouteDidNotDepartEarlier: event.target.checked,
                            rerouteEarlyUnknown: false,
                          })
                        }
                        type="checkbox"
                      />
                      <span>It did not depart earlier</span>
                    </label>
                    <label className="inline-check">
                      <input
                        checked={flight.rerouteEarlyUnknown}
                        onChange={(event) =>
                          onChange({
                            rerouteEarlyUnknown: event.target.checked,
                            rerouteDidNotDepartEarlier: false,
                          })
                        }
                        type="checkbox"
                      />
                      <span>I don't know how much earlier it departed</span>
                    </label>
                    <TextField
                      error={error("rerouteArrival")}
                      icon={<ClockIcon size={15} />}
                      label="HOW LATE DID THE ALTERNATIVE ARRIVE?"
                      mono
                      onChange={(rerouteArrivalText) =>
                        onChange({ rerouteArrivalText, rerouteArrivalUnknown: false })
                      }
                      value={flight.rerouteArrivalText}
                    />
                    <label className="inline-check">
                      <input
                        checked={flight.rerouteArrivalUnknown}
                        onChange={(event) => onChange({ rerouteArrivalUnknown: event.target.checked })}
                        type="checkbox"
                      />
                      <span>I don't know the alternative arrival delay</span>
                    </label>
                  </>
                )}
              </div>
            )}

            {flight.disruption === "Missed connection" && (
              <SelectField
                error={error("connectionBooking")}
                label="WERE THE FLIGHTS ON ONE BOOKING?"
                onChange={(connectionBooking) =>
                  onChange({ connectionBooking: connectionBooking as FlightInput["connectionBooking"] })
                }
                options={bookings}
                value={flight.connectionBooking}
              />
            )}

            {delayMatters && flight.disruption !== "" && (
              <div className="arrival-row">
                <TextField
                  error={error("arrivalDelay")}
                  icon={<ClockIcon size={15} />}
                  label="ARRIVAL DELAY AT FINAL DESTINATION"
                  mono
                  onChange={(arrivalDelayText) => onChange({ arrivalDelayText, arrivalDelayUnknown: false })}
                  testId="arrival-delay"
                  value={flight.arrivalDelayText}
                />
                <label className="inline-check">
                  <input
                    checked={flight.arrivalDelayUnknown}
                    onChange={(event) => onChange({ arrivalDelayUnknown: event.target.checked })}
                    type="checkbox"
                  />
                  <span>I don't know the arrival delay</span>
                </label>
              </div>
            )}
            {delayMatters && flight.disruption !== "" && (
              <p className="arrival-hint">Measured at your final destination, not at departure. Use 4h 30m or 270 minutes.</p>
            )}
          </div>

          <ErrorSummary errors={showErrors ? Object.values(errors).filter(Boolean) as string[] : []} />
          <DesktopAction note="Free. No account needed. Nothing is stored." onClick={onNext}>
            Check my eligibility
          </DesktopAction>
        </section>

        <aside className="margin-column">
          {delayMatters ? (
            <DelayHelper idPrefix="desk" onApply={onChange} />
          ) : (
            <div className="editorial-note">
              <strong>Arrival delay is not the test for this disruption.</strong>
              <p>Cancellation and the volunteering question use the fields in the form.</p>
            </div>
          )}
          <div className="hairline" />
          <div className="editorial-note">
            <strong>Not a lookup. A rules-based check.</strong>
            <p>Your result uses the answers above. Every conclusion names the rule it relies on.</p>
          </div>
        </aside>

        {delayMatters && (
          <button className="mobile-ai" onClick={() => setShowMobileHelper((open) => !open)} type="button">
            <ClockIcon size={15} />
            <span>Not sure of the length? Calculate it from the arrival times.</span>
          </button>
        )}
        {delayMatters && showMobileHelper && (
          <div className="mobile-helper">
            <DelayHelper idPrefix="mobile" onApply={onChange} />
          </div>
        )}
      </div>

      <StickyAction note="Free · No account needed" onClick={onNext}>
        Check eligibility
      </StickyAction>
    </>
  );
}

function DelayHelper({
  idPrefix,
  onApply,
}: {
  idPrefix: string;
  onApply: (patch: Partial<FlightInput>) => void;
}) {
  const [scheduled, setScheduled] = useState("");
  const [actual, setActual] = useState("");
  const [typed, setTyped] = useState("");
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");

  const calculateTimes = () => {
    const result = calculateArrivalDelay(scheduled, actual);
    if (!result.ok) {
      setPreview("");
      setMessage(delayFieldMessage(result.reason));
      return;
    }
    setPreview(result.text);
    setMessage(`Calculated ${result.text}. It is not applied until you use it.`);
  };

  const checkTyped = () => {
    const result = parseDelay(typed);
    if (!result.ok) {
      setPreview("");
      setMessage(delayFieldMessage(result.reason));
      return;
    }
    setPreview(result.text);
    setMessage(`Read as ${result.text}. It is not applied until you use it.`);
  };

  const apply = () => {
    if (!preview) {
      setMessage("Calculate a delay first. Nothing was filled in.");
      return;
    }
    onApply({ arrivalDelayText: preview, arrivalDelayUnknown: false });
    setMessage(`Applied ${preview}. You can still edit the arrival delay.`);
  };

  return (
    <div className="helper-panel">
      <div className="helper-title">
        <ClockIcon size={14} />
        <span className="mono-label">DELAY HELPER · OPTIONAL</span>
      </div>
      <h3>Enter the scheduled and actual arrival. The delay is calculated, then you can edit it.</h3>
      <label className="field" htmlFor={`${idPrefix}-scheduled`}>
        <span className="field-label">SCHEDULED ARRIVAL</span>
        <input
          id={`${idPrefix}-scheduled`}
          onChange={(event) => setScheduled(event.target.value)}
          type="datetime-local"
          value={scheduled}
        />
      </label>
      <label className="field" htmlFor={`${idPrefix}-actual`}>
        <span className="field-label">ACTUAL ARRIVAL</span>
        <input
          id={`${idPrefix}-actual`}
          onChange={(event) => setActual(event.target.value)}
          type="datetime-local"
          value={actual}
        />
      </label>
      <button className="text-action" onClick={calculateTimes} type="button">
        <span>Calculate from arrival times</span>
      </button>
      <label className="field" htmlFor={`${idPrefix}-typed`}>
        <span className="field-label">OR TYPE A DURATION</span>
        <input
          id={`${idPrefix}-typed`}
          onChange={(event) => setTyped(event.target.value)}
          placeholder="4h 30m or 270 minutes"
          value={typed}
        />
      </label>
      <button className="text-action" data-testid={`${idPrefix}-check-duration`} onClick={checkTyped} type="button">
        <span>Check this duration</span>
      </button>
      {preview && <p className="helper-preview">Ready to apply: {preview}</p>}
      {message && <p className="helper-message">{message}</p>}
      <button className="text-action" data-testid={`${idPrefix}-apply-delay`} onClick={apply} type="button">
        <span>Use this delay</span>
      </button>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  mono = false,
  icon,
  error,
  testId,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  mono?: boolean;
  icon?: ReactNode;
  error?: string;
  testId?: string;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <div className="input-shell">
        {icon && <span className="input-icon">{icon}</span>}
        <input
          aria-invalid={Boolean(error)}
          className={mono ? "input-mono" : ""}
          data-testid={testId}
          onChange={(event) => onChange(event.target.value)}
          type={type}
          value={value}
        />
      </div>
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  error,
  placeholder = "Select",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  error?: string;
  placeholder?: string;
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <div className="input-shell">
        <select aria-invalid={Boolean(error)} onChange={(event) => onChange(event.target.value)} value={value}>
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}
