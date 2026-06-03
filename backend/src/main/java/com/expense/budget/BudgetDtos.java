package com.expense.budget;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public final class BudgetDtos {

    public record BudgetRequest(
            Long categoryId,
            @NotNull @DecimalMin(value = "0.0", inclusive = false) BigDecimal amount,
            @NotNull @Size(min = 3, max = 3) String currency,
            @NotNull @Pattern(regexp = "\\d{4}-\\d{2}", message = "expected yyyy-MM") String periodMonth
    ) {
    }

    public record BudgetStatus(
            Long id,
            Long categoryId,
            String categoryName,
            String categoryColor,
            String categoryIcon,
            String periodMonth,
            String baseCurrency,
            BigDecimal limitInBase,
            BigDecimal spentInBase,
            BigDecimal remainingInBase,
            double percentage
    ) {
    }
}
