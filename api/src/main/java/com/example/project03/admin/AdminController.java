package com.example.project03.admin;

import com.example.project03.auth.UserRepository;
import com.example.project03.sighting.SightingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Administrator-only endpoints. Every action calls {@link AdminGuard} before doing any work. */
@RestController
public class AdminController {
    private final AdminGuard guard;
    private final UserRepository users;
    private final SightingRepository sightings;

    public AdminController(AdminGuard guard, UserRepository users, SightingRepository sightings) {
        this.guard = guard;
        this.users = users;
        this.sightings = sightings;
    }

    @GetMapping("/admin/users")
    public List<UserRepository.AdminUser> listUsers(@AuthenticationPrincipal Jwt jwt) {
        guard.require(jwt);
        return users.findAllWithRole();
    }

    @GetMapping("/admin/users/{userId}/sightings")
    public List<SightingRepository.Sighting> listUserSightings(
            @AuthenticationPrincipal Jwt jwt, @PathVariable String userId) {
        guard.require(jwt);
        if (!users.exists(userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "The user does not exist.");
        }
        return sightings.findByUserId(userId);
    }

    @DeleteMapping("/admin/users/{userId}/sightings/{sightingId}")
    public ResponseEntity<Void> deleteUserSighting(
            @AuthenticationPrincipal Jwt jwt, @PathVariable String userId, @PathVariable String sightingId) {
        guard.require(jwt);
        if (sightings.deleteByIdAndUserId(sightingId, userId) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "The sighting does not exist for this user.");
        }
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/users/{userId}")
    public ResponseEntity<Void> deleteUser(@AuthenticationPrincipal Jwt jwt, @PathVariable String userId) {
        guard.require(jwt);
        if (!users.delete(userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "The user does not exist.");
        }
        return ResponseEntity.noContent().build();
    }
}
