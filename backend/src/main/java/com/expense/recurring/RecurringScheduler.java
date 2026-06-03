package com.expense.recurring;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class RecurringScheduler {

    private final RecurringService recurringService;

    public RecurringScheduler(RecurringService recurringService) {
        this.recurringService = recurringService;
    }

    /** Runs daily at 01:00 to materialize due recurring transactions. */
    @Scheduled(cron = "0 0 1 * * *")
    public void generateDaily() {
        recurringService.generateDue(LocalDate.now());
    }
}
