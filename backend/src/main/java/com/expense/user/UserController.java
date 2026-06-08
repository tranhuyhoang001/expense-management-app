package com.expense.user;

import com.expense.auth.AuthDtos.UserDto;
import com.expense.common.ApiException;
import com.expense.security.CurrentUser;
import com.expense.transaction.TransactionService;
import jakarta.validation.constraints.Size;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Set;

@RestController
@RequestMapping("/api/users/me")
public class UserController {

    private static final Set<String> SUPPORTED_CURRENCIES =
            Set.of("VND", "USD", "EUR", "JPY", "GBP", "AUD", "SGD", "KRW", "CNY", "THB");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TransactionService transactionService;

    public UserController(UserRepository userRepository, PasswordEncoder passwordEncoder,
                          TransactionService transactionService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.transactionService = transactionService;
    }

    public record SettingsRequest(String fullName, String baseCurrency, String locale, String theme) {
    }

    public record PasswordRequest(@Size(min = 6) String currentPassword, @Size(min = 6) String newPassword) {
    }

    @PutMapping("/settings")
    public UserDto updateSettings(@RequestBody SettingsRequest req) {
        User user = userRepository.findById(CurrentUser.id())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (req.fullName() != null && !req.fullName().isBlank()) {
            user.setFullName(req.fullName().trim());
        }
        boolean baseCurrencyChanged = false;
        if (req.baseCurrency() != null && !req.baseCurrency().isBlank()) {
            String code = req.baseCurrency().trim().toUpperCase();
            if (!SUPPORTED_CURRENCIES.contains(code)) {
                throw ApiException.badRequest("Unsupported currency: " + code);
            }
            baseCurrencyChanged = !code.equals(user.getBaseCurrency());
            user.setBaseCurrency(code);
        }
        if (req.locale() != null && !req.locale().isBlank()) {
            user.setLocale(req.locale());
        }
        if (req.theme() != null && !req.theme().isBlank()) {
            user.setTheme(req.theme());
        }
        UserDto dto = UserMapper.toDto(userRepository.save(user));
        // Re-base all stored amounts so aggregates stay correct after a currency switch.
        if (baseCurrencyChanged) {
            transactionService.recomputeBaseAmounts(user.getId(), user.getBaseCurrency());
        }
        return dto;
    }

    @PutMapping("/password")
    public void changePassword(@RequestBody PasswordRequest req) {
        User user = userRepository.findById(CurrentUser.id())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        if (req.currentPassword() == null || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect");
        }
        if (req.newPassword() == null || req.newPassword().length() < 6) {
            throw ApiException.badRequest("New password must be at least 6 characters");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }
}
