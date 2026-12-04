# Claimly

Claimly is a free, client-side guide to possible compensation under Regulation (EC) No 261/2004, with France-specific next steps. Travelers enter structured facts about a disrupted flight, see a conditional assessment, and get a next step that follows both that assessment and what they have already done with the airline.

This is legal information, not legal advice. It does not guarantee payment, submit a claim, store documents, or refer anyone to a paid service.

Regulation (EU) 2026/2202 amends these rules from **23 October 2027**. Flights on or after that date are marked outside this check. Earlier flights are assessed under Regulation (EC) No 261/2004.

## What the four steps do

The page is still one four-step check. Nothing is written to storage. Refreshing the browser clears it.

| Step | What it uses | What it shows |
| --- | --- | --- |
| Flight details | The answers below, including an optional delay calculation | Validation errors if a required answer is missing, inconsistent, or in the future |
| Eligibility | A pure function of those answers and today's date | One of five results, a conditional amount only when the answers support one, and the rule it used |
| Claim status | A required choice, plus the date or reason that choice needs | The same eligibility result as step 2 |
| Next steps | Eligibility plus claim status | Evidence to gather, one free official route, and an optional note on independent paid help |

A blank check starts empty. The sidebar and mobile header can go back freely. They cannot jump forward past missing answers. **Start new check** clears the flight, the claim, the evidence ticks, and the step.

### Flight details

Required identifying fields: flight number, date, route, and operating airline. The airline field is on both desktop and mobile.

Required decision fields, each with an explicit Unknown where the answer can honestly be unknown:

- Departure and arrival region
- Where the operating carrier is licensed
- Distance category
- Confirmed reservation
- On-time check-in, except for a cancellation
- Disruption: delayed, cancelled, denied boarding, or missed connection
- Cause, when the result can depend on it
- Arrival delay for a delay, and for a missed connection on one booking
- Cancellation notice, and rerouting times when the notice was under 14 days
- Whether denied boarding was voluntary, and whether health, safety, security, or documents were the reason
- Whether a missed connection was one booking or separate tickets

The route text is not parsed. Jurisdiction, carrier, and distance are never guessed from it.

The optional **Delay helper** calculates a delay from scheduled and actual arrival, including an arrival after midnight when the actual date is the next day. It also reads an unambiguous duration such as `4h 30m` or `270 minutes`. Ambiguous text such as `4.30` or `about 4 hours` is rejected. Nothing is copied into the form until **Use this delay**, and the field stays editable. There is no AI call and no fallback delay.

### Eligibility results

| Result | When it is used |
| --- | --- |
| Potentially eligible | The entered facts meet a supported rule. The amount is conditional. |
| Unlikely to be eligible | A supported rule points against fixed compensation, such as a delay under 3 hours, 14 days of cancellation notice, or a voluntary denied boarding. |
| More information needed | A fact required for the amount or the rule is missing or unknown. No amount is shown. |
| Outside EU261 scope | Article 3 does not cover the routing, for example a non-EU to EU flight on a non-EU carrier. |
| Outside this check's scope | The case is real but this version does not assess it, including departures from Iceland, Norway, Liechtenstein, or Switzerland, and any flight on or after 23 October 2027. |

Supported amounts, for a final arrival at least 3 hours late:

- €250 at 1,500 km or less
- €400 for more than 1,500 km within the EU, and for other flights of more than 1,500 km up to 3,500 km
- €600 for a non-intra-EU flight over 3,500 km at 4 hours or more. The same flight at 3 hours and under 4 hours is half of that amount, €300. €300 is not a distance category.
- A missed connection on one EU-origin booking uses the same table when the final arrival is at least 3 hours late. Folkerts, C-11/11, includes exactly 3 hours. Separate tickets stay outside this check.

An intra-EU flight over 3,500 km stays at €400. A claim that the airline cited extraordinary circumstances does not by itself remove eligibility. Care and assistance are described separately and are not inferred from the arrival delay.

The legal boundaries, sources, and the cases this check refuses are in [docs/RULES_AND_SOURCES.md](docs/RULES_AND_SOURCES.md).

### Claim status and next steps

The status is not selected until the traveler chooses one, unless they loaded a demo that includes a status. Choices are: not yet contacted, submitted and waiting, rejected, or offered a voucher.

Waiting and rejected claims ask for the submission date or an explicit unknown. Two months means two calendar months, not 60 days. A rejection asks for a reason, including unknown. A voucher asks whether it was accepted, declined, or not yet decided.

The free route then changes:

- **Not yet:** write to the operating airline first. A DGAC report is not offered.
- **Waiting under two calendar months:** a follow-up, and the date the wait is complete. No reporting form.
- **Waiting, two calendar months complete, and the French DGAC is the body described for this routing:** a follow-up, plus the DGAC reporting form. The page says the DGAC monitors compliance and does not award compensation.
- **Rejected:** a reconsideration draft when the assessment is potentially eligible. The DGAC is not the automatic next step. Mediation is described as a separate path.
- **Voucher:** a clarification draft. Accepting a voucher is not treated as a second entitlement.
- **Incomplete, unlikely, or unsupported:** no compensation demand. The page points at the missing fact or the official text.

The DGAC information page is labeled as information. The reporting form is linked only as a report. Claimly does not file it.

Evidence starts unchecked, except where a labeled demo says otherwise. Ticks survive back and forward navigation. Items that no longer apply leave the list; a tick on an item that remains is kept. Nothing is uploaded.

### Letters and the two routes

A draft is generated only when the assessment is potentially eligible. It can be an initial request, a follow-up, a reconsideration, or a voucher clarification. The draft uses the current answers, leaves `[YOUR FULL NAME]` and `[BOOKING REFERENCE]` as placeholders, and can be edited before copy or download. Copy reports failure or an unavailable clipboard instead of success. Download is a local `.txt` file. Nothing is sent.

The free official route stays first. Its label says the guidance is free, self-filed, and does not require a professional intermediary or a professional service fee. The optional card describes independent professional assistance, a possible provider fee, terms that belong to that provider, and the absence of a verified Claimly partnership or referral. Opening it is not recorded.

## Fictional demos

**Start from** loads a labeled scenario. Each banner says it is not a real flight. Expected screens for Maker Day are in [docs/DEMO_AND_EXPERIMENTS.md](docs/DEMO_AND_EXPERIMENTS.md).

## Where this code came from

The visual starting point was a Figma-generated four-step prototype: fixed eligibility copy, a simulated delay helper, and a professional card that implied a partner. No separate export of that prototype is in this repository, so Git history begins with the working client-side check rather than with a reconstructed original. Later changes, including the rules engine, tests, and GitHub Pages setup, were team-directed and AI-assisted. This README does not assign those edits to named people.

## Stack and data flow

React 19.2.4, TypeScript 5.9, Vite 8.1.7, and Tailwind CSS 4.2.2. pnpm 10.33.2 and Node v24.18.0 were used for the checks in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

`src/App.tsx` keeps the flight, claim, evidence ticks, demo id, and step in memory. Eligibility and the next-step plan are derived on each render. Nothing is written to `localStorage`, and there is no account, analytics call, or claim submission. The only third-party request is the Google Fonts stylesheet used for Newsreader, DM Sans, and IBM Plex Mono. Refreshing the page clears the check.

Vitest and Playwright cover the rules and the browser.

```bash
pnpm install
pnpm dev
```

| Script | What it does |
| --- | --- |
| `pnpm dev` | Vite dev server |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest unit tests for the rules, dates, letters, and guards |
| `pnpm test:e2e` | Build, then Playwright against `http://127.0.0.1:4173/claimly/`. Downloads Chromium on first run. |
| `pnpm test:e2e:dev` | The same browser tests against the Vite dev server at `/`. |
| `pnpm build` | Typecheck and production bundle with base path `/claimly/` |
| `pnpm preview:pages` | Serve `dist/` at `http://127.0.0.1:4173/claimly/` |
| `pnpm format` | oxfmt |

```text
src/App.tsx                 shared state and the four steps
src/components/             the existing editorial screens
src/domain/                 eligibility, next steps, evidence, letters, delay parsing
src/data/demoScenarios.ts   fictional fixtures
src/index.css               Swiss Editorial styles, plus the functional states
e2e/mvp.spec.ts             browser smoke tests
```

Open the URL Vite prints, usually `http://localhost:5173`. Local development uses base path `/`. The production build does not.

## GitHub Pages

GitHub Pages is the intended host. The production base path is `/claimly/`, the build command is `pnpm build`, and the published directory is `dist/`. `vite build` also copies `index.html` to `dist/404.html` so an unknown path under the site can still load the single page.

Workflows:

- `.github/workflows/ci.yml` runs on every push and pull request. It installs from the lockfile, typechecks, runs unit tests, builds, and runs the production Playwright suite. It does not deploy.
- `.github/workflows/deploy-pages.yml` runs on a push to `main` and on manual dispatch. Both jobs are limited to `refs/heads/main`. A pull request or a feature branch cannot publish. The artifact is only `dist/`.

The remote `origin` is `git@github.com:lisa-0831/claimly.git`. On 3 December 2026 that remote had no branches, and nothing in this session was pushed. The expected URL, after an authorized deploy from `main`, is [https://lisa-0831.github.io/claimly/](https://lisa-0831.github.io/claimly/). That URL has not been deployed or verified.

For a public GitHub account, project Pages from a public repository is included. A private repository needs GitHub's paid Pages support. This session did not change repository visibility. The remaining settings are in the release notes of [docs/TEST_REPORT.md](docs/TEST_REPORT.md).
