package com.example.project03.auth;

import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private final GithubClient github;
    private final GoogleClient google;
    private final UserRepository users;
    private final JwtEncoder encoder;
    private final String githubRedirectUris;
    private final String googleRedirectUris;

    public AuthService(GithubClient github, GoogleClient google, UserRepository users, JwtEncoder encoder,
                       @Value("${auth.github.redirect-uris}") String githubRedirectUris,
                       @Value("${auth.google.redirect-uri}") String googleRedirectUris) {
        this.github = github;
        this.google = google;
        this.users = users;
        this.encoder = encoder;
        this.githubRedirectUris = githubRedirectUris;
        this.googleRedirectUris = googleRedirectUris;
    }

    public SignInResponse signIn(String code, String verifier, String requestedRedirectUri) {
        boolean allowedRedirect = githubRedirectUris.lines()
                .flatMap(value -> java.util.Arrays.stream(value.split(",")))
                .map(String::trim)
                .anyMatch(value -> value.equals(requestedRedirectUri));
        validateRequest(code, verifier, requestedRedirectUri, allowedRedirect);
        var user = users.signIn(github.authenticate(code, verifier, requestedRedirectUri));
        return issueToken(user);
    }

    public GithubClient.DeviceAuthorization startGithubDeviceFlow() {
        return github.requestDeviceAuthorization();
    }

    public GithubDevicePollResponse pollGithubDeviceFlow(String deviceCode) {
        var token = github.pollDeviceToken(deviceCode);
        if (token.access_token() == null || token.access_token().isBlank()) {
            String error = token.error() == null ? "github_error" : token.error();
            return switch (error) {
                case "authorization_pending", "slow_down" -> new GithubDevicePollResponse(error, token.interval(), null);
                case "expired_token" -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "The GitHub device code expired. Start sign-in again.");
                case "access_denied" -> throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "GitHub sign-in was cancelled.");
                case "device_flow_disabled" -> throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "GitHub Device Flow is disabled for this OAuth App.");
                case "incorrect_client_credentials" -> throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "GitHub sign-in is not configured for this OAuth App.");
                default -> throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "GitHub sign-in could not be completed.");
            };
        }
        var user = users.signIn(github.authenticateAccessToken(token.access_token()));
        return new GithubDevicePollResponse("authorized", token.interval(), issueToken(user));
    }

    public SignInResponse signInGoogle(String code, String verifier, String requestedRedirectUri) {
        validateGoogleRequest(code, verifier, requestedRedirectUri);
        var identity = google.authenticate(code, verifier, requestedRedirectUri);
        var user = users.signIn("google", identity.id(), identity.email(), identity.displayName());
        return issueToken(user);
    }

    public SignInResponse signInGoogleNative(String code) {
        if (code == null || code.isBlank() || code.length() > 4096) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A Google authorization code is required.");
        }
        var identity = google.authenticateServerCode(code);
        var user = users.signIn("google", identity.id(), identity.email(), identity.displayName());
        return issueToken(user);
    }

    private void validateGoogleRequest(String code, String verifier, String requestedRedirectUri) {
        boolean allowedRedirect = googleRedirectUris.lines()
                .flatMap(value -> java.util.Arrays.stream(value.split(",")))
                .map(String::trim).anyMatch(value -> value.equals(requestedRedirectUri));
        validateRequest(code, verifier, requestedRedirectUri, allowedRedirect);
    }

    private static void validateRequest(String code, String verifier, String requestedRedirectUri,
                                        String configuredRedirectUri) {
        validateRequest(code, verifier, requestedRedirectUri,
                configuredRedirectUri != null && configuredRedirectUri.equals(requestedRedirectUri));
    }

    private static void validateRequest(String code, String verifier, String requestedRedirectUri,
                                        boolean allowedRedirect) {
        if (code == null || code.isBlank() || code.length() > 1024
                || verifier == null || !verifier.matches("[A-Za-z0-9._~-]{43,128}")
                || !allowedRedirect) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A code, PKCE verifier, and configured redirect_uri are required.");
        }
    }

    public SignInResponse signInAsTestUser(String userId) {
        return issueToken(users.find(userId));
    }
    private SignInResponse issueToken(UserRepository.User user) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer(AuthConfig.ISSUER).subject(user.id())
                .issuedAt(now).expiresAt(now.plusSeconds(3600)).build();
        String token = encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new SignInResponse(token, "Bearer", user);
    }

    public record SignInResponse(String access_token, String token_type, UserRepository.User user) {}
    public record GithubDevicePollResponse(String status, Integer interval, SignInResponse session) {}
}
