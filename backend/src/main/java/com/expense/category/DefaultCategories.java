package com.expense.category;

import com.expense.common.TransactionType;

import java.util.List;

/** Default categories created for every new user. Names are localization keys handled on the client. */
public final class DefaultCategories {

    public record Seed(String name, TransactionType type, String color, String icon) {
    }

    private DefaultCategories() {
    }

    public static final List<Seed> DEFAULTS = List.of(
            // Expense
            new Seed("Food & Drink", TransactionType.EXPENSE, "#f97316", "utensils"),
            new Seed("Transport", TransactionType.EXPENSE, "#3b82f6", "car"),
            new Seed("Shopping", TransactionType.EXPENSE, "#ec4899", "shopping-bag"),
            new Seed("Housing", TransactionType.EXPENSE, "#8b5cf6", "home"),
            new Seed("Entertainment", TransactionType.EXPENSE, "#06b6d4", "gamepad-2"),
            new Seed("Health", TransactionType.EXPENSE, "#ef4444", "heart-pulse"),
            new Seed("Education", TransactionType.EXPENSE, "#14b8a6", "graduation-cap"),
            new Seed("Bills & Utilities", TransactionType.EXPENSE, "#eab308", "receipt"),
            new Seed("Other", TransactionType.EXPENSE, "#64748b", "tag"),
            // Income
            new Seed("Salary", TransactionType.INCOME, "#22c55e", "wallet"),
            new Seed("Bonus", TransactionType.INCOME, "#10b981", "gift"),
            new Seed("Investment", TransactionType.INCOME, "#0ea5e9", "trending-up"),
            new Seed("Other Income", TransactionType.INCOME, "#84cc16", "circle-dollar-sign")
    );

    public static List<Category> buildFor(Long userId) {
        return DEFAULTS.stream().map(seed -> {
            Category c = new Category();
            c.setUserId(userId);
            c.setName(seed.name());
            c.setType(seed.type());
            c.setColor(seed.color());
            c.setIcon(seed.icon());
            c.setDefault(true);
            return c;
        }).toList();
    }
}
