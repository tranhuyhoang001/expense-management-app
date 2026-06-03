package com.expense.currency;

import com.expense.common.ApiException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Converts monetary amounts between currencies using USD-pivot exchange rates
 * (stored as 1 USD = rate &lt;quote&gt;).
 */
@Service
public class CurrencyService {

    private final ExchangeRateRepository rateRepository;

    public CurrencyService(ExchangeRateRepository rateRepository) {
        this.rateRepository = rateRepository;
    }

    /** Convert {@code amount} from {@code fromCurrency} to {@code toCurrency}. */
    public BigDecimal convert(BigDecimal amount, String fromCurrency, String toCurrency) {
        if (amount == null) {
            return BigDecimal.ZERO;
        }
        String from = fromCurrency.toUpperCase();
        String to = toCurrency.toUpperCase();
        if (from.equals(to)) {
            return amount.setScale(4, RoundingMode.HALF_UP);
        }
        BigDecimal usdToFrom = usdRate(from);
        BigDecimal usdToTo = usdRate(to);
        // amount in USD = amount / usdToFrom ; then * usdToTo
        return amount.multiply(usdToTo)
                .divide(usdToFrom, 4, RoundingMode.HALF_UP);
    }

    public List<CurrencyDto> listCurrencies() {
        return rateRepository.findByBaseCode("USD").stream()
                .map(r -> new CurrencyDto(r.getQuoteCode(), r.getRate()))
                .sorted((a, b) -> a.code().compareTo(b.code()))
                .collect(Collectors.toList());
    }

    public Map<String, BigDecimal> usdRateMap() {
        return rateRepository.findByBaseCode("USD").stream()
                .collect(Collectors.toMap(ExchangeRate::getQuoteCode, ExchangeRate::getRate));
    }

    private BigDecimal usdRate(String currency) {
        return rateRepository.findByBaseCodeAndQuoteCode("USD", currency)
                .map(ExchangeRate::getRate)
                .orElseThrow(() -> ApiException.badRequest("No exchange rate for currency: " + currency));
    }

    public record CurrencyDto(String code, BigDecimal usdRate) {
    }
}
