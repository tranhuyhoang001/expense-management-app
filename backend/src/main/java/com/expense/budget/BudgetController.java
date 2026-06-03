package com.expense.budget;

import com.expense.budget.BudgetDtos.BudgetRequest;
import com.expense.budget.BudgetDtos.BudgetStatus;
import com.expense.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    @GetMapping
    public List<BudgetStatus> list(@RequestParam(required = false) String month) {
        return budgetService.status(CurrentUser.id(), month);
    }

    @GetMapping("/status")
    public List<BudgetStatus> status(@RequestParam(required = false) String month) {
        return budgetService.status(CurrentUser.id(), month);
    }

    @PostMapping
    public BudgetStatus create(@Valid @RequestBody BudgetRequest req) {
        return budgetService.create(CurrentUser.id(), req);
    }

    @PutMapping("/{id}")
    public BudgetStatus update(@PathVariable Long id, @Valid @RequestBody BudgetRequest req) {
        return budgetService.update(CurrentUser.id(), id, req);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        budgetService.delete(CurrentUser.id(), id);
    }
}
