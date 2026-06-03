package com.expense.security;

import com.expense.common.ApiException;
import org.springframework.security.core.context.SecurityContextHolder;

/** Helper to read the authenticated user id from the security context. */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static Long id() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthUser user) {
            return user.id();
        }
        throw ApiException.unauthorized("Not authenticated");
    }
}
