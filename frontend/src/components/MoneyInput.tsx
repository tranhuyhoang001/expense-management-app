import { useLayoutEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { ZERO_DECIMAL_CURRENCIES, numberSeparators } from '@/lib/format'

/** Group the integer part with thousands separators, dropping leading zeros. */
function groupInteger(digits: string, group: string): string {
  return digits.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, group)
}

/** Canonical numeric string ("1234.5") -> localized display ("1.234,5" / "1,234.5"). */
function toDisplay(raw: string, locale: string, allowDecimals: boolean): string {
  if (!raw) return ''
  const { group, decimal } = numberSeparators(locale)
  const [intRaw, decRaw = ''] = raw.split('.')
  const grouped = groupInteger(intRaw || '0', group)
  if (!allowDecimals || !raw.includes('.')) return grouped
  return `${grouped}${decimal}${decRaw}`
}

/** Localized text -> canonical numeric string, keeping only digits and one decimal separator. */
function toRaw(text: string, locale: string, allowDecimals: boolean): string {
  const { decimal } = numberSeparators(locale)
  let intPart = ''
  let decPart = ''
  let seenDecimal = false
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') {
      if (seenDecimal) {
        if (decPart.length < 2) decPart += ch
      } else {
        intPart += ch
      }
    } else if (allowDecimals && ch === decimal && !seenDecimal) {
      seenDecimal = true
    }
  }
  intPart = intPart.replace(/^0+(?=\d)/, '')
  if (!seenDecimal) return intPart
  return `${intPart === '' ? '0' : intPart}.${decPart}`
}

/** Digits and the decimal separator survive reformatting; only group separators move. */
function isStable(ch: string, decimal: string): boolean {
  return (ch >= '0' && ch <= '9') || ch === decimal
}

function countStable(s: string, decimal: string): number {
  let n = 0
  for (const ch of s) if (isStable(ch, decimal)) n++
  return n
}

/** Index just after the Nth stable character, so the caret keeps its place across reformatting. */
function caretAfterStable(formatted: string, count: number, decimal: string): number {
  if (count <= 0) {
    let i = 0
    while (i < formatted.length && !isStable(formatted[i], decimal)) i++
    return i
  }
  let seen = 0
  for (let i = 0; i < formatted.length; i++) {
    if (isStable(formatted[i], decimal) && ++seen === count) return i + 1
  }
  return formatted.length
}

type MoneyInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type' | 'inputMode'
> & {
  value: string
  onValueChange: (value: string) => void
  currency: string
  locale: string
}

/**
 * Text input that shows the amount with locale/currency-aware thousands separators
 * while typing, but reports a plain canonical numeric string ("1234.5") to the parent.
 */
export function MoneyInput({ value, onValueChange, currency, locale, ...rest }: MoneyInputProps) {
  const allowDecimals = !ZERO_DECIMAL_CURRENCIES.has(currency)
  const { decimal } = numberSeparators(locale)
  const ref = useRef<HTMLInputElement>(null)
  const pendingCaret = useRef<number | null>(null)

  // After React re-renders with the reformatted value, put the caret back where the user was.
  useLayoutEffect(() => {
    if (pendingCaret.current != null && ref.current) {
      const pos = caretAfterStable(ref.current.value, pendingCaret.current, decimal)
      ref.current.setSelectionRange(pos, pos)
      pendingCaret.current = null
    }
  })

  return (
    <Input
      {...rest}
      ref={ref}
      type="text"
      inputMode={allowDecimals ? 'decimal' : 'numeric'}
      value={toDisplay(value, locale, allowDecimals)}
      onChange={(e) => {
        const caret = e.target.selectionStart ?? e.target.value.length
        pendingCaret.current = countStable(e.target.value.slice(0, caret), decimal)
        onValueChange(toRaw(e.target.value, locale, allowDecimals))
      }}
    />
  )
}
