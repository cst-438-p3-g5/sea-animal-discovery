# ADR-0002: Provider-neutral identity with one provider per verified email

**Status:** Accepted
**Date:** Decided 2026-11-12 (#41 merged); recorded 2026-12-09
**Deciders:** Anthony (@anthonyduenez), reviewed by Athien (@acamberos1) and Julian (@julian-men)
**Supersedes:** [ADR-0001](0001-identify-users-by-github-id.md)
**Related PR(s):** [#41](https://github.com/cst-438-p3-g5/sea-animal-discovery/pull/41) (commit `87142bd`, merge `bde35b5`), [#64](https://github.com/cst-438-p3-g5/sea-animal-discovery/pull/64) (Google sign-in, merge `8449da9`, release `v0.3.0`)

> This ADR was written after the decision, from the code and PR history.

---

## Context

PRD-1 requires sign-in with GitHub **or** Google, and its acceptance criteria say two things:
an unverified provider email must be rejected without creating an account, and a verified email
already registered through the other provider must get `409` naming that provider. Under
[ADR-0001](0001-identify-users-by-github-id.md), the `github_id NOT NULL` key could not store a
Google account. The production database already held GitHub-only rows, and they had to keep
working without a migration tool.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Add a `google_id` column next to `github_id` | Small change | One column per provider; the cross-provider email rule still needs its own code |
| `(provider, provider_id)` unique key plus a unique email | One rule for every provider; the database enforces one account per email | Needs a backfill from `github_id` |
| Link accounts automatically when emails match | User can switch providers freely | Account takeover risk through a provider that verifies email loosely; PRD-1 asks for 409 instead |

## Decision

We will identify users by `(provider, provider_id)`, with a unique index on lowercased `email`,
and we will never merge accounts by email. Sign-in requires a verified email from the provider.
If the email is already registered with the other provider, the API returns `409` and names it.
`schema.sql` keeps `github_id` nullable and backfills `provider` / `provider_id` from it, so
existing accounts keep the same app user ID.

## Consequences

- **Good:** Adding Google (#64) needed no schema change. The email rule is enforced in the
  database, and a concurrent sign-in race is caught and turned into the same 409
  (`UserRepository.signIn`).
- **Bad:** A person cannot use both providers for one account. `github_id` is now a legacy column.
- **Follow-up:** Covered by `AuthApiIntegrationTests` (unverified email, 409 with provider name).
  The ERD (`docs/erd.md`) shows `provider` and `provider_id`.
