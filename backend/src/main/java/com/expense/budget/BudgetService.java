package com.expense.budget;

import com.expense.budget.BudgetDtos.BudgetRequest;
import com.expense.budget.BudgetDtos.BudgetStatus;
import com.expense.category.Category;
import com.expense.category.CategoryRepository;
import com.expense.common.ApiException;
import com.expense.currency.CurrencyService;
import com.expense.transaction.TransactionRepository;
import com.expense.user.User;
import com.expense.user.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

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

        return budgetRepository.findByUserIdAndPeriodMonthOrderByIdAsc(userId, month).stream()
                .map(b -> toStatus(b, user, from, to))
                .toList();
    }

    public BudgetStatus create(Long userId, BudgetRequest req) {
        User user = getUser(userId);
        validateCategory(userId, req.categoryId());
        Budget b = new Budget();
        b.setUserId(userId);
        apply(b, req);
        b = budgetRepository.save(b);
        YearMonth ym = parseMonth(b.getPeriodMonth());
        return toStatus(b, user, ym.atDay(1), ym.atEndOfMonth());
    }

    public BudgetStatus update(Long userId, Long id, BudgetRequest req) {
        User user = getUser(userId);
        validateCategory(userId, req.categoryId());
        Budget b = budgetRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Budget not found"));
        apply(b, req);
        b = budgetRepository.save(b);
        YearMonth ym = parseMonth(b.getPeriodMonth());
        return toStatus(b, user, ym.atDay(1), ym.atEndOfMonth());
    }

    public void delete(Long userId, Long id) {
        Budget b = budgetRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Budget not found"));
        budgetRepository.delete(b);
    }

    private BudgetStatus toStatus(Budget b, User user, LocalDate from, LocalDate to) {
        String base = user.getBaseCurrency();
        BigDecimal limitInBase = currencyService.convert(b.getAmount(), b.getCurrency(), base);
        BigDecimal spent = transactionRepository.sumExpenseForBudget(user.getId(), b.getCategoryId(), from, to);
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
