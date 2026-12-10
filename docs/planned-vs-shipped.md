# Planned versus shipped

This page compares the [PRD](prd.md) with what is in the repository. The "Planned" column is
the GitHub milestone of each story's issue. "Shipped" means merged to `main` and included in the
release tag shown. The status reflects the repository on 2026-12-09; update this page when a
row changes.

Status values: **Shipped** (merged and released), **Merged, unreleased** (on `main` after the
latest tag), **In review** (PR open), **Partial** (some acceptance criteria are not met or not
verified), and **Not shipped**.

## Stories

| Story | Issue (planned milestone) | Implemented in | Release | Status |
|---|---|---|---|---|
| PRD-1 GitHub sign-in on web | #4 (Sprint 1) | #34 | v0.1.0 | Shipped. Live production sign-in is team-reported only; see [Verification gaps](#verification-gaps). |
| PRD-1 Verified-email and cross-provider rules | #6 (Sprint 2) | #41 | v0.2.0 | Shipped |
| PRD-1 Google sign-in on web and Android | #5 (Sprint 2) | #64 | v0.3.0 | Partial. Code and mocked-provider tests are merged; no live Google sign-in on web or Android has been recorded (#82). |
| PRD-1 GitHub sign-in on Android | #4 (Sprint 1) | #34 (native redirect `seaanimaldiscovery:/oauthredirect`) | v0.1.0 | Partial. Not verified on a device (#82). |
| PRD-2 Post-sign-in content | #66 (Sprint 4) | #68 | v0.4.0 | Shipped |
| PRD-2 Delete account | #8 (Sprint 3) | #65; web fix in #86 (#80) | v0.4.0 | Partial. The API and Android path shipped. On web the button did nothing until #86, which is in review. |
| PRD-2 Update profile | #7 (Sprint 2) | #86 | — | In review. `PATCH /users/me` was in the contract but not implemented. |
| PRD-3 Record a sighting | #14 (Sprint 1), #16 (Sprint 2) | #39 (API), #70 (form and validation) | v0.2.0, v0.4.0 | Shipped |
| PRD-4 Species catalog and profiles | #10 (Sprint 1), #11 (Sprint 1), #12 (Sprint 2) | #37, #60, #72 | v0.2.0, v0.3.0, v0.4.0 | Shipped |
| PRD-5 My Sightings | #15 (Sprint 2) | #71 | v0.4.0 | Shipped |
| PRD-6 Edit and delete own sightings, ownership | #19, #17 (Sprint 3) | #71 | v0.4.0 | Shipped |
| PRD-7 Administrator management (added to scope) | #13, #24 (Sprint 3) | #74, #75 | v0.5.0 | Shipped |

## Vertical slice and quality work

| Item | Issue (planned milestone) | Implemented in | Release | Status |
|---|---|---|---|---|
| Docker Compose stack | #20 (Sprint 1) | #29 | v0.1.0 | Shipped |
| CI and API integration tests, JaCoCo gate | #21 (Sprint 1) | #35, #36 | v0.2.0 | Shipped |
| Security controls and threat model | #22 (Sprint 2) | #40; Dependabot removed in #58, restored in #85 | v0.2.0 | Partial. Dependabot restoration (#79) is in review; push protection is disabled (#83). |
| Deployment and runbook | #23 (Sprint 4) | #69, #73 | v0.4.0 | Shipped |
| Playwright vertical slice with axe | #18, #76 (Sprint 5) | #77; extended to edit, delete, and profile in #86 | after v0.5.0 | Merged, unreleased |
| Client tests on Jest | #78 | #84 | — | In review |
| ADRs (three, one superseded) | #26 | #87 | — | In review |

## Success measures

| # | Measure | Evidence | Status |
|---|---|---|---|
| S1 | Find a species and record a sighting in under 2 minutes, timed with 3 new users | No usability-test record in the repository | Not measured |
| S2 | Owner can create, view, edit, and delete; another user is denied | `SightingApiIntegrationTests` (cross-user read, update, delete return 403 and leave the row unchanged); Jest sighting tests; Playwright create, edit, delete | Met by automated tests |
| S3 | Main flow works on web and Android | Playwright runs the web flow in CI. No Android test record. | Partial |

## Not building

None of the "not building" items (social features, AI identification, public maps or GPS,
offline sync, push notifications, iOS support) were implemented. `app.json` contains an iOS
bundle identifier from the Expo template, but iOS is not built, tested, or supported.

## Verification gaps

These need people, devices, or console access. They are tracked in issues and not claimed as done:

- Live OAuth for all four combinations (GitHub and Google, on web and Android) against production: #82.
- Android development build against the production API: #82.
- Sprint retrospectives, Sprint 5 captain record, required status checks, and push protection: #83.
