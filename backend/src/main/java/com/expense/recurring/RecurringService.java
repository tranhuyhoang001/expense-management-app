package com.expense.recurring;

import com.expense.category.Category;
import com.expense.category.CategoryRepository;
import com.expense.common.ApiException;
import com.expense.currency.CurrencyService;
import com.expense.recurring.RecurringDtos.RecurringRequest;
import com.expense.recurring.RecurringDtos.RecurringResponse;
import com.expense.transaction.Transaction;
import com.expense.transaction.TransactionRepository;
import com.expense.user.User;
import com.expense.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class RecurringService {

    private static final Logger log = LoggerFactory.getLogger(RecurringService.class);

    private final RecurringTransactionRepository recurringRepository;
    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final CurrencyService currencyService;

    public RecurringService(RecurringTransactionRepository recurringRepository,
                            TransactionRepository transactionRepository,
                            CategoryRepository categoryRepository,
                            UserRepository userRepository,
                            CurrencyService currencyService) {
        this.recurringRepository = recurringRepository;
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.currencyService = currencyService;
    }

    public List<RecurringResponse> list(Long userId) {
        return recurringRepository.findByUserIdOrderByNextRunOnAsc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    public RecurringResponse create(Long userId, RecurringRequest req) {
        validateCategory(userId, req.categoryId());
        RecurringTransaction r = new RecurringTransaction();
        r.setUserId(userId);
        apply(r, req);
        return toResponse(recurringRepository.save(r));
    }

    public RecurringResponse update(Long userId, Long id, RecurringRequest req) {
        validateCategory(userId, req.categoryId());
        RecurringTransaction r = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Recurring transaction not found"));
        apply(r, req);
        return toResponse(recurringRepository.save(r));
    }

    public void delete(Long userId, Long id) {
        RecurringTransaction r = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Recurring transaction not found"));
        recurringRepository.delete(r);
    }

    /** Generate due transactions for all active recurring rules up to today. Returns count created. */
    @Transactional
    public int generateDue(LocalDate today) {
        List<RecurringTransaction> due = recurringRepository.findByActiveTrueAndNextRunOnLessThanEqual(today);
        int created = 0;
        for (RecurringTransaction r : due) {
            User user = userRepository.findById(r.getUserId()).orElse(null);
            if (user == null) {
                continue;
            }
            // Catch up: create one transaction per missed occurrence.
            while (!r.getNextRunOn().isAfter(today)) {
                Transaction t = new Transaction();
                t.setUserId(r.getUserId());
                t.setCategoryId(r.getCategoryId());
                t.setType(r.getType());
                t.setAmount(r.getAmount());
                t.setCurrency(r.getCurrency());
                t.setAmountInBase(currencyService.convert(r.getAmount(), r.getCurrency(), user.getBaseCurrency()));
                t.setOccurredOn(r.getNextRunOn());
                t.setNote(r.getNote());
                transactionRepository.save(t);
                created++;
                r.setNextRunOn(r.getFrequency().next(r.getNextRunOn()));
            }
            recurringRepository.save(r);
        }
        if (created > 0) {
            log.info("Generated {} transactions from recurring rules", created);
        }
        return created;
    }

    private void apply(RecurringTransaction r, RecurringRequest req) {
        r.setCategoryId(req.categoryId());
        r.setType(req.type());
        r.setAmount(req.amount());
        r.setCurrency(req.currency().toUpperCase());
        r.setFrequency(req.frequency());
        r.setNextRunOn(req.nextRunOn());
        r.setNote(req.note());
        r.setActive(req.active() == null || req.active());
    }

    private void validateCategory(Long userId, Long categoryId) {
        if (categoryId != null) {
            categoryRepository.findByIdAndUserId(categoryId, userId)
                    .orElseThrow(() -> ApiException.badRequest("Invalid category"));
        }
    }

    private RecurringResponse toResponse(RecurringTransaction r) {
        Category c = r.getCategoryId() == null ? null
                : categoryRepository.findById(r.getCategoryId()).orElse(null);
        return new RecurringResponse(
                r.getId(),
                r.getCategoryId(),
                c == null ? null : c.getName(),
                c == null ? null : c.getColor(),
                c == null ? null : c.getIcon(),
                r.getType(),
                r.getAmount(),
                r.getCurrency(),
                r.getFrequency(),
                r.getNextRunOn(),
                r.getNote(),
                r.isActive()
        );
    }
}
