import { useEffect, useMemo, useState } from "react";
import { ClaimStatusPanel } from "./components/ClaimStatusPanel";
import { EligibilityPanel } from "./components/EligibilityPanel";
import { FlightDetails } from "./components/FlightDetails";
import { Footer, MobileHeader, Sidebar, TopBar } from "./components/Chrome";
import { ResolutionPanel } from "./components/ResolutionPanel";
import { findDemo } from "./data/demoScenarios";
import { emptyClaim, emptyFlight } from "./domain/defaults";
import { todayIso } from "./domain/dates";
import { assessEligibility } from "./domain/eligibility";
import { buildNextSteps } from "./domain/nextSteps";
import type { ClaimState, EvidenceId, FieldErrors, FlightInput } from "./domain/types";
import { validateClaim, validateFlight } from "./domain/validation";

export default function App() {
  const [step, setStep] = useState(0);
  const [flight, setFlight] = useState<FlightInput>(emptyFlight());
  const [claim, setClaim] = useState<ClaimState>(emptyClaim());
  const [checks, setChecks] = useState<Partial<Record<EvidenceId, boolean>>>({});
  const [demoId, setDemoId] = useState<string | null>(null);
  const [flightErrors, setFlightErrors] = useState<FieldErrors>({});
  const [claimErrors, setClaimErrors] = useState<FieldErrors>({});
  const [attemptedFlight, setAttemptedFlight] = useState(false);
  const [attemptedClaim, setAttemptedClaim] = useState(false);
  const today = todayIso();

  const eligibility = useMemo(() => assessEligibility(flight, today), [flight, today]);
  const plan = useMemo(
    () => buildNextSteps(flight, claim, eligibility, today),
    [flight, claim, eligibility, today],
  );
  const demo = demoId ? findDemo(demoId) : undefined;

  useEffect(() => {
    if (attemptedFlight) setFlightErrors(validateFlight(flight, today));
  }, [flight, attemptedFlight, today]);

  useEffect(() => {
    if (attemptedClaim) setClaimErrors(validateClaim(claim, flight.date, today));
  }, [claim, flight.date, attemptedClaim, today]);

  const reset = () => {
    setStep(0);
    setFlight(emptyFlight());
    setClaim(emptyClaim());
    setChecks({});
    setDemoId(null);
    setFlightErrors({});
    setClaimErrors({});
    setAttemptedFlight(false);
    setAttemptedClaim(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const loadDemo = (id: string) => {
    if (!id) {
      reset();
      return;
    }
    const scenario = findDemo(id);
    if (!scenario) return;
    setFlight(scenario.flight);
    setClaim(scenario.claim);
    setChecks(scenario.evidenceChecks);
    setDemoId(scenario.id);
    setStep(0);
    setFlightErrors({});
    setClaimErrors({});
    setAttemptedFlight(false);
    setAttemptedClaim(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goTo = (next: number) => {
    const target = Math.max(0, Math.min(3, next));
    if (target > step) {
      const flightProblems = validateFlight(flight, today);
      if (target >= 1 && Object.keys(flightProblems).length > 0) {
        setAttemptedFlight(true);
        setFlightErrors(flightProblems);
        setStep(0);
        return;
      }
      if (target >= 3) {
        const claimProblems = validateClaim(claim, flight.date, today);
        if (Object.keys(claimProblems).length > 0) {
          setAttemptedClaim(true);
          setClaimErrors(claimProblems);
          setStep(2);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
      }
    }
    setStep(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-shell">
      <div aria-hidden="true" className="airport-wash">
        <img alt="" src={`${import.meta.env.BASE_URL}airport.jpeg`} />
      </div>
      <Sidebar claim={claim} flight={flight} onReset={reset} onStep={goTo} step={step} today={today} />
      <main>
        <MobileHeader onReset={reset} onStep={goTo} step={step} />
        <TopBar onReset={reset} />
        <div className={`content step-${step + 1}`}>
          {step === 0 && (
            <FlightDetails
              demoDescription={demo?.description ?? null}
              demoId={demoId}
              errors={flightErrors}
              flight={flight}
              onChange={(patch) => setFlight((current) => ({ ...current, ...patch }))}
              onLoadDemo={loadDemo}
              onNext={() => goTo(1)}
              showErrors={attemptedFlight}
            />
          )}
          {step === 1 && <EligibilityPanel flight={flight} onNext={() => goTo(2)} result={eligibility} />}
          {step === 2 && (
            <ClaimStatusPanel
              claim={claim}
              errors={claimErrors}
              flight={flight}
              onBack={() => goTo(1)}
              onChange={(patch) => setClaim((current) => ({ ...current, ...patch }))}
              onNext={() => goTo(3)}
              result={eligibility}
              showErrors={attemptedClaim}
              today={today}
            />
          )}
          {step === 3 && (
            <ResolutionPanel
              checks={checks}
              claim={claim}
              flight={flight}
              onToggleEvidence={(id) =>
                setChecks((current) => ({ ...current, [id]: !current[id] }))
              }
              plan={plan}
              result={eligibility}
            />
          )}
        </div>
        <Footer />
      </main>
    </div>
  );
}
