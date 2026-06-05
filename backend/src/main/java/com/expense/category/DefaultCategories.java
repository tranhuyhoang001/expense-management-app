package com.expense.category;

import com.expense.common.TransactionType;

import java.util.List;

/** Danh mục mặc định tạo sẵn cho mỗi người dùng mới. Tên lưu trực tiếp bằng tiếng Việt. */
public final class DefaultCategories {

    public record Seed(String name, TransactionType type, String color, String icon) {
    }

    private DefaultCategories() {
    }

    public static final List<Seed> DEFAULTS = List.of(
            // Chi tiêu
            new Seed("Chợ/siêu thị", TransactionType.EXPENSE, "#f59e0b", "shopping-cart"),
            new Seed("Nhà cửa", TransactionType.EXPENSE, "#8b5cf6", "home"),
            new Seed("Hoá đơn", TransactionType.EXPENSE, "#eab308", "receipt"),
            new Seed("Di chuyển", TransactionType.EXPENSE, "#3b82f6", "car"),
            new Seed("Giải trí", TransactionType.EXPENSE, "#06b6d4", "gamepad-2"),
            new Seed("Ăn uống", TransactionType.EXPENSE, "#f97316", "utensils"),
            new Seed("Sức khoẻ", TransactionType.EXPENSE, "#ef4444", "heart-pulse"),
            new Seed("Học tập", TransactionType.EXPENSE, "#14b8a6", "graduation-cap"),
            new Seed("Đầu tư", TransactionType.EXPENSE, "#0ea5e9", "trending-up"),
            new Seed("Tiết kiệm", TransactionType.EXPENSE, "#10b981", "piggy-bank"),
            new Seed("Khác", TransactionType.EXPENSE, "#64748b", "tag"),
            // Thu nhập
            new Seed("Lương", TransactionType.INCOME, "#22c55e", "wallet"),
            new Seed("Thưởng", TransactionType.INCOME, "#ec4899", "gift"),
            new Seed("Thu nhập khác", TransactionType.INCOME, "#84cc16", "circle-dollar-sign")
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
