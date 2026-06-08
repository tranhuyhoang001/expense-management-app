package com.expense.transaction;

import com.expense.category.Category;
import com.expense.category.CategoryRepository;
import com.expense.common.ApiException;
import com.expense.common.TransactionType;
import com.expense.currency.CurrencyService;
import com.expense.transaction.TransactionDtos.*;
import com.expense.user.User;
import com.expense.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final CurrencyService currencyService;

    public TransactionService(TransactionRepository transactionRepository,
                              CategoryRepository categoryRepository,
                              UserRepository userRepository,
                              CurrencyService currencyService) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.currencyService = currencyService;
    }

    public Page<TransactionResponse> search(Long userId, TransactionType type, Long categoryId,
                                            LocalDate from, LocalDate to, String search,
                                            int page, int size) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<Transaction> result = transactionRepository.search(
                userId, type, categoryId, from, to, normalizedSearch,
                PageRequest.of(page, size));
        Map<Long, Category> categories = categoryLookup(userId);
        return result.map(t -> toResponse(t, categories));
    }

    public TransactionResponse create(Long userId, TransactionRequest req) {
        User user = getUser(userId);
        validateCategory(userId, req.categoryId());
        Transaction t = new Transaction();
        t.setUserId(userId);
        apply(t, req, user);
        return toResponse(transactionRepository.save(t), categoryLookup(userId));
    }

    public TransactionResponse update(Long userId, Long id, TransactionRequest req) {
        User user = getUser(userId);
        validateCategory(userId, req.categoryId());
        Transaction t = transactionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Transaction not found"));
        apply(t, req, user);
        return toResponse(transactionRepository.save(t), categoryLookup(userId));
    }

    public void delete(Long userId, Long id) {
        Transaction t = transactionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Transaction not found"));
        transactionRepository.delete(t);
    }

    /**
     * Recompute the stored base-currency amount for every transaction of the user.
     * Must be called whenever the user's base currency changes, otherwise the frozen
     * {@code amountInBase} values stay in the old base and corrupt every aggregate.
     */
    @Transactional
    public void recomputeBaseAmounts(Long userId, String newBaseCurrency) {
        List<Transaction> transactions = transactionRepository.findByUserId(userId);
        for (Transaction t : transactions) {
            t.setAmountInBase(currencyService.convert(t.getAmount(), t.getCurrency(), newBaseCurrency));
        }
        transactionRepository.saveAll(transactions);
    }

    public SummaryResponse monthlySummary(Long userId, String periodMonth) {
        User user = getUser(userId);
        YearMonth ym = parseMonth(periodMonth);
        LocalDate from = ym.atDay(1);
        LocalDate to = ym.atEndOfMonth();
        BigDecimal income = transactionRepository.sumByType(userId, TransactionType.INCOME, from, to);
        BigDecimal expense = transactionRepository.sumByType(userId, TransactionType.EXPENSE, from, to);
        return new SummaryResponse(ym.toString(), user.getBaseCurrency(), income, expense, income.subtract(expense));
    }

    public List<TransactionResponse> recent(Long userId) {
        Map<Long, Category> categories = categoryLookup(userId);
        return transactionRepository.findTop5ByUserIdOrderByOccurredOnDescIdDesc(userId).stream()
                .map(t -> toResponse(t, categories))
                .toList();
    }

    private void apply(Transaction t, TransactionRequest req, User user) {
        t.setCategoryId(req.categoryId());
        t.setType(req.type());
        t.setAmount(req.amount());
        t.setCurrency(req.currency().toUpperCase());
        t.setAmountInBase(currencyService.convert(req.amount(), req.currency(), user.getBaseCurrency()));
        t.setOccurredOn(req.occurredOn());
        t.setNote(req.note());
    }

    private void validateCategory(Long userId, Long categoryId) {
        if (categoryId != null) {
            categoryRepository.findByIdAndUserId(categoryId, userId)
                    .orElseThrow(() -> ApiException.badRequest("Invalid category"));
        }
    }

    private Map<Long, Category> categoryLookup(Long userId) {
        Map<Long, Category> map = new HashMap<>();
        for (Category c : categoryRepository.findByUserIdOrderByNameAsc(userId)) {
            map.put(c.getId(), c);
        }
        return map;
    }

    private TransactionResponse toResponse(Transaction t, Map<Long, Category> categories) {
        Category c = t.getCategoryId() == null ? null : categories.get(t.getCategoryId());
        return new TransactionResponse(
                t.getId(),
                t.getCategoryId(),
                c == null ? null : c.getName(),
                c == null ? null : c.getColor(),
                c == null ? null : c.getIcon(),
                t.getType(),
                t.getAmount(),
                t.getCurrency(),
                t.getAmountInBase(),
                t.getOccurredOn(),
                t.getNote()
        );
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
    }

    private YearMonth parseMonth(String periodMonth) {
        try {
            return periodMonth == null || periodMonth.isBlank()
                    ? YearMonth.now()
                    : YearMonth.parse(periodMonth);
        } catch (Exception e) {
            throw ApiException.badRequest("Invalid month format, expected yyyy-MM");
        }
    }
}
