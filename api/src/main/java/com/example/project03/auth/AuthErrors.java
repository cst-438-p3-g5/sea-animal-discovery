package com.example.project03.auth;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

// Runs before Spring Boot's ProblemDetailsExceptionHandler, which would otherwise
// handle ResponseStatusException first and drop the /problems/... type.
@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = AuthController.class)
public class AuthErrors {
    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail authError(ResponseStatusException error) {
        var detail = ProblemDetail.forStatusAndDetail(error.getStatusCode(), error.getReason());
        String type = switch (error.getStatusCode().value()) {
            case 400 -> "validation-error";
            case 401 -> "unauthorized";
            case 409 -> "conflict";
            default -> "auth-error";
        };
        detail.setType(java.net.URI.create("/problems/" + type));
        return detail;
    }
}
