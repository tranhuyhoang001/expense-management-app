package com.expense.user;

import com.expense.auth.AuthDtos.UserDto;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserDto toDto(User user) {
        return new UserDto(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getBaseCurrency(),
                user.getLocale(),
                user.getTheme()
        );
    }
}
