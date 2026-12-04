# Rules and sources

This check assesses flights before 23 October 2027 under Regulation (EC) No 261/2004. It is a conditional reading aid. It is not a decision that compensation will be paid.

Amounts and thresholds below are the ones implemented in `src/domain/eligibility.ts` and `src/domain/nextSteps.ts`. Tests in `src/domain/*.test.ts` lock the boundaries.

## Sources

Fetched on 3 December 2026 means the page was retrieved and the rule below was checked against that text. The release audit re-read Your Europe, Regulation (EU) 2026/2202, the DGAC information page, and the Service Public page the same day. A source that was not retrieved is not used as the only basis for a boundary.

| Source | Role in this check | Verification |
| --- | --- | --- |
| [Regulation (EC) No 261/2004](https://eur-lex.europa.eu/eli/reg/2004/261/oj) | Article numbers for scope, reservation and check-in, cancellation notice, denied boarding, and the distance amounts | Not re-parsed from the Official Journal in this session. Article structure is the original regulation. Where a passenger-facing threshold could differ, Your Europe is the text that was fetched. |
| [Your Europe — Air passenger rights](https://europa.eu/youreurope/citizens/travel/passenger-rights/air/) | Compensation table, 3-hour arrival threshold, the half-amount before 4 hours, cancellation and denied-boarding exceptions | Fetched and re-read 3 December 2026. Its missed-connection sentence says "more than 3 hours". That phrase is not the cutoff. |
| [CJEU, Folkerts, C-11/11](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62011CJ0011) | Exactly 3 hours on a directly connecting flight | Judgment fetched 3 December 2026. The ruling uses "at least three hours" at the final destination. The 2024 notice [C/2024/5687](https://eur-lex.europa.eu/eli/C/2024/5687/oj/eng) still summarizes connections as "more than 3 hours"; this check follows Folkerts. |
| [EUR-Lex summary `l24173`](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=LEGISSUM:l24173) | Listed as a starting source only | Fetch timed out. Not used for a rule that is not also in Your Europe or the DGAC page. |
| [Regulation (EU) 2026/2202](https://eur-lex.europa.eu/eli/reg/2026/2202/oj) | Application date only. Amended rights are not applied. | Fetched and re-read 3 December 2026. The closing Article 3 says it enters into force on the twentieth day after Official Journal publication and applies from 23 October 2027. |
| [Service Public — delayed flight](https://www.service-public.gouv.fr/particuliers/vosdroits/F10977?lang=en) | France note on a 5-year claim period and mediation before a French court | Fetched 3 December 2026. The page says it was verified 6 February 2026. Its English summary table says lump-sum compensation can start at 2 hours. The same page's body, and Your Europe, use 3 hours at arrival. This check follows the body and Your Europe, not that table cell. |
| [DGAC information](https://droits-passagers-aeriens.aviation-civile.gouv.fr/public/je-m-informe) | When a report is useless, what the DGAC does, and which flights it receives | Fetched 3 December 2026 |
| [DGAC reporting form](https://droits-passagers-aeriens.aviation-civile.gouv.fr/public/signalement?new-signalement=true) | Linked only when the prior-contact, wait, and jurisdiction conditions below are met | Fetched 3 December 2026 |
| [Médiation Tourisme et Voyage](https://www.mtv.travel/) | Named because the DGAC page prints this URL. Membership is not checked. | URL taken from the fetched DGAC page. The members list printed there is `https://www.mtv.travel/les-adherents/`. That membership page was not fetched. |

## Version boundary

- Flight date **22 October 2027**: assessed under the rules in this file.
- Flight date **23 October 2027** or later: result is outside this check's scope. No amount is shown. The amended regulation is not applied and the old amounts are not applied either.
- A future flight date, compared with the viewer's local date, is not assessed as a completed disruption.

## Scope used here

In scope:

- Departure in France or another EU Member State, whatever the carrier and destination.
- Departure outside the EU, arrival in France or another EU Member State, operating carrier licensed in an EU Member State.

Outside EU261 scope:

- Non-EU departure and non-EU arrival.
- Non-EU departure, EU arrival, carrier licensed somewhere other than an EU Member State.

Outside this check, rather than declared outside the law:

- Departure in Iceland, Norway, Liechtenstein, or Switzerland. Similar rights may exist under other arrangements. They are not calculated here.
- A carrier licensed in Norway, Iceland, or Switzerland on a flight into the EU from a further non-EU country.

The United Kingdom is offered as a non-EU country. A UK departure flown by an EU carrier into the EU can fall in scope under the second bullet above. UK261 itself is not assessed.

"EU Member State" is what the traveler selects. The route string is ignored. French outermost regions are in scope as France only if the traveler selects France. If both ends are France or another EU Member State, a distance over 3,500 km uses the intra-EU amount of €400, not €600.

## Passenger conditions

- No confirmed reservation: unlikely to be eligible. Article 3(2).
- Delay, denied boarding, or a single-booking missed connection, and check-in was not on time: unlikely to be eligible. The regulation's check-in condition does not apply in the same way to a cancellation, so cancellation does not ask it.
- Unknown reservation or unknown check-in, where that condition matters: more information needed. No amount.

## Delay

Fixed compensation uses arrival at the final destination.

- Under 180 minutes: unlikely. No amount. Distance is not required for that negative result.
- 180 minutes or more: potentially eligible when distance and scope are known.
- Exactly 179 minutes is under the threshold. Exactly 180 minutes meets it.
- Non-intra-EU and over 3,500 km: the distance amount is €600. Your Europe halves it when arrival is at least 3 hours and less than 4, so 180 to 239 minutes is €300 with `reduced: true`. Exactly 240 minutes stays €600. €300 is that reduction, not a distance category. Short-haul and medium-haul delays do not return €300. Article 7(2), quoted in the Folkerts judgment, halves compensation when an alternative arrival does not exceed 2, 3, or 4 hours on those same distance bands. That cancellation reduction is unchanged.
- 1,500 km or less: €250 from 180 minutes. No half-amount on a pure delay.
- More than 1,500 km up to 3,500 km, and any intra-EU flight over 1,500 km including over 3,500 km: €400 from 180 minutes.
- Unknown distance at 180 minutes or more: more information needed. No figure, including no €600.
- Unknown cause: still potentially eligible. The extraordinary-circumstances exception is stated, not assumed.
- Airline cited extraordinary circumstances: still potentially eligible. The citation is not treated as proof.
- Airline operational cause: not treated as established extraordinary circumstances.

Care and assistance use departure delay under Article 6 (2, 3, or 4 hours by distance). This check does not treat the arrival delay as that departure delay, and it does not decide a hotel or meal right from the arrival figure. A departure delay of at least 5 hours can open a reimbursement choice under Articles 6 and 8. That choice is described, not calculated.

## Cancellation

- Notice of 14 days or more: unlikely for fixed compensation, even if distance is unknown. Refund or rerouting under Article 8 can still exist and is described as separate.
- Notice unknown: more information needed.
- Notice of 7 to 13 days: no compensation if rerouting departed no more than 2 hours early and arrived less than 4 hours late. Exactly 120 minutes early can still fall inside that exception. Exactly 240 minutes late does not.
- Notice under 7 days: no compensation if rerouting departed no more than 1 hour early and arrived less than 2 hours late. Exactly 60 minutes early can still qualify. Exactly 120 minutes late does not.
- If those windows are not met, the Article 7 amount can apply. If rerouting was offered and the alternative arrival is within Article 7(2) — 120, 180, or 240 minutes by the same distance bands, and intra-EU flights over 1,500 km use 180 minutes — the amount is halved. Exactly on that window is halved. One minute over is not.
- A short-haul example locked by tests: notice under 7 days, alternative departed 60 minutes early and arrived 120 minutes late, is not exempt and is €125. The same departure with a 119-minute arrival is exempt and has no fixed amount.
- Unknown rerouting details, where the exception could still go either way: more information needed, not a demand.

## Denied boarding

- Involuntary, confirmed reservation, on-time check-in, no health, safety, security, or document ground: the distance amount, without a 3-hour delay. €250, €400, or €600 on the same distance bands. Over 3,500 km and not intra-EU is the full €600, because the 3-to-4-hour reduction is a delay rule.
- The traveler gave up the seat voluntarily: unlikely. No second automatic payment is described.
- Unknown whether it was voluntary: more information needed.
- Reason entered as health, safety, security, or documents: unlikely, following Your Europe's description of that exception.
- That ground marked unknown: potentially eligible, with the exception named and not treated as established.

## Missed connection

- One booking, journey departing the EU, final arrival of at least 180 minutes: assessed with the delay table, including the long-haul reduction. Folkerts includes exactly 180 minutes. 179 minutes is unlikely. Separate tickets and a single booking that does not depart the EU stay outside this check.
- Separate tickets: outside this check. A delay of the first flight alone is not rebuilt from a missed-connection answer.
- One booking that does not depart the EU: outside this check, because which operating carrier counts is fact-specific.
- Unknown booking type: more information needed.

## What is not assessed

Package travel, downgrades, rerouting to a different airport, security-queue delays, tarmac delay, and the substantive amendments in Regulation (EU) 2026/2202. National time limits are not calculated. The France note only repeats Service Public's description of a 5-year period and of mediation before a French court in many cases from 6 February 2026, with exceptions on that page.

## DGAC and two calendar months

From the fetched DGAC page:

- A report is pointless until the traveler has written to the airline and waited at least two months.
- The DGAC does not follow an individual file and cannot order the airline to pay.
- It is the French body when the disrupted flight departed France, on any carrier, or arrived in France from a country other than an EU Member State, Norway, Iceland, or Switzerland, on a carrier from one of those places.

This check turns "two months" into calendar months. 31 January 2026 plus two calendar months is 31 March 2026, not 1 April 2026. The wait is complete on the anniversary date. A missing submission date blocks the recommendation.

The reporting form is the recommended link only when all of these are true: status is waiting, the assessment is potentially eligible, the submission date is known, two calendar months have run, and the competence rule above is met. A rejection or a voucher can mention the form as optional once that wait and competence are met. It is not the recommended action just because the airline said no. A not-yet status never gets the form.

Other enforcement bodies are described in general terms. No national URL is invented for them.

## Letters

Drafts are requests the traveler reviews. They state the conditional amount only for a potentially eligible result, name extraordinary circumstances as something the airline must prove, and leave name, booking reference, and contact details as placeholders. A voucher that was accepted does not ask for a second payment.
