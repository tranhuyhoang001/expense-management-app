package com.expense.recurring;

import com.expense.recurring.RecurringDtos.RecurringRequest;
import com.expense.recurring.RecurringDtos.RecurringResponse;
import com.expense.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recurring")
public class RecurringController {

    private final RecurringService recurringService;

    public RecurringController(RecurringService recurringService) {
        this.recurringService = recurringService;
    }

    @GetMapping
    public List<RecurringResponse> list() {
        return recurringService.list(CurrentUser.id());
    }

    @PostMapping
    public RecurringResponse create(@Valid @RequestBody RecurringRequest req) {
        return recurringService.create(CurrentUser.id(), req);
    }

    @PutMapping("/{id}")
    public RecurringResponse update(@PathVariable Long id, @Valid @RequestBody RecurringRequest req) {
        return recurringService.update(CurrentUser.id(), id, req);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        recurringService.delete(CurrentUser.id(), id);
    }

    /** Manually trigger generation of due recurring transactions (useful for testing). */
    @PostMapping("/run")
    public Map<String, Integer> run() {
        // Ensure the caller is authenticated; generation itself runs across the caller's rules and others' too,
        // but only the current user can trigger it here.
        CurrentUser.id();
        int created = recurringService.generateDue(LocalDate.now());
        return Map.of("created", created);
    }
}
