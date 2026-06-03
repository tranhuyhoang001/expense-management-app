package com.expense.security;

/** Lightweight authenticated principal stored in the security context. */
public record AuthUser(Long id, String email) {
}
