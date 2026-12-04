package com.example.project03.admin;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Turns admin errors into RFC 9457 Problem Details responses that match docs/openapi.yaml. */
@RestControllerAdvice(basePackages = "com.example.project03.admin")
public class AdminErrors {
    /**
     * Builds the 403 response for a caller who is not an administrator.
     *
     * @param error the exception thrown by {@link AdminGuard#require}
     * @param request the current request, used for the {@code instance} field
     * @return a Problem Details body with type {@code /problems/forbidden}
     */
    @ExceptionHandler(AdminRequiredException.class)
    ProblemDetail forbidden(AdminRequiredException error, HttpServletRequest request) {
        ProblemDetail detail = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, error.getMessage());
        detail.setType(URI.create("/problems/forbidden"));
        detail.setTitle("Forbidden");
        detail.setInstance(URI.create(request.getRequestURI()));
        return detail;
    }
}
