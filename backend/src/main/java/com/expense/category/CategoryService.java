package com.expense.category;

import com.expense.category.CategoryDtos.CategoryRequest;
import com.expense.category.CategoryDtos.CategoryResponse;
import com.expense.common.ApiException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<CategoryResponse> list(Long userId) {
        return categoryRepository.findByUserIdOrderByNameAsc(userId).stream()
                .map(CategoryResponse::from)
                .toList();
    }

    public CategoryResponse create(Long userId, CategoryRequest req) {
        Category c = new Category();
        c.setUserId(userId);
        apply(c, req);
        return CategoryResponse.from(categoryRepository.save(c));
    }

    public CategoryResponse update(Long userId, Long id, CategoryRequest req) {
        Category c = categoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        apply(c, req);
        return CategoryResponse.from(categoryRepository.save(c));
    }

    public void delete(Long userId, Long id) {
        Category c = categoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
        categoryRepository.delete(c);
    }

    private void apply(Category c, CategoryRequest req) {
        c.setName(req.name().trim());
        c.setType(req.type());
        if (req.color() != null && !req.color().isBlank()) {
            c.setColor(req.color().trim());
        }
        if (req.icon() != null && !req.icon().isBlank()) {
            c.setIcon(req.icon().trim());
        }
    }
}
