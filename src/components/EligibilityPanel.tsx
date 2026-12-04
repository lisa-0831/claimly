import { useState } from "react";
import { compensationHeadline, STATUS_LABEL } from "../domain/eligibility";
import { SOURCES, type SourceId } from "../domain/sources";
import type { EligibilityResult, FlightInput } from "../domain/types";
import { formatDisplayDate } from "../domain/dates";
import { AlertTriangleIcon, CareIcon, CheckCircleIcon } from "./Icons";
import { DesktopAction, PageIntro, StickyAction } from "./Chrome";

export function EligibilityPanel({
  flight,
  result,
  onNext,
}: {
  flight: FlightInput;
  result: EligibilityResult;
  onNext: () => void;
}) {
  const [ruleOpen, setRuleOpen] = useState(true);
  const [warningOpen, setWarningOpen] = useState(true);
  const headline = compensationHeadline(result);
  const primary = result.rules[0];
  const summary = `${flight.flightNumber || "Flight"} · ${flight.route || "Route"} · ${formatDisplayDate(flight.date)}`;

  return (
    <>
      <PageIntro
        desktopLabel="STEP 02 / ELIGIBILITY"
        description={`An assessment for ${summary}. It is conditional and it is not a decision that you will be paid.`}
        mobileDescription={summary}
        title="Here's what the rules say."
      />

      <div className="editorial-grid eligibility-layout">
        <section className="main-column">
          <div className="determination-block">
            <span className={`status-badge ${badgeClass(result.status)}`} data-testid="eligibility-status">
              {result.status === "potentially_eligible" && <CheckCircleIcon size={13} />}
              <span>{STATUS_LABEL[result.status]}</span>
            </span>
            <div className="estimate">
              <strong className={`estimate-figure ${headline ? "" : "no-amount"}`} data-testid="compensation">
                {headline ?? "No fixed amount"}
              </strong>
              <span className="estimate-caption">
                {result.compensation?.explanation ??
                  "No conditional compensation figure follows from these answers."}
              </span>
            </div>
          </div>

          <div className="hairline" />

          <div className="reason-block">
            <span className="mono-label muted">WHY</span>
            {result.reasons.map((reason) => (
              <p key={reason}>{reason}</p>
            ))}
            {result.missingInformation.length > 0 && (
              <ul className="missing-list">
                {result.missingInformation.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>

          {primary && (
            <div className="desktop-only legal-citation">
              <RuleBody rule={primary} />
            </div>
          )}

          {primary && (
            <button className="mobile-disclosure" onClick={() => setRuleOpen((open) => !open)} type="button">
              <div className="disclosure-head">
                <strong>{primary.citation}</strong>
                <span className="mono-label">{ruleOpen ? "−" : "+"}</span>
              </div>
              {ruleOpen && (
                <div className="disclosure-body">
                  <RuleBody rule={primary} />
                </div>
              )}
            </button>
          )}

          {result.rules.slice(1).map((rule) => (
            <p className="extra-rule" key={rule.citation}>
              <strong>{rule.citation}.</strong> {rule.summary}
            </p>
          ))}

          <SourceList ids={result.sourceIds} />
          {result.notes.map((note) => (
            <p className="arrival-hint" key={note}>
              {note}
            </p>
          ))}

          <DesktopAction note="Next, tell us where you are with your claim. This result will not change." onClick={onNext}>
            Continue
          </DesktopAction>
        </section>

        <aside className="margin-column">
          <button className="warning-block" onClick={() => setWarningOpen((open) => !open)} type="button">
            <div className="warning-head">
              <AlertTriangleIcon size={16} />
              <strong>What could change this</strong>
              <span className="mobile-only mono-label">{warningOpen ? "−" : "+"}</span>
            </div>
            {warningOpen && (
              <div className="warning-body">
                {(result.exceptions.length > 0 ? result.exceptions : ["Nothing else in the answers changes the category above. The result is still not a payment decision."]).map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            )}
          </button>
          <div className="hairline" />
          <div className="care-block">
            <div className="care-head">
              <CareIcon size={16} />
              <strong>Care, assistance, and reimbursement</strong>
            </div>
            <p>{result.care.summary}</p>
          </div>
        </aside>
      </div>

      <StickyAction note="Next: your claim status" onClick={onNext}>
        Continue
      </StickyAction>
    </>
  );
}

function RuleBody({ rule }: { rule: EligibilityResult["rules"][number] }) {
  const source = SOURCES[rule.sourceId as SourceId];
  return (
    <>
      <div className="citation-top">
        <span className="mono-label">RULE USED</span>
        {source && (
          <a href={source.url} rel="noreferrer" target="_blank">
            View source ↗
          </a>
        )}
      </div>
      <strong>{rule.citation}</strong>
      <p>{rule.summary}</p>
    </>
  );
}

function SourceList({ ids }: { ids: string[] }) {
  const unique = [...new Set(ids)] as SourceId[];
  if (unique.length === 0) return null;
  return (
    <ul className="source-list">
      {unique.map((id) => (
        <li key={id}>
          <a href={SOURCES[id].url} rel="noreferrer" target="_blank">
            {SOURCES[id].title} ↗
          </a>
        </li>
      ))}
    </ul>
  );
}

function badgeClass(status: EligibilityResult["status"]): string {
  if (status === "potentially_eligible") return "";
  if (status === "unlikely_eligible") return "is-warn";
  return "is-neutral";
}
