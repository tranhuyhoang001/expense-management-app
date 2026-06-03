package com.expense.budget;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {
    List<Budget> findByUserIdAndPeriodMonthOrderByIdAsc(Long userId, String periodMonth);

    Optional<Budget> findByIdAndUserId(Long id, Long userId);
}
