package com.expense.common;

import java.time.LocalDate;

public enum Frequency {
    DAILY,
    WEEKLY,
    MONTHLY,
    YEARLY;

    /** Advance the given date by one unit of this frequency. */
    public LocalDate next(LocalDate from) {
        return switch (this) {
            case DAILY -> from.plusDays(1);
            case WEEKLY -> from.plusWeeks(1);
            case MONTHLY -> from.plusMonths(1);
            case YEARLY -> from.plusYears(1);
        };
    }
}
