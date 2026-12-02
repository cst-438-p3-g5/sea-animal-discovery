# Google web and Android sign-in

## Configuration

The web client uses an OAuth authorization code and PKCE verifier with
`POST /auth/google`. Android uses Google's native Sign-In SDK and sends its
server authorization code to `POST /auth/google/native`. Both paths read the
OpenID Connect user-info response, require `email_verified: true`, and return
the same app JWT response as GitHub sign-in.

1. Create a Google OAuth **Web application** client for the web app. Add the
   local web redirect URI `http://localhost:8081` and the production web
   origin's exact redirect URI.
2. Create a Google OAuth **Android** client for package
   `com.anthonyduenez.seaanimaldiscovery` and the SHA-1 certificate used by
   the development build. The native SDK uses this client for Android account
   selection; the server authorization code is issued for the web client.
   Build the app as a development build because native Google Sign-In cannot
   run in Expo Go.
3. Set these API variables in the server environment. The web client secret
   stays on the API and is used to exchange Android server authorization codes.

   ```text
   GOOGLE_CLIENT_ID=<web-client-id>
   GOOGLE_CLIENT_SECRET=<web-client-secret>
   GOOGLE_REDIRECT_URIS=http://localhost:8081
   ```

   `GOOGLE_REDIRECT_URIS` may contain comma-separated web redirect URIs when
   more than one web deployment is active. The native URI is configured
   separately so the API can select the Android client without exposing a
   secret in the app.
4. Set the public client variables in
   `app/sea-animal-discovery/.env`:

   ```text
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<web-client-id>
   EXPO_PUBLIC_GOOGLE_WEB_REDIRECT_URI=http://localhost:8081
   ```

   Public client IDs are safe to bundle. Do not put a Google client secret,
   database credential, or JWT secret in an `EXPO_PUBLIC_*` variable.

## Flow and verification

The client uses `expo-auth-session` with a random state and S256 PKCE
challenge. Google returns a one-time authorization code to the web callback.
On Android, the native SDK returns a server authorization code created for the
web client. The API exchanges the appropriate code with Google's token
endpoint, then calls the OpenID Connect user-info endpoint with the returned
access token. Provider tokens are never returned to the app or stored in the
database.

Run the API tests with `cd api && ./gradlew test`. Run the client checks with
`npm test`, `npm run lint`, and `npx tsc --noEmit` from
`app/sea-animal-discovery`. Manual verification requires a configured Google
client and an Expo development build for Android.
