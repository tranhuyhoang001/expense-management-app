package com.expense.recurring;

import com.expense.common.Frequency;
import com.expense.common.TransactionType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class RecurringDtos {

    public record RecurringRequest(
            Long categoryId,
            @NotNull TransactionType type,
            @NotNull @DecimalMin(value = "0.0", inclusive = false) BigDecimal amount,
            @NotNull @Size(min = 3, max = 3) String currency,
            @NotNull Frequency frequency,
            @NotNull LocalDate nextRunOn,
            @Size(max = 500) String note,
            Boolean active
    ) {
    }

    public record RecurringResponse(
            Long id,
            Long categoryId,
            String categoryName,
            String categoryColor,
            String categoryIcon,
            TransactionType type,
            BigDecimal amount,
            String currency,
            Frequency frequency,
            LocalDate nextRunOn,
            String note,
            boolean active
    ) {
    }
}
