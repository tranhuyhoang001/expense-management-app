package com.expense.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(max = 255) String fullName,
            String baseCurrency,
            String locale
    ) {
    }

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record AuthResponse(String token, UserDto user) {
    }

    public record UserDto(
            Long id,
            String email,
            String fullName,
            String baseCurrency,
            String locale,
            String theme
    ) {
    }
}
