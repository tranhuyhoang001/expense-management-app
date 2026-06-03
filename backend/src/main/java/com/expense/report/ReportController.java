package com.expense.report;

import com.expense.common.TransactionType;
import com.expense.report.ReportDtos.ByCategoryResponse;
import com.expense.report.ReportDtos.TrendResponse;
import com.expense.security.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/by-category")
    public ByCategoryResponse byCategory(@RequestParam(required = false) String month,
                                         @RequestParam(required = false) TransactionType type) {
        return reportService.byCategory(CurrentUser.id(), month, type);
    }

    @GetMapping("/trend")
    public TrendResponse trend(@RequestParam(required = false) Integer months) {
        return reportService.trend(CurrentUser.id(), months);
    }
}
