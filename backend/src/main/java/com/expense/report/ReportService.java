package com.expense.report;

import com.expense.category.Category;
import com.expense.category.CategoryRepository;
import com.expense.common.ApiException;
import com.expense.common.TransactionType;
import com.expense.report.ReportDtos.*;
import com.expense.transaction.TransactionRepository;
import com.expense.transaction.TransactionRepository.DailyTotal;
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

    public ReportService(TransactionRepository transactionRepository, CategoryRepository categoryRepository,
                         UserRepository userRepository) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    public ByCategoryResponse byCategory(Long userId, String periodMonth, TransactionType type) {
        User user = getUser(userId);
        YearMonth ym = parseMonth(periodMonth);
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();
        TransactionType t = type == null ? TransactionType.EXPENSE : type;

        Map<Long, Category> categories = categoryMap(userId);
        var totals = transactionRepository.totalsByCategory(userId, t, from, to);
        BigDecimal grandTotal = totals.stream()
                .map(TransactionRepository.CategoryTotal::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<CategorySlice> slices = new ArrayList<>();
        for (var row : totals) {
            Category c = row.getCategoryId() == null ? null : categories.get(row.getCategoryId());
            double pct = grandTotal.compareTo(BigDecimal.ZERO) > 0
                    ? row.getTotal().divide(grandTotal, 4, RoundingMode.HALF_UP).doubleValue() * 100
                    : 0;
            slices.add(new CategorySlice(
                    row.getCategoryId(),
                    c == null ? "Uncategorized" : c.getName(),
                    c == null ? "#94a3b8" : c.getColor(),
                    c == null ? "tag" : c.getIcon(),
                    row.getTotal(),
                    Math.round(pct * 10) / 10.0
            ));
        }
        slices.sort((a, b) -> b.total().compareTo(a.total()));
        return new ByCategoryResponse(user.getBaseCurrency(), t, grandTotal, slices);
    }

    /** Trend over the last {@code months} months (default 6), aggregated per month. */
    public TrendResponse trend(Long userId, Integer months) {
        User user = getUser(userId);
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
        for (DailyTotal row : transactionRepository.dailyTotals(userId, from, to)) {
            String key = row.getDay().format(monthFmt);
            BigDecimal[] pair = byMonth.get(key);
            if (pair == null) {
                continue;
            }
            if (row.getType() == TransactionType.INCOME) {
                pair[0] = pair[0].add(row.getTotal());
            } else {
                pair[1] = pair[1].add(row.getTotal());
            }
        }

        List<TrendPoint> points = byMonth.entrySet().stream()
                .map(e -> new TrendPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();
        return new TrendResponse(user.getBaseCurrency(), points);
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
