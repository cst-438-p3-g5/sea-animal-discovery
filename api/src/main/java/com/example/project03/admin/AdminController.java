package com.example.project03.admin;

import com.example.project03.auth.UserRepository;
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

    public AdminController(AdminGuard guard, UserRepository users) {
        this.guard = guard;
        this.users = users;
    }

    @GetMapping("/admin/users")
    public List<UserRepository.AdminUser> listUsers(@AuthenticationPrincipal Jwt jwt) {
        guard.require(jwt);
        return users.findAllWithRole();
    }
}
