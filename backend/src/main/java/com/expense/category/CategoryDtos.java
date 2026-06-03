package com.expense.category;

import com.expense.common.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class CategoryDtos {

    public record CategoryRequest(
            @NotBlank @Size(max = 100) String name,
            @NotNull TransactionType type,
            String color,
            String icon
    ) {
    }

    public record CategoryResponse(
            Long id,
            String name,
            TransactionType type,
            String color,
            String icon,
            boolean isDefault
    ) {
        public static CategoryResponse from(Category c) {
            return new CategoryResponse(c.getId(), c.getName(), c.getType(), c.getColor(), c.getIcon(), c.isDefault());
        }
    }
}
