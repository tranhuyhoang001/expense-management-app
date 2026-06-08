package com.expense.report;

import com.expense.category.Category;
import com.expense.category.CategoryRepository;
import com.expense.common.ApiException;
import com.expense.common.TransactionType;
import com.expense.currency.CurrencyService;
import com.expense.report.ReportDtos.*;
import com.expense.transaction.Transaction;
import com.expense.transaction.TransactionRepository;
import com.expense.user.User;
import com.expense.user.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class ReportService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final CurrencyService currencyService;

    public ReportService(TransactionRepository transactionRepository, CategoryRepository categoryRepository,
                         UserRepository userRepository, CurrencyService currencyService) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.currencyService = currencyService;
    }

    public ByCategoryResponse byCategory(Long userId, String periodMonth, TransactionType type) {
        User user = getUser(userId);
        String base = user.getBaseCurrency();
        Map<String, BigDecimal> rates = currencyService.usdRateMap();
        YearMonth ym = parseMonth(periodMonth);
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();
        TransactionType t = type == null ? TransactionType.EXPENSE : type;

        Map<Long, Category> categories = categoryMap(userId);
        // Sum each category's transactions, converting to the base currency on the fly.
        Map<Long, BigDecimal> totals = new LinkedHashMap<>();
        for (Transaction tx : transactionRepository.findByUserIdAndOccurredOnBetween(userId, from, to)) {
            if (tx.getType() != t) {
                continue;
            }
            BigDecimal inBase = currencyService.toBase(tx.getAmount(), tx.getCurrency(), base, rates);
            totals.merge(tx.getCategoryId(), inBase, BigDecimal::add);
        }
        BigDecimal grandTotal = totals.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);

        List<CategorySlice> slices = new ArrayList<>();
        for (var entry : totals.entrySet()) {
            Long categoryId = entry.getKey();
            BigDecimal total = entry.getValue();
            Category c = categoryId == null ? null : categories.get(categoryId);
            double pct = grandTotal.compareTo(BigDecimal.ZERO) > 0
                    ? total.divide(grandTotal, 4, RoundingMode.HALF_UP).doubleValue() * 100
                    : 0;
            slices.add(new CategorySlice(
                    categoryId,
                    c == null ? "Uncategorized" : c.getName(),
                    c == null ? "#94a3b8" : c.getColor(),
                    c == null ? "tag" : c.getIcon(),
                    total,
                    Math.round(pct * 10) / 10.0
            ));
        }
        slices.sort((a, b) -> b.total().compareTo(a.total()));
        return new ByCategoryResponse(base, t, grandTotal, slices);
    }

    /** Trend over the last {@code months} months (default 6), aggregated per month. */
    public TrendResponse trend(Long userId, Integer months) {
        User user = getUser(userId);
        String base = user.getBaseCurrency();
        Map<String, BigDecimal> rates = currencyService.usdRateMap();
        int span = (months == null || months < 1 || months > 24) ? 6 : months;
        YearMonth end = YearMonth.now();
        YearMonth start = end.minusMonths(span - 1L);
        LocalDate from = start.atDay(1);
        LocalDate to = end.atEndOfMonth();

        // Initialize all months with zero so the chart has continuous points.
        Map<String, BigDecimal[]> byMonth = new LinkedHashMap<>();
        YearMonth cursor = start;
        while (!cursor.isAfter(end)) {
            byMonth.put(cursor.toString(), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            cursor = cursor.plusMonths(1);
        }

        DateTimeFormatter monthFmt = DateTimeFormatter.ofPattern("yyyy-MM");
        for (Transaction tx : transactionRepository.findByUserIdAndOccurredOnBetween(userId, from, to)) {
            BigDecimal[] pair = byMonth.get(tx.getOccurredOn().format(monthFmt));
            if (pair == null) {
                continue;
            }
            BigDecimal inBase = currencyService.toBase(tx.getAmount(), tx.getCurrency(), base, rates);
            if (tx.getType() == TransactionType.INCOME) {
                pair[0] = pair[0].add(inBase);
            } else {
                pair[1] = pair[1].add(inBase);
            }
        }

        List<TrendPoint> points = byMonth.entrySet().stream()
                .map(e -> new TrendPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();
        return new TrendResponse(base, points);
    }

    private Map<Long, Category> categoryMap(Long userId) {
        Map<Long, Category> map = new HashMap<>();
        for (Category c : categoryRepository.findByUserIdOrderByNameAsc(userId)) {
            map.put(c.getId(), c);
        }
        return map;
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
    }

    private YearMonth parseMonth(String periodMonth) {
        try {
            return periodMonth == null || periodMonth.isBlank() ? YearMonth.now() : YearMonth.parse(periodMonth);
        } catch (Exception e) {
            throw ApiException.badRequest("Invalid month format, expected yyyy-MM");
        }
    }
}
