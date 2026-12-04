import type { ReactNode } from "react";
import { canOpenStep } from "../domain/validation";
import type { ClaimState, FlightInput } from "../domain/types";
import { ArrowRightIcon, CheckIcon, LockIcon, PlaneIcon, ShieldIcon } from "./Icons";

const steps = ["Flight Details", "Eligibility", "Claim Status", "Next Steps"];
const mobileStepNames = [
  "Flight details",
  "Eligibility result",
  "Claim status",
  "Claim resolution",
];

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand ${light ? "brand-light" : ""}`}>
      <span className="brand-mark">
        <PlaneIcon size={16} />
      </span>
      <span className="brand-wordmark">Claimly</span>
    </div>
  );
}

export function Sidebar({
  step,
  flight,
  claim,
  today,
  onStep,
  onReset,
}: {
  step: number;
  flight: FlightInput;
  claim: ClaimState;
  today: string;
  onStep: (step: number) => void;
  onReset: () => void;
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Brand light />
        <p className="sidebar-edition">EU261 · FRANCE GUIDE</p>
      </div>

      <nav className="side-progress" aria-label="Compensation check progress">
        <p className="mono-label sidebar-eyebrow">YOUR COMPENSATION CHECK</p>
        <div className="side-step-list">
          {steps.map((label, index) => {
            const isActive = step === index;
            const isDone = index < step;
            const enabled = index <= step || canOpenStep(index, flight, claim, today);
            return (
              <button
                aria-current={isActive ? "step" : undefined}
                className={`side-step ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}
                disabled={!enabled}
                key={label}
                onClick={() => onStep(index)}
                type="button"
              >
                <span className="step-index">
                  {isDone ? <CheckIcon size={13} /> : `0${index + 1}`}
                </span>
                <span className="step-label">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="trust-note">
        <button className="reset-check" onClick={onReset} type="button">
          Start new check
        </button>
        <div className="trust-header">
          <ShieldIcon size={15} />
          <strong>Rules first. Clarity always.</strong>
        </div>
        <p>
          <strong>Disclaimer:</strong> This check provides general legal information based on the details you enter. It is not legal advice, does not guarantee compensation, and is not an official service of the European Union or France.
        </p>
      </div>
    </aside>
  );
}

export function MobileHeader({
  step,
  onStep,
  onReset,
}: {
  step: number;
  onStep: (step: number) => void;
  onReset: () => void;
}) {
  return (
    <header className="mobile-header">
      <div className="mobile-brand-row">
        <Brand light />
        <button className="mobile-reset" onClick={onReset} type="button">
          Start new check
        </button>
      </div>
      <div className="mobile-progress-copy">
        <button
          className="mobile-step-title"
          onClick={() => step > 0 && onStep(step - 1)}
          type="button"
        >
          {mobileStepNames[step]}
        </button>
        <span className="mono-label">STEP 0{step + 1} / 04</span>
      </div>
      <p className="mobile-legal">
        <strong>Disclaimer:</strong> Not legal advice or an official EU or French service.
      </p>
      <div className="mobile-progress-track" aria-hidden="true">
        <span style={{ width: `${(step + 1) * 25}%` }} />
      </div>
    </header>
  );
}

export function TopBar({ onReset }: { onReset: () => void }) {
  return (
    <header className="topbar">
      <span className="topbar-title">Flight compensation checker</span>
      <span className="topbar-tools">
        <button className="text-reset" onClick={onReset} type="button">
          Start new check
        </button>
        <span className="privacy">
          <LockIcon size={13} />
          <span>FREE CHECK · NO ACCOUNT NEEDED</span>
        </span>
      </span>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <span>
        Educational MVP. Legal information, not legal advice. Claimly does not guarantee compensation, file a claim, refer a provider, or act as an official EU or French service.
      </span>
      <span className="footer-right">Nothing you enter is stored</span>
    </footer>
  );
}

export function PrimaryButton({
  children,
  onClick,
  secondary = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  secondary?: boolean;
}) {
  return (
    <button className={`button ${secondary ? "secondary" : ""}`} onClick={onClick} type="button">
      <span>{children}</span>
      {!secondary && <ArrowRightIcon size={16} />}
    </button>
  );
}

export function PageIntro({
  desktopLabel,
  title,
  mobileTitle,
  description,
  mobileDescription,
  mobileNote,
}: {
  desktopLabel: string;
  title: string;
  mobileTitle?: string;
  description: string;
  mobileDescription?: string;
  mobileNote?: string;
}) {
  return (
    <div className="page-intro">
      <p className="desktop-only mono-label step-kicker">{desktopLabel}</p>
      <h1>
        <span className="desktop-title">{title}</span>
        <span className="mobile-title">{mobileTitle ?? title}</span>
      </h1>
      <p className="intro-lead">
        <span className="desktop-title">{description}</span>
        <span className="mobile-title">{mobileDescription ?? description}</span>
      </p>
      {mobileNote ? <p className="intro-note">{mobileNote}</p> : null}
    </div>
  );
}

export function DesktopAction({
  children,
  note,
  onClick,
}: {
  children: ReactNode;
  note: string;
  onClick: () => void;
}) {
  return (
    <div className="desktop-action">
      <PrimaryButton onClick={onClick}>{children}</PrimaryButton>
      <span className="action-note">{note}</span>
    </div>
  );
}

export function StickyAction({
  children,
  note,
  onClick,
}: {
  children: ReactNode;
  note?: string;
  onClick: () => void;
}) {
  return (
    <div className="sticky-action">
      <PrimaryButton onClick={onClick}>{children}</PrimaryButton>
      {note ? <span>{note}</span> : null}
    </div>
  );
}

export function ErrorSummary({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <div className="error-summary" role="alert">
      {errors.map((error) => (
        <p key={error}>{error}</p>
      ))}
    </div>
  );
}
