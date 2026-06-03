import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatMonthLabel } from '@/lib/format'

interface MonthPickerProps {
  value: string // yyyy-MM
  onChange: (month: string) => void
}

function shift(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const date = new Date(y, m - 1 + delta, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function MonthPicker({ value, onChange }: MonthPickerProps) {
  const { i18n } = useTranslation()
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onChange(shift(value, -1))}>
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-[8.5rem] text-center text-sm font-semibold capitalize">
        {formatMonthLabel(value, i18n.language)}
      </span>
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onChange(shift(value, 1))}>
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}
