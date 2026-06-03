package com.expense.auth;

import com.expense.auth.AuthDtos.*;
import com.expense.category.CategoryRepository;
import com.expense.category.DefaultCategories;
import com.expense.common.ApiException;
import com.expense.security.JwtService;
import com.expense.user.User;
import com.expense.user.UserMapper;
import com.expense.user.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class AuthService {

    private static final Set<String> SUPPORTED_CURRENCIES =
            Set.of("VND", "USD", "EUR", "JPY", "GBP", "AUD", "SGD", "KRW", "CNY", "THB");

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, CategoryRepository categoryRepository,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("Email already registered");
        }
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName().trim());
        user.setBaseCurrency(normalizeCurrency(req.baseCurrency()));
        user.setLocale(req.locale() == null || req.locale().isBlank() ? "vi" : req.locale());
        user.setTheme("light");
        user = userRepository.save(user);

        categoryRepository.saveAll(DefaultCategories.buildFor(user.getId()));

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, UserMapper.toDto(user));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }
        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, UserMapper.toDto(user));
    }

    public UserDto me(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
        return UserMapper.toDto(user);
    }

    private String normalizeCurrency(String currency) {
        if (currency == null || currency.isBlank()) {
            return "VND";
        }
        String code = currency.trim().toUpperCase();
        return SUPPORTED_CURRENCIES.contains(code) ? code : "VND";
    }
}
