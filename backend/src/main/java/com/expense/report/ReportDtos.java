package com.expense.report;

import com.expense.common.TransactionType;

import java.math.BigDecimal;

public final class ReportDtos {

    public record CategorySlice(
            Long categoryId,
            String categoryName,
            String color,
            String icon,
            BigDecimal total,
            double percentage
    ) {
    }

    public record TrendPoint(
            String label,      // date (yyyy-MM-dd) or month (yyyy-MM)
            BigDecimal income,
            BigDecimal expense
    ) {
    }

    public record ByCategoryResponse(
            String baseCurrency,
            TransactionType type,
            BigDecimal total,
            java.util.List<CategorySlice> slices
    ) {
    }

    public record TrendResponse(
            String baseCurrency,
            java.util.List<TrendPoint> points
    ) {
    }
}
