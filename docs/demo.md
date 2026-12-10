# Production demo guide

Use this short walkthrough to show the production web app using its hosted API and live catalog. Do not substitute sample data or describe a failed request as a successful live feature.

- Web app: https://sea-animal-discovery.onrender.com
- API: https://tidepool-api-3dhw.onrender.com
- What is shipped versus planned, and what is not yet verified: [planned-vs-shipped.md](planned-vs-shipped.md)

## Preflight

1. Open the web app in a browser and confirm the page loads.
2. Check [API health](https://tidepool-api-3dhw.onrender.com/actuator/health). Expect HTTP 200, overall `UP`, and `components.db.status` of `UP`. The last team-reported check showed the API and database healthy; check again before presenting.
3. Open [the species endpoint](https://tidepool-api-3dhw.onrender.com/species) and confirm it returns the catalog. Open a route such as [a species profile](https://sea-animal-discovery.onrender.com/species/sp-001) directly and refresh to confirm the SPA rewrite works.
4. If showing account features, use an authorized demo account and confirm GitHub sign-in and the profile check work before the session. The team recently reported GitHub sign-in working. Google sign-in is not part of this verified walkthrough.

If sign-in is unavailable but the API and catalog work, skip account-only steps and continue with public browsing. Do not use a local test account on production.

## Walkthrough

1. Start at the home screen and choose **Browse species**.
2. Search or browse the catalog and open a species profile.
3. Show the profile's identification, habitat, and conservation information.
4. If preflighted and authorized, sign in with GitHub, verify the profile, and record a temporary sighting using non-sensitive demo notes. Open **My Sightings** to show the saved entry, then remove it when finished.

## If production is unavailable

If the hosted API is down, do not claim that the production catalog, sign-in, or sightings are working. If the web shell loads, explain the screens while clearly noting live data is unavailable. Otherwise, switch to the local setup in the [repository README](../README.md) and [onboarding runbook](runbook.md) only if there is time to start and verify it; label that walkthrough as local, not production. If neither option is ready, use the architecture/runbook explanation instead of inventing a live fallback.

If GitHub sign-in alone fails, skip authenticated sighting steps and continue with public catalog browsing if it is healthy. Do not switch to Google sign-in unless the team has separately verified its production configuration and flow.
