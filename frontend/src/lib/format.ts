export const ZERO_DECIMAL_CURRENCIES = new Set(['VND', 'JPY', 'KRW'])

/** Locale-specific grouping/decimal separators, matching how amounts are displayed. */
export function numberSeparators(locale: string): { group: string; decimal: string } {
  return locale.startsWith('vi') ? { group: '.', decimal: ',' } : { group: ',', decimal: '.' }
}

/** Format a numeric amount in the given currency, respecting the user's locale. */
export function formatCurrency(amount: number | string, currency: string, locale = 'vi'): string {
  const value = typeof amount === 'string' ? Number(amount) : amount
  const intlLocale = locale === 'vi' ? 'vi-VN' : 'en-US'
  const fractionDigits = ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value)
  } catch {
    return `${value.toLocaleString(intlLocale)} ${currency}`
  }
}

export function formatNumber(amount: number | string, locale = 'vi'): string {
  const value = typeof amount === 'string' ? Number(amount) : amount
  const intlLocale = locale === 'vi' ? 'vi-VN' : 'en-US'
  return new Intl.NumberFormat(intlLocale).format(value)
}

export function formatDate(date: string, locale = 'vi'): string {
  const intlLocale = locale === 'vi' ? 'vi-VN' : 'en-US'
  return new Date(date).toLocaleDateString(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/** Convert a yyyy-MM string into a localized "Month Year" label. */
export function formatMonthLabel(periodMonth: string, locale = 'vi'): string {
  const [year, month] = periodMonth.split('-').map(Number)
  const date = new Date(year, (month ?? 1) - 1, 1)
  const intlLocale = locale === 'vi' ? 'vi-VN' : 'en-US'
  return date.toLocaleDateString(intlLocale, { month: 'long', year: 'numeric' })
}
