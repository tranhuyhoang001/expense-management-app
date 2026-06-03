package com.expense.transaction;

import com.expense.common.TransactionType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class TransactionDtos {

    public record TransactionRequest(
            Long categoryId,
            @NotNull TransactionType type,
            @NotNull @DecimalMin(value = "0.0", inclusive = false) BigDecimal amount,
            @NotNull @Size(min = 3, max = 3) String currency,
            @NotNull LocalDate occurredOn,
            @Size(max = 500) String note
    ) {
    }

    public record TransactionResponse(
            Long id,
            Long categoryId,
            String categoryName,
            String categoryColor,
            String categoryIcon,
            TransactionType type,
            BigDecimal amount,
            String currency,
            BigDecimal amountInBase,
            LocalDate occurredOn,
            String note
    ) {
    }

    public record SummaryResponse(
            String periodMonth,
            String baseCurrency,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal balance
    ) {
    }
}
