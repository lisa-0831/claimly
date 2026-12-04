# Demo and experiments

The counts below are team-provided classroom results from the prototype. They were not reproduced by testing this application, and this repository does not contain participant-level records, screenshots, quotations, or partner correspondence. Case B materials were not in the project directory, so the two Claimly errors in E1 are not reconstructed here.

## E1 — Guide clarity

| | |
| --- | --- |
| Observed evidence | Eight paired sessions. Claimly: 6/8 correct next-step selections. Official sources: 3/8. Threshold: at least 5/8 for Claimly and at least two more than the control. Both Claimly errors were in Case B. Result: pass. |
| Product decision | Keep structured, source-linked guidance. The next step should say why it fits, and initial contact, follow-up, and escalation should not look the same. |
| Implementation | `assessEligibility` in `src/domain/eligibility.ts`. `buildNextSteps` in `src/domain/nextSteps.ts`. The four status branches in `src/components/ClaimStatusPanel.tsx` and `src/components/ResolutionPanel.tsx`. |
| Engineering verification | Unit tests for each status, the two-calendar-month boundary, and a rejection that does not recommend the DGAC form. Playwright walks the waiting demo into a follow-up and a rejection into reconsideration. |
| Limits | No retest of the eight participants. Nothing in this repo shows that the new copy would have changed the Case B errors. |

## E2 — Professional demand

| | |
| --- | --- |
| Observed evidence | 15 eligible participants reached the route-choice page. 9 clicked professional help and 6 did not. Observed click rate 60%, against a 30% benchmark. Result: pass on that click-rate benchmark. |
| Product decision | Keep optional professional help discoverable, and keep the free official route complete without it. A click is not willingness to pay, a purchase, or revenue. |
| Implementation | The expandable card in `ResolutionPanel`. It does not call a network endpoint, write storage, or record the click. |
| Engineering verification | Playwright opens the card and checks that it does not say "partner lawyer" or "pay only if you win". |
| Limits | The original recruitment protocol is not documented in this repository, so this file does not say it was completed. |

## E3 — Partner viability

| | |
| --- | --- |
| Observed evidence | Six initial emails, then targeted LinkedIn outreach. The emails asked about listing the prototype, not about accepting a referral model. Threshold: one qualifying written approval. Verified approvals: zero. Result: not validated. |
| Product decision | Do not imply a partner, a referral agreement, a contingency fee, or a payout. The missing referral system is an intentional limit. |
| Implementation | The card copy in `ResolutionPanel` says Claimly has no verified partnership and does not refer the traveler. |
| Engineering verification | The same Playwright assertions, plus a repository search that found no partner integration. |
| Limits | Provider correspondence is not in this repository and was not imported. |

## E4 — Route comprehension

| | |
| --- | --- |
| Observed evidence | 30 participants, 15 per design, 45 seconds of exposure and three questions. Threshold: at least 60% correct on all three. Original design 10/15 (66.7%). Labeled design 11/15 (73.3%). Both passed. The one-participant gap is directional only. Statistical significance was not established. |
| Product decision | Keep two labeled routes. The free route has to say that it is free official guidance, self-managed, with no professional intermediary and no professional service fee. Professional help has to say that it is independent, that a fee is possible, that the terms are the provider's, and that Claimly has no verified partnership. |
| Implementation | `ResolutionPanel` route tags `RECOMMENDED · FREE OFFICIAL ROUTE` and `€0 FEE · SELF-FILED`, plus the two sentences under the headings. No original E4 screenshot is in the repo, so this is not claimed as a pixel match. |
| Engineering verification | Browser check of the production preview at `/claimly/` read both sentences. Playwright still reaches both routes on desktop and mobile. |
| Limits | The 30-participant result was not rerun on this build. |

## Maker Day demo

Use 4 December 2026 for the primary demonstration, or any later day before 23 October 2027. Start with `pnpm dev` or the production preview `pnpm build && pnpm preview:pages`. Use **Start from**. Every scenario is fiction. Northwind Air and Oceanic Air are not real carriers here.

### 1. Long delay, still inside the two months

**Fictional · CDG → JFK, long delay, waiting.**

NW 452, Paris CDG to New York JFK, direct for this check, 28 September 2026, France departure, EU carrier, more than 3,500 km, arrival delay 4 hours 35 minutes. Claim status is submitted and waiting, submitted 22 October 2026. That is 43 days before 4 December 2026, about six weeks, and it is after the flight. Booking confirmation and boarding pass start checked. The banner says so.

Expected on 4 December 2026:

- Potentially eligible, up to €600, not reduced, not guaranteed.
- The cited rule is the Your Europe delay table and Articles 6 and 7.
- Status is already "Submitted, still waiting".
- Two calendar months complete on 22 December 2026, so the DGAC reporting form is not linked. The information page may be.
- The letter is a follow-up and contains `4h 35m`.

On or after 22 December 2026 this same fixture will offer the reporting form, because the wait will have run.

Changing the arrival delay to `2h 30m` (150 minutes) makes the result unlikely, removes the amount, and removes the compensation letter and the reporting form. `3h 30m` becomes up to €300, marked as half of €600. `90m` removes the amount.

### 2. Same routing after the wait

**Fictional · CDG → JFK, two-month wait complete.**

NW 118 on 10 January 2026, same delay and distance, claim submitted 15 January 2026. Two calendar months were complete on 15 March 2026. From then through 22 October 2027 the demo shows potentially eligible, up to €600, a follow-up, and the DGAC reporting form, with the statement that the DGAC does not award compensation.

### 3. Under the delay threshold

**Fictional · ORY → LIS, 90-minute delay.**

Intra-EU, 1,500 km or less, 90 minutes late. No claim status is preselected. Expected: unlikely, no euro amount, and no DGAC form after choosing "Not yet".

### 4. Outside Article 3

**Fictional · JFK → CDG, non-EU carrier.**

New York to Paris, carrier licensed outside the EU, 5 hours late. Expected: outside EU261 scope, no amount, no compensation letter.

### Delay helper

Scheduled arrival `2026-09-28T16:30` and actual arrival `2026-09-28T21:05` is 4 hours 35 minutes. `4.30` is rejected and does not change the field.

## Still unvalidated

- The E1–E4 counts above were not remeasured on this build.
- No airline, law firm, or claims service has been confirmed as a partner.
- The check does not look up flights, carriers, or distances.
- Clipboard success depends on the browser allowing the page to write to the clipboard.
- Whether a specific airline belongs to Médiation Tourisme et Voyage is left to the traveler.
- Rules for Iceland, Norway, Liechtenstein, Switzerland, the UK's own regime, separate tickets, and flights from 23 October 2027 are intentionally not given an amount.
- The original Regulation (EC) No 261/2004 Official Journal was not re-parsed in full. Where it and Your Europe could differ, the rules file says which text was used.
