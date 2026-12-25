package com.foodflow.security;

import com.foodflow.enums.Role;

/**
 * Authenticated principal stored in the SecurityContext after JWT verification.
 */
public record UserPrincipal(Long id, String email, Role role) {
}