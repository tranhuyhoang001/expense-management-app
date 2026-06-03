package com.expense.transaction;

import com.expense.common.TransactionType;
import com.expense.security.CurrentUser;
import com.expense.transaction.TransactionDtos.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping
    public Page<TransactionResponse> list(
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return transactionService.search(CurrentUser.id(), type, categoryId, from, to, search, page, size);
    }

    @GetMapping("/summary")
    public SummaryResponse summary(@RequestParam(required = false) String month) {
        return transactionService.monthlySummary(CurrentUser.id(), month);
    }

    @GetMapping("/recent")
    public List<TransactionResponse> recent() {
        return transactionService.recent(CurrentUser.id());
    }

    @PostMapping
    public TransactionResponse create(@Valid @RequestBody TransactionRequest req) {
        return transactionService.create(CurrentUser.id(), req);
    }

    @PutMapping("/{id}")
    public TransactionResponse update(@PathVariable Long id, @Valid @RequestBody TransactionRequest req) {
        return transactionService.update(CurrentUser.id(), id, req);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        transactionService.delete(CurrentUser.id(), id);
    }
}
