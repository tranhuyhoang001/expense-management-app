package com.expense.currency;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExchangeRateRepository extends JpaRepository<ExchangeRate, Long> {
    Optional<ExchangeRate> findByBaseCodeAndQuoteCode(String baseCode, String quoteCode);

    List<ExchangeRate> findByBaseCode(String baseCode);
}
