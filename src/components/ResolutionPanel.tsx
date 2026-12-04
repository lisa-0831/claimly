import { useEffect, useRef, useState } from "react";
import { formatDisplayDate } from "../domain/dates";
import { buildEvidence, evidenceProgress } from "../domain/evidence";
import { compensationHeadline, STATUS_LABEL } from "../domain/eligibility";
import { copyText, letterFilename, renderLetter } from "../domain/letters";
import type { ClaimState, EligibilityResult, EvidenceId, FlightInput, NextStepPlan } from "../domain/types";
import { InfoIcon, PlaneIcon, ScaleIcon } from "./Icons";
import { PageIntro, PrimaryButton, StickyAction } from "./Chrome";

export function ResolutionPanel({
  flight,
  claim,
  result,
  plan,
  checks,
  onToggleEvidence,
}: {
  flight: FlightInput;
  claim: ClaimState;
  result: EligibilityResult;
  plan: NextStepPlan;
  checks: Partial<Record<EvidenceId, boolean>>;
  onToggleEvidence: (id: EvidenceId) => void;
}) {
  const [professionalOpen, setProfessionalOpen] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed" | "unavailable">("idle");
  const dialogRef = useRef<HTMLDivElement>(null);
  const items = buildEvidence(flight, claim, result);
  const progress = evidenceProgress(items, checks);
  const headline = compensationHeadline(result);

  const openLetter = () => {
    if (!plan.letter) return;
    setDraft(renderLetter(plan.letter, flight, claim, result));
    setCopyState("idle");
    setLetterOpen(true);
  };

  useEffect(() => {
    if (!letterOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.querySelector("textarea")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setLetterOpen(false);
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const nodes = [...dialog.querySelectorAll<HTMLElement>("textarea, button")];
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [letterOpen]);

  const downloadLetter = () => {
    if (!plan.letter) return;
    const blob = new Blob([draft], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = letterFilename(flight.flightNumber, plan.letter);
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyLetter = async () => {
    const outcome = await copyText(draft, navigator.clipboard);
    setCopyState(outcome);
  };

  return (
    <>
      <PageIntro
        desktopLabel="STEP 04 / NEXT STEPS"
        description="The actions below follow the eligibility result and the claim status you entered."
        title="A clear path to your claim."
      />

      <div className="dossier-strip">
        <div className="dossier-strip-main">
          <PlaneIcon size={15} />
          <strong>
            {flight.flightNumber} · {STATUS_LABEL[result.status]}
            {headline ? ` · ${headline}` : ""} · {claimLabel(claim)}
          </strong>
        </div>
        <span className="mono-label dossier-strip-rule">{result.rules[0]?.citation ?? "No rule cited"}</span>
      </div>

      <p className="plan-summary">{plan.summary}</p>

      <div className="resolution-grid">
        <section className="evidence-column">
          <div className="evidence-heading">
            <div>
              <h2>Evidence checklist</h2>
              <p>Keep what applies. Nothing is uploaded or stored.</p>
            </div>
            <span className="mono-label progress-count">
              {progress.ready} / {progress.total} READY
            </span>
          </div>
          <div className="evidence-progress-bar" aria-hidden="true">
            <span style={{ width: `${progress.total === 0 ? 0 : (progress.ready / progress.total) * 100}%` }} />
          </div>
          <div className="evidence-list">
            {items.map((item) => (
              <label className="evidence-row" key={item.id}>
                <input
                  checked={Boolean(checks[item.id])}
                  onChange={() => onToggleEvidence(item.id)}
                  type="checkbox"
                />
                <span className="evidence-copy">
                  <span className="evidence-name">{item.name}</span>
                  <small className="evidence-help">{item.help}</small>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="routes-column" id="official-route">
          <div className="routes-header">
            <span className="mono-label muted">CHOOSE YOUR ROUTE</span>
          </div>
          <div className="route-block official-route">
            <div className="route-meta">
              <span className="route-tag primary-tag">RECOMMENDED · FREE OFFICIAL ROUTE</span>
              <span className="mono-label route-cost">€0 FEE · SELF-FILED</span>
            </div>
            <h2>Free official route</h2>
            <p className="route-desc">
              Free official guidance you handle yourself. No professional intermediary is required, and this route has no professional service fee.
            </p>
            <div className="route-steps">
              {plan.actions.map((action, index) => (
                <div key={action.id}>
                  {index > 0 && <div className="hairline" />}
                  <div className="route-step">
                    <div className="route-step-copy">
                      <span className="mono-label step-num">0{index + 1}</span>
                      <div>
                        <strong>{action.title}</strong>
                        <small>{action.detail}</small>
                      </div>
                    </div>
                    {action.letter && (
                      <PrimaryButton onClick={openLetter}>Generate letter</PrimaryButton>
                    )}
                    {action.link && (
                      <a className="editorial-link" href={action.link.href} rel="noreferrer" target="_blank">
                        {action.link.label}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {plan.mediation && (
              <p className="arrival-hint">
                For a dispute involving France, mediation is separate from a DGAC report.{" "}
                <a href={plan.mediation.href} rel="noreferrer" target="_blank">
                  {plan.mediation.label}
                </a>
              </p>
            )}
          </div>

          <div className={`route-block professional-route ${professionalOpen ? "open" : ""}`}>
            <button
              aria-expanded={professionalOpen}
              className="professional-toggle"
              onClick={() => setProfessionalOpen((open) => !open)}
              type="button"
            >
              <div className="professional-head">
                <div className="route-meta">
                  <span className="route-tag secondary-tag">OPTIONAL · THIRD-PARTY SERVICE</span>
                  <span className="mono-label route-cost">TERMS VARY · NO REFERRAL</span>
                </div>
                <div className="professional-title-row">
                  <div className="professional-title">
                    <ScaleIcon size={16} />
                    <strong>Optional professional help</strong>
                  </div>
                  <span className="mono-label toggle-symbol">{professionalOpen ? "−" : "+"}</span>
                </div>
                <p>
                  Independent professional assistance. A provider may charge a fee, and the terms are the provider's. Claimly has no verified partnership and does not refer you.
                </p>
              </div>
            </button>
            {professionalOpen && (
              <div className="professional-details">
                <ul>
                  <li>Ask whether the fee is fixed, hourly, or a share of any amount recovered, and whether you pay if nothing is recovered.</li>
                  <li>Confirm who the client is, whether the service files anything in your name, and how to end the engagement.</li>
                  <li>The free route on this page is complete on its own. Claimly has no verified partner and does not submit a referral.</li>
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>

      <StickyAction
        note={plan.letter ? "Review the draft before you copy it" : "Official route · Free"}
        onClick={plan.letter ? openLetter : () => document.getElementById("official-route")?.scrollIntoView({ behavior: "smooth" })}
      >
        {plan.letter ? "Generate letter" : "Review the official route"}
      </StickyAction>

      {letterOpen && plan.letter && (
        <div className="modal-backdrop" onMouseDown={() => setLetterOpen(false)}>
          <div
            aria-labelledby="letter-title"
            aria-modal="true"
            className="letter-modal"
            onMouseDown={(event) => event.stopPropagation()}
            ref={dialogRef}
            role="dialog"
          >
            <div className="modal-header">
              <div>
                <span className="mono-label muted">EDIT BEFORE YOU COPY</span>
                <h2 id="letter-title">Draft for {flight.flightNumber || "your flight"}</h2>
              </div>
              <button aria-label="Close" className="modal-close" onClick={() => setLetterOpen(false)} type="button">
                ×
              </button>
            </div>
            <textarea data-testid="letter-draft" onChange={(event) => setDraft(event.target.value)} value={draft} />
            <p className="letter-notice">
              <InfoIcon size={14} />
              <span>This is a draft. Claimly has not sent this letter. Please review it before sending it to your airline.</span>
            </p>
            <div className="modal-actions">
              <PrimaryButton onClick={downloadLetter}>Download letter</PrimaryButton>
              <PrimaryButton onClick={copyLetter} secondary>
                {copyState === "copied"
                  ? "Copied"
                  : copyState === "failed"
                    ? "Copy failed"
                    : copyState === "unavailable"
                      ? "Copy unavailable"
                      : "Copy text"}
              </PrimaryButton>
            </div>
            <p className="arrival-hint">
              Saved locally as {letterFilename(flight.flightNumber, plan.letter)} if you download it. Flight date on the draft: {formatDisplayDate(flight.date)}.
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function claimLabel(claim: ClaimState): string {
  switch (claim.status) {
    case "not-yet":
      return "Not yet contacted";
    case "waiting":
      return claim.submissionDate && !claim.submissionDateUnknown
        ? `Waiting since ${formatDisplayDate(claim.submissionDate)}`
        : "Waiting · date unknown";
    case "rejected":
      return "Rejected";
    case "voucher":
      return "Voucher offered";
    default:
      return "Status not selected";
  }
}
