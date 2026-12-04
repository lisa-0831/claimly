# Test report

Checked on 3 December 2026 on branch `feat/working-mvp`. The branch was created from `main`, which had no commits yet. Node v24.18.0, pnpm 10.33.2.

## Baseline, before the functional changes

| Command | Result |
| --- | --- |
| `CI=true pnpm install --frozen-lockfile` | Passed. Lockfile already matched the prototype dependencies. |
| `pnpm exec tsc --noEmit` | Passed. |
| `pnpm build` (`vite build` at that point) | Passed. Vite 8.1.7, 17 modules. |

There was no test script and no browser suite.

## After implementation

Dependencies added, and `pnpm-lock.yaml` updated: `vitest` 5.1.2 and `@playwright/test` 1.65.2. Playwright's Chromium build downloaded to the local Playwright cache. `pnpm build` is now `tsc --noEmit` followed by `vite build`.

| Command | Result |
| --- | --- |
| `pnpm test` | Passed. 5 files, 34 tests. |
| `pnpm typecheck` | Passed, as part of `pnpm build`. |
| `pnpm build` | Passed. 32 modules. CSS about 27 kB, JS about 279 kB. |
| `pnpm test:e2e` | Passed. 5 tests, Chromium, one worker. |

Unit tests cover the delay boundaries (179, 180, 239, and 240 minutes), distance bands, intra-EU flights over 3,500 km, scope combinations, unknown carrier and distance, extraordinary circumstances as an unproved claim, cancellation and Article 7(2) windows, denied boarding, missed connections, the 22/23 October 2027 split, and two calendar months including 31 January plus two months. They also cover letters, clipboard failure, evidence ticks, and the forward-navigation guard.

End-to-end tests, desktop 1280×900 and mobile 390×844:

- An empty form and a future date cannot reach eligibility.
- The CDG demo shows potentially eligible and up to €600. `3h 30m` becomes €300. `90m` becomes unlikely and drops the amount.
- Rejected status is still selected after leaving and returning, and a potentially eligible rejection offers reconsideration.
- The delay helper applies 1 hour 30 minutes from entered times and refuses `4.30`.
- The two-month DGAC demo shows the reporting form. Changing the submission date to the day of the test removes it.
- Evidence ticks survive a trip to eligibility and back.
- The follow-up draft contains NW 452 and `4h 35m`, uses a name placeholder, copies the edited text, and downloads `NW452-follow-up.txt`. Escape closes the dialog.
- The professional card does not say "pay only if you win" or "partner lawyer".
- Reset clears the flight number.
- Mobile shows the operating airline. Neither viewport had horizontal overflow on the steps exercised.

The first end-to-end run failed for test bugs and one real fixture bug: the two-month demo put the claim before the flight date, so the form correctly refused to continue. The fixture now uses 10 January 2026 for the flight and 15 January 2026 for the claim. A duplicate DGAC sentence on the waiting step was removed. The rerun above is the one that passed.

## Not covered by automation

- A physical phone, or a browser other than the Playwright Chromium build.
- VoiceOver or a full keyboard pass beyond Escape on the letter dialog and the disabled sidebar control.
- The production preview host, as opposed to the Vite dev server used by Playwright.
- Live contents of the official sites after 3 December 2026. The rules file records what was fetched that day.

## Release audit, 3 December 2026

The working tree on `feat/working-mvp` at `e7176e4` was backed up before these edits. Node v24.18.0. pnpm 10.33.2. React 19.2.4, TypeScript 5.9.3, Vite 8.1.7, Tailwind CSS 4.2.2, Vitest 5.1.2, Playwright 1.65.2.

Baseline, before the release edits, on that commit:

| Command | Result |
| --- | --- |
| `CI=true pnpm install --frozen-lockfile` | Passed. Lockfile already matched. |
| `pnpm typecheck` | Passed. |
| `pnpm test` | Passed. 34 tests. |
| `pnpm build` | Passed. |
| `pnpm test:e2e` | Passed. 5 Chromium tests against the Vite dev server. |

No baseline failure was reproduced.

After the release edits, `pnpm test` passed with 35 tests. The added test locks the 4 December 2026 waiting demo and the change from `4h 35m` to `2h 30m`. `pnpm test:e2e` then passed with 6 tests against the production server at `http://127.0.0.1:4173/claimly/`, including an asset-path and refresh check. A later wording fix in the evidence help text ("delay" rather than "delayed") was followed by a closing run: `CI=true pnpm install --frozen-lockfile` passed, `pnpm typecheck` passed, `pnpm test` passed with 35 tests, `pnpm test:e2e` passed with 6 production tests, and `pnpm build` passed (CSS about 27.56 kB, JS about 281.12 kB). Those are the final results.

Browser check of `http://127.0.0.1:4173/claimly/`, desktop width 1179 and a 390×844 override:

- Assets loaded from `/claimly/assets/` and `/claimly/favicon.png`. Horizontal overflow was 0.
- The CDG demo showed potentially eligible and up to €600, waiting since 22 October 2026, with the DGAC information page and no reporting-form link.
- Replacing the delay with `2h 30m` changed the result to unlikely and "No fixed amount", and the next step no longer offered a letter.
- Both route sentences were visible. The footer states the educational-MVP limits. On the phone-sized viewport the mobile header showed the same limit and the header layout did not overflow.

Not executed: a remote GitHub Actions run, a request to `https://lisa-0831.github.io/claimly/`, a non-Chromium browser, VoiceOver, and a physical phone. `git ls-remote --heads origin` returned no branches. No commit, push, merge, or remote setting was changed in this audit.

### Workflow configuration check

- `ci.yml` triggers on `push` and `pull_request`, permission `contents: read`, and has no deploy step.
- `deploy-pages.yml` triggers on `push` to `main` and `workflow_dispatch`. Both jobs require `github.ref == 'refs/heads/main'`.
- The deploy workflow does not use `pull_request_target`. The uploaded path is `dist/`.
- Pages permissions are `contents: read`, `pages: write`, and `id-token: write`, which the official Pages deploy action requires.
