import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MoneyInput } from '@/components/MoneyInput'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { todayIso } from '@/lib/format'
import { useCategories, useCurrencies, useSaveTransaction } from '@/lib/hooks'
import { useToast } from '@/components/ui/toast'
import { apiErrorMessage } from '@/lib/api'
import { useAuth } from '@/auth/AuthContext'
import type { Transaction, TransactionType } from '@/types'

interface TransactionFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Transaction | null
}

export function TransactionForm({ open, onOpenChange, editing }: TransactionFormProps) {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: categories = [] } = useCategories()
  const { data: currencies = [] } = useCurrencies()
  const save = useSaveTransaction()

  const [type, setType] = useState<TransactionType>('EXPENSE')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState(user?.baseCurrency ?? 'VND')
  const [categoryId, setCategoryId] = useState<string>('')
  const [occurredOn, setOccurredOn] = useState(todayIso())
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setType(editing.type)
      setAmount(String(editing.amount))
      setCurrency(editing.currency)
      setCategoryId(editing.categoryId ? String(editing.categoryId) : '')
      setOccurredOn(editing.occurredOn)
      setNote(editing.note ?? '')
    } else {
      setType('EXPENSE')
      setAmount('')
      setCurrency(user?.baseCurrency ?? 'VND')
      setCategoryId('')
      setOccurredOn(todayIso())
      setNote('')
    }
    setError(null)
  }, [open, editing, user?.baseCurrency])

  const filteredCategories = categories.filter((c) => c.type === type)

  const submit = async () => {
    setError(null)
    const value = Number(amount)
    if (!value || value <= 0) {
      setError(t('validation.positiveAmount'))
      return
    }
    try {
      await save.mutateAsync({
        id: editing?.id,
        data: {
          type,
          amount: value,
          currency,
          categoryId: categoryId ? Number(categoryId) : null,
          occurredOn,
          note: note || null,
        },
      })
      toast({ title: t('transactions.saved'), variant: 'success' })
      onOpenChange(false)
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t('transactions.editTitle') : t('transactions.newTitle')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Type toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
            {(['EXPENSE', 'INCOME'] as TransactionType[]).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => { setType(tp); setCategoryId('') }}
                className={cn(
                  'rounded-md py-2 text-sm font-medium transition-all',
                  type === tp
                    ? tp === 'EXPENSE'
                      ? 'bg-destructive text-destructive-foreground shadow-sm'
                      : 'bg-success text-success-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tp === 'EXPENSE' ? t('common.expense') : t('common.income')}
              </button>
            ))}
          </div>

          {/* Amount + currency */}
          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="amount">{t('common.amount')}</Label>
              <MoneyInput id="amount" placeholder="0" value={amount} onValueChange={setAmount}
                currency={currency} locale={i18n.language} autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label>{t('common.currency')}</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {currencies.map((c) => <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label>{t('common.category')}</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger><SelectValue placeholder={t('common.uncategorized')} /></SelectTrigger>
              <SelectContent>
                {filteredCategories.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      {c.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="date">{t('common.date')}</Label>
            <Input id="date" type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} />
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <Label htmlFor="note">{t('common.note')} <span className="text-xs text-muted-foreground">({t('common.optional')})</span></Label>
            <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t('common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
