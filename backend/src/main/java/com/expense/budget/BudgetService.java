package com.expense.budget;

import com.expense.budget.BudgetDtos.BudgetRequest;
import com.expense.budget.BudgetDtos.BudgetStatus;
import com.expense.category.Category;
import com.expense.category.CategoryRepository;
import com.expense.common.ApiException;
import com.expense.common.TransactionType;
import com.expense.currency.CurrencyService;
import com.expense.transaction.Transaction;
import com.expense.transaction.TransactionRepository;
import com.expense.user.User;
import com.expense.user.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final CurrencyService currencyService;

    public BudgetService(BudgetRepository budgetRepository, TransactionRepository transactionRepository,
                         CategoryRepository categoryRepository, UserRepository userRepository,
                         CurrencyService currencyService) {
        this.budgetRepository = budgetRepository;
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.currencyService = currencyService;
    }

    public List<BudgetStatus> status(Long userId, String periodMonth) {
        User user = getUser(userId);
        String month = (periodMonth == null || periodMonth.isBlank()) ? YearMonth.now().toString() : periodMonth;
        YearMonth ym = parseMonth(month);
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();

        List<Transaction> periodTx = transactionRepository.findByUserIdAndOccurredOnBetween(userId, from, to);
        Map<String, BigDecimal> rates = currencyService.usdRateMap();
        return budgetRepository.findByUserIdAndPeriodMonthOrderByIdAsc(userId, month).stream()
                .map(b -> toStatus(b, user, periodTx, rates))
                .toList();
    }

    public BudgetStatus create(Long userId, BudgetRequest req) {
        User user = getUser(userId);
        validateCategory(userId, req.categoryId());
        Budget b = new Budget();
        b.setUserId(userId);
        apply(b, req);
        b = budgetRepository.save(b);
        return singleStatus(b, user);
    }

    public BudgetStatus update(Long userId, Long id, BudgetRequest req) {
        User user = getUser(userId);
        validateCategory(userId, req.categoryId());
        Budget b = budgetRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Budget not found"));
        apply(b, req);
        b = budgetRepository.save(b);
        return singleStatus(b, user);
    }

    public void delete(Long userId, Long id) {
        Budget b = budgetRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Budget not found"));
        budgetRepository.delete(b);
    }

    /** Load the period transactions + rates needed to compute a single budget's status. */
    private BudgetStatus singleStatus(Budget b, User user) {
        YearMonth ym = parseMonth(b.getPeriodMonth());
        List<Transaction> periodTx = transactionRepository.findByUserIdAndOccurredOnBetween(
                user.getId(), ym.atDay(1), ym.atEndOfMonth());
        return toStatus(b, user, periodTx, currencyService.usdRateMap());
    }

    private BudgetStatus toStatus(Budget b, User user, List<Transaction> periodTx, Map<String, BigDecimal> rates) {
        String base = user.getBaseCurrency();
        BigDecimal limitInBase = currencyService.toBase(b.getAmount(), b.getCurrency(), base, rates);
        BigDecimal spent = periodTx.stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE)
                .filter(t -> b.getCategoryId() == null || b.getCategoryId().equals(t.getCategoryId()))
                .map(t -> currencyService.toBase(t.getAmount(), t.getCurrency(), base, rates))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = limitInBase.subtract(spent);
        double pct = limitInBase.compareTo(BigDecimal.ZERO) > 0
                ? spent.divide(limitInBase, 4, RoundingMode.HALF_UP).doubleValue() * 100
                : 0;
        Category c = b.getCategoryId() == null ? null
                : categoryRepository.findById(b.getCategoryId()).orElse(null);
        return new BudgetStatus(
                b.getId(),
                b.getCategoryId(),
                c == null ? null : c.getName(),
                c == null ? null : c.getColor(),
                c == null ? null : c.getIcon(),
                b.getPeriodMonth(),
                base,
                limitInBase,
                spent,
                remaining,
                Math.round(pct * 10) / 10.0
        );
    }

    private void apply(Budget b, BudgetRequest req) {
        b.setCategoryId(req.categoryId());
        b.setAmount(req.amount());
        b.setCurrency(req.currency().toUpperCase());
        b.setPeriod("MONTHLY");
        b.setPeriodMonth(req.periodMonth());
    }

    private void validateCategory(Long userId, Long categoryId) {
        if (categoryId != null) {
            categoryRepository.findByIdAndUserId(categoryId, userId)
                    .orElseThrow(() -> ApiException.badRequest("Invalid category"));
        }
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
    }

    private YearMonth parseMonth(String periodMonth) {
        try {
            return YearMonth.parse(periodMonth);
        } catch (Exception e) {
            throw ApiException.badRequest("Invalid month format, expected yyyy-MM");
        }
    }
}
