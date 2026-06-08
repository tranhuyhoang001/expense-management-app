package com.expense.transaction;

import com.expense.common.TransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findByIdAndUserId(Long id, Long userId);

    List<Transaction> findByUserId(Long userId);

    @Query("""
            SELECT t FROM Transaction t
            WHERE t.userId = :userId
              AND (:type IS NULL OR t.type = :type)
              AND (:categoryId IS NULL OR t.categoryId = :categoryId)
              AND (:from IS NULL OR t.occurredOn >= :from)
              AND (:to IS NULL OR t.occurredOn <= :to)
              AND (:search IS NULL OR LOWER(t.note) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY t.occurredOn DESC, t.id DESC
            """)
    Page<Transaction> search(@Param("userId") Long userId,
                             @Param("type") TransactionType type,
                             @Param("categoryId") Long categoryId,
                             @Param("from") LocalDate from,
                             @Param("to") LocalDate to,
                             @Param("search") String search,
                             Pageable pageable);

    List<Transaction> findTop5ByUserIdOrderByOccurredOnDescIdDesc(Long userId);

    @Query("""
            SELECT COALESCE(SUM(t.amountInBase), 0) FROM Transaction t
            WHERE t.userId = :userId AND t.type = :type
              AND t.occurredOn BETWEEN :from AND :to
            """)
    java.math.BigDecimal sumByType(@Param("userId") Long userId,
                                   @Param("type") TransactionType type,
                                   @Param("from") LocalDate from,
                                   @Param("to") LocalDate to);

    @Query("""
            SELECT COALESCE(SUM(t.amountInBase), 0) FROM Transaction t
            WHERE t.userId = :userId AND t.type = 'EXPENSE'
              AND (:categoryId IS NULL OR t.categoryId = :categoryId)
              AND t.occurredOn BETWEEN :from AND :to
            """)
    java.math.BigDecimal sumExpenseForBudget(@Param("userId") Long userId,
                                             @Param("categoryId") Long categoryId,
                                             @Param("from") LocalDate from,
                                             @Param("to") LocalDate to);

    @Query("""
            SELECT t.categoryId AS categoryId, COALESCE(SUM(t.amountInBase), 0) AS total
            FROM Transaction t
            WHERE t.userId = :userId AND t.type = :type
              AND t.occurredOn BETWEEN :from AND :to
            GROUP BY t.categoryId
            """)
    List<CategoryTotal> totalsByCategory(@Param("userId") Long userId,
                                         @Param("type") TransactionType type,
                                         @Param("from") LocalDate from,
                                         @Param("to") LocalDate to);

    @Query("""
            SELECT t.occurredOn AS day, t.type AS type, COALESCE(SUM(t.amountInBase), 0) AS total
            FROM Transaction t
            WHERE t.userId = :userId
              AND t.occurredOn BETWEEN :from AND :to
            GROUP BY t.occurredOn, t.type
            ORDER BY t.occurredOn ASC
            """)
    List<DailyTotal> dailyTotals(@Param("userId") Long userId,
                                 @Param("from") LocalDate from,
                                 @Param("to") LocalDate to);

    interface CategoryTotal {
        Long getCategoryId();
        java.math.BigDecimal getTotal();
    }

    interface DailyTotal {
        LocalDate getDay();
        TransactionType getType();
        java.math.BigDecimal getTotal();
    }
}
