# Expo client

The Expo client lives here. For the API, database, and full onboarding instructions, start at the [repository README](../../README.md) and [onboarding runbook](../../docs/runbook.md).

## Run locally

macOS/Linux/Git Bash:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Windows Command Prompt:

```cmd
copy .env.example .env
```

```bash
npm ci
npx expo start
```

Press `w` for web, `a` for Android, or `i` for the iOS simulator on macOS. The `EXPO_PUBLIC_*` settings in `.env` are public client configuration; never put a provider secret, database password, or JWT signing key here.

When the API is running with the local Docker Compose profile, `.env.example` enables a username/password form below GitHub sign-in. Use username `testuser` and password `tidepool123`. This seeded account is for local development only.

GitHub sign-in setup is documented in [docs/github-sign-in.md](../../docs/github-sign-in.md),
and Google web/Android sign-in setup is documented in
[docs/google-sign-in.md](../../docs/google-sign-in.md). Both providers use the
same PKCE flow and app session after sign-in.

## Checks

```bash
npm test
npx expo lint
npx tsc --noEmit
```
