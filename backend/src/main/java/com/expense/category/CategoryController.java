package com.expense.category;

import com.expense.category.CategoryDtos.CategoryRequest;
import com.expense.category.CategoryDtos.CategoryResponse;
import com.expense.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryResponse> list() {
        return categoryService.list(CurrentUser.id());
    }

    @PostMapping
    public CategoryResponse create(@Valid @RequestBody CategoryRequest req) {
        return categoryService.create(CurrentUser.id(), req);
    }

    @PutMapping("/{id}")
    public CategoryResponse update(@PathVariable Long id, @Valid @RequestBody CategoryRequest req) {
        return categoryService.update(CurrentUser.id(), id, req);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        categoryService.delete(CurrentUser.id(), id);
    }
}
