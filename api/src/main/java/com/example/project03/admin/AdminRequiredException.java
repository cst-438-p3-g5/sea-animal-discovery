package com.example.project03.admin;

/** Thrown when a signed-in caller is not an administrator. Mapped to a 403 Problem Details response. */
public class AdminRequiredException extends RuntimeException {
    public AdminRequiredException() {
        super("Administrator access is required.");
    }
}
