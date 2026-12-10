package com.example.project03.auth;

import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class AuthController {
    static final int MAX_DISPLAY_NAME = 50;

    private final AuthService auth;
    private final UserRepository users;

    public AuthController(AuthService auth, UserRepository users) {
        this.auth = auth;
        this.users = users;
    }

    @PostMapping("/auth/github")
    public ResponseEntity<AuthService.SignInResponse> signInGithub(@RequestBody CodeRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(auth.signIn(request.code(), request.code_verifier(), request.redirect_uri()));
    }

    @PostMapping("/auth/github/device")
    public ResponseEntity<GithubClient.DeviceAuthorization> startGithubDeviceFlow() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(auth.startGithubDeviceFlow());
    }

    @PostMapping("/auth/github/device/poll")
    public ResponseEntity<AuthService.GithubDevicePollResponse> pollGithubDeviceFlow(@RequestBody DeviceCodeRequest request) {
        var response = auth.pollGithubDeviceFlow(request.device_code());
        var status = "authorized".equals(response.status()) ? HttpStatus.OK : HttpStatus.ACCEPTED;
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(response);
    }

    @PostMapping("/auth/google")
    public ResponseEntity<AuthService.SignInResponse> signInGoogle(@RequestBody CodeRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(auth.signInGoogle(request.code(), request.code_verifier(), request.redirect_uri()));
    }

    @PostMapping("/auth/google/native")
    public ResponseEntity<AuthService.SignInResponse> signInGoogleNative(@RequestBody NativeCodeRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(auth.signInGoogleNative(request.code()));
    }

    @GetMapping("/users/me")
    public ResponseEntity<UserRepository.User> me(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(users.find(jwt.getSubject()));
    }

    @PatchMapping("/users/me")
    public ResponseEntity<UserRepository.User> updateProfile(@AuthenticationPrincipal Jwt jwt,
                                                             @RequestBody(required = false) ProfileUpdate request) {
        String name = request == null || request.display_name() == null ? "" : request.display_name().trim();
        if (name.isEmpty() || name.length() > MAX_DISPLAY_NAME) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "display_name must be 1 to " + MAX_DISPLAY_NAME + " characters.");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(users.updateDisplayName(jwt.getSubject(), name));
    }

    @DeleteMapping("/users/me")
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal Jwt jwt) {
        users.delete(jwt.getSubject());
        return ResponseEntity.noContent().build();
    }

    public record CodeRequest(String code, String code_verifier, String redirect_uri) {}
    public record DeviceCodeRequest(String device_code) {}
    public record NativeCodeRequest(String code) {}
    public record ProfileUpdate(String display_name) {}
}
