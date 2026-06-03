package com.expense.seed;

import com.expense.category.Category;
import com.expense.category.CategoryRepository;
import com.expense.category.DefaultCategories;
import com.expense.common.Frequency;
import com.expense.common.TransactionType;
import com.expense.currency.CurrencyService;
import com.expense.budget.Budget;
import com.expense.budget.BudgetRepository;
import com.expense.recurring.RecurringTransaction;
import com.expense.recurring.RecurringTransactionRepository;
import com.expense.transaction.Transaction;
import com.expense.transaction.TransactionRepository;
import com.expense.user.User;
import com.expense.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.Random;

/** Seeds a demo account with sample data so the UI is populated on first run. */
@Component
public class DemoSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoSeeder.class);
    private static final String DEMO_EMAIL = "demo@expense.app";

    private final boolean seedDemo;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final CurrencyService currencyService;
    private final PasswordEncoder passwordEncoder;

    public DemoSeeder(@Value("${app.seed-demo:false}") boolean seedDemo,
                      UserRepository userRepository, CategoryRepository categoryRepository,
                      TransactionRepository transactionRepository, BudgetRepository budgetRepository,
                      RecurringTransactionRepository recurringRepository, CurrencyService currencyService,
                      PasswordEncoder passwordEncoder) {
        this.seedDemo = seedDemo;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.recurringRepository = recurringRepository;
        this.currencyService = currencyService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!seedDemo || userRepository.existsByEmail(DEMO_EMAIL)) {
            return;
        }
        log.info("Seeding demo account ({})", DEMO_EMAIL);

        User user = new User();
        user.setEmail(DEMO_EMAIL);
        user.setPasswordHash(passwordEncoder.encode("demo1234"));
        user.setFullName("Demo User");
        user.setBaseCurrency("VND");
        user.setLocale("vi");
        user.setTheme("light");
        user = userRepository.save(user);
        final Long userId = user.getId();
        final String base = user.getBaseCurrency();

        List<Category> categories = categoryRepository.saveAll(DefaultCategories.buildFor(userId));
        Map<String, Category> byName = categories.stream()
                .collect(java.util.stream.Collectors.toMap(Category::getName, c -> c));

        Random rnd = new Random(42);
        // Generate sample expense/income across the last 4 months (VND amounts).
        String[] expenseCats = {"Food & Drink", "Transport", "Shopping", "Entertainment", "Bills & Utilities", "Health"};
        Map<String, int[]> ranges = Map.of(
                "Food & Drink", new int[]{40000, 250000},
                "Transport", new int[]{20000, 150000},
                "Shopping", new int[]{100000, 800000},
                "Entertainment", new int[]{50000, 400000},
                "Bills & Utilities", new int[]{200000, 1200000},
                "Health", new int[]{50000, 600000}
        );

        YearMonth start = YearMonth.now().minusMonths(3);
        for (int m = 0; m < 4; m++) {
            YearMonth ym = start.plusMonths(m);
            // Monthly salary income
            addTransaction(userId, byName.get("Salary"), TransactionType.INCOME,
                    new BigDecimal("18000000"), "VND", ym.atDay(5), "Monthly salary", base);
            // A handful of expenses spread through the month
            int count = 12 + rnd.nextInt(10);
            for (int i = 0; i < count; i++) {
                String catName = expenseCats[rnd.nextInt(expenseCats.length)];
                int[] r = ranges.get(catName);
                long amount = r[0] + (long) (rnd.nextDouble() * (r[1] - r[0]));
                amount = (amount / 1000) * 1000;
                int day = 1 + rnd.nextInt(ym.lengthOfMonth());
                addTransaction(userId, byName.get(catName), TransactionType.EXPENSE,
                        BigDecimal.valueOf(amount), "VND", ym.atDay(day), catName, base);
            }
        }

        // A sample budget for the current month
        Budget budget = new Budget();
        budget.setUserId(userId);
        budget.setCategoryId(byName.get("Food & Drink").getId());
        budget.setAmount(new BigDecimal("3000000"));
        budget.setCurrency("VND");
        budget.setPeriod("MONTHLY");
        budget.setPeriodMonth(YearMonth.now().toString());
        budgetRepository.save(budget);

        Budget overall = new Budget();
        overall.setUserId(userId);
        overall.setCategoryId(null);
        overall.setAmount(new BigDecimal("12000000"));
        overall.setCurrency("VND");
        overall.setPeriod("MONTHLY");
        overall.setPeriodMonth(YearMonth.now().toString());
        budgetRepository.save(overall);

        // A sample recurring rule (rent), next run early next month
        RecurringTransaction rent = new RecurringTransaction();
        rent.setUserId(userId);
        rent.setCategoryId(byName.get("Housing").getId());
        rent.setType(TransactionType.EXPENSE);
        rent.setAmount(new BigDecimal("5000000"));
        rent.setCurrency("VND");
        rent.setFrequency(Frequency.MONTHLY);
        rent.setNextRunOn(YearMonth.now().plusMonths(1).atDay(1));
        rent.setNote("Monthly rent");
        rent.setActive(true);
        recurringRepository.save(rent);

        log.info("Demo account seeded. Login with {} / demo1234", DEMO_EMAIL);
    }

    private void addTransaction(Long userId, Category category, TransactionType type, BigDecimal amount,
                                String currency, LocalDate date, String note, String base) {
        Transaction t = new Transaction();
        t.setUserId(userId);
        t.setCategoryId(category == null ? null : category.getId());
        t.setType(type);
        t.setAmount(amount);
        t.setCurrency(currency);
        t.setAmountInBase(currencyService.convert(amount, currency, base));
        t.setOccurredOn(date);
        t.setNote(note);
        transactionRepository.save(t);
    }
}
