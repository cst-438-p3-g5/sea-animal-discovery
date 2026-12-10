# ADR-0001: Identify users by their GitHub account ID

**Status:** Superseded by [ADR-0002](0002-provider-neutral-identity.md)
**Date:** Decided 2026-11-05 (#34 merged); recorded 2026-12-09
**Deciders:** Anthony (@anthonyduenez), reviewed by Athien (@acamberos1) and Julian (@julian-men)
**Supersedes:** none
**Related PR(s):** [#34](https://github.com/cst-438-p3-g5/sea-animal-discovery/pull/34) (merge commit `a79e629`, release `v0.1.0`)

> This ADR was written after the decision, from the code and PR history. It records what #34
> shipped, not a new choice.

---

## Context

PRD-1 needs a signed-in account so that sightings can belong to a person. In Sprint 1 the only
working provider was GitHub (#4), and Google sign-in was planned for a later sprint (#5). The
account key had to stay the same when a user changed the email on their GitHub account.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Key `app_user` on GitHub's numeric user ID | Never changes, even after an email change; simple unique column | Only works for GitHub |
| Key on email address | Same key for any provider | Emails change; matching by email can merge two people's accounts |
| Generic `(provider, provider_id)` columns from the start | Ready for Google | More design than Sprint 1 needed |

## Decision

We stored GitHub's numeric ID in `app_user.github_id VARCHAR(32) NOT NULL UNIQUE` and upserted on
it (`ON CONFLICT (github_id)`). The app's own UUID is the JWT subject, and a later sign-in updates
only the verified email.

## Consequences

- **Good:** One account per GitHub user, and email changes do not split accounts.
- **Bad:** Google sign-in had no column to use, and `NOT NULL` on `github_id` blocked any
  non-GitHub account.
- **Follow-up:** Replaced by provider-neutral identity in [ADR-0002](0002-provider-neutral-identity.md)
  (#41, commit `87142bd`). `github_id` stays as a nullable column so existing rows still work.
