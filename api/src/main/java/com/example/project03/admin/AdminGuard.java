package com.example.project03.admin;

import com.example.project03.auth.UserRepository;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/**
 * Server-side check for admin-only actions. The role is read from the database on every
 * call, never from the token, so a demoted or deleted account loses access immediately.
 */
@Component
public class AdminGuard {
    private final UserRepository users;

    public AdminGuard(UserRepository users) {
        this.users = users;
    }

    /**
     * Allows the request only when the caller's stored role is admin.
     *
     * @param jwt the verified token of the caller; its subject is the user id
     * @throws AdminRequiredException when the caller is not an administrator
     */
    public void require(Jwt jwt) {
        if (!users.isAdmin(jwt.getSubject())) {
            throw new AdminRequiredException();
        }
    }
}
