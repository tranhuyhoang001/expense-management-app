-- Base-currency amounts are now computed at read time from `amount` + `currency`
-- using the current exchange rates, so changing the base currency no longer
-- requires rewriting every transaction row. The stored column is dropped.
ALTER TABLE transactions DROP COLUMN amount_in_base;
