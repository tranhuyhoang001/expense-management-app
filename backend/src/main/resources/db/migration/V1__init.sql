-- Expense Management — initial schema

CREATE TABLE users (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(255) NOT NULL,
    base_currency VARCHAR(3)   NOT NULL DEFAULT 'VND',
    locale        VARCHAR(5)   NOT NULL DEFAULT 'vi',
    theme         VARCHAR(10)  NOT NULL DEFAULT 'light',
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE categories (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT       NOT NULL,
    name       VARCHAR(100) NOT NULL,
    type       VARCHAR(10)  NOT NULL,           -- INCOME | EXPENSE
    color      VARCHAR(20)  NOT NULL DEFAULT '#6366f1',
    icon       VARCHAR(50)  NOT NULL DEFAULT 'tag',
    is_default TINYINT(1)   NOT NULL DEFAULT 0,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_categories_user (user_id),
    CONSTRAINT fk_categories_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE transactions (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    user_id        BIGINT        NOT NULL,
    category_id    BIGINT        NULL,
    type           VARCHAR(10)   NOT NULL,        -- INCOME | EXPENSE
    amount         DECIMAL(19,4) NOT NULL,
    currency       VARCHAR(3)    NOT NULL,
    amount_in_base DECIMAL(19,4) NOT NULL,
    occurred_on    DATE          NOT NULL,
    note           VARCHAR(500)  NULL,
    created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_tx_user_date (user_id, occurred_on),
    KEY idx_tx_category (category_id),
    CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_tx_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE budgets (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    user_id      BIGINT        NOT NULL,
    category_id  BIGINT        NULL,              -- NULL = overall budget
    amount       DECIMAL(19,4) NOT NULL,
    currency     VARCHAR(3)    NOT NULL,
    period       VARCHAR(10)   NOT NULL DEFAULT 'MONTHLY',
    period_month VARCHAR(7)    NOT NULL,          -- e.g. 2026-06
    created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_budget_user_month (user_id, period_month),
    CONSTRAINT fk_budget_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_budget_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE recurring_transactions (
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    user_id     BIGINT        NOT NULL,
    category_id BIGINT        NULL,
    type        VARCHAR(10)   NOT NULL,
    amount      DECIMAL(19,4) NOT NULL,
    currency    VARCHAR(3)    NOT NULL,
    frequency   VARCHAR(10)   NOT NULL,           -- DAILY | WEEKLY | MONTHLY | YEARLY
    next_run_on DATE          NOT NULL,
    note        VARCHAR(500)  NULL,
    active      TINYINT(1)    NOT NULL DEFAULT 1,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_recurring_user (user_id),
    KEY idx_recurring_due (active, next_run_on),
    CONSTRAINT fk_recurring_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_recurring_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE exchange_rates (
    id         BIGINT        NOT NULL AUTO_INCREMENT,
    base_code  VARCHAR(3)    NOT NULL,
    quote_code VARCHAR(3)    NOT NULL,
    rate       DECIMAL(19,8) NOT NULL,            -- 1 base_code = rate quote_code
    updated_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_rate_pair (base_code, quote_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed exchange rates relative to USD (1 USD = rate <quote>). Approximate values; editable later.
INSERT INTO exchange_rates (base_code, quote_code, rate) VALUES
    ('USD', 'USD', 1.00000000),
    ('USD', 'VND', 25400.00000000),
    ('USD', 'EUR', 0.92000000),
    ('USD', 'JPY', 157.00000000),
    ('USD', 'GBP', 0.79000000),
    ('USD', 'AUD', 1.52000000),
    ('USD', 'SGD', 1.35000000),
    ('USD', 'KRW', 1380.00000000),
    ('USD', 'CNY', 7.25000000),
    ('USD', 'THB', 36.50000000);
