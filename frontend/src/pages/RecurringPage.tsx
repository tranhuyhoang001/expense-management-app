import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2, Repeat, Loader2, Play } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MoneyInput } from '@/components/MoneyInput'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CategoryIcon } from '@/components/CategoryIcon'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useToast } from '@/components/ui/toast'
import { apiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { formatCurrency, formatDate, todayIso } from '@/lib/format'
import {
  useCategories, useCurrencies, useDeleteRecurring, useRecurring, useRunRecurring, useSaveRecurring,
} from '@/lib/hooks'
import { useAuth } from '@/auth/AuthContext'
import type { Frequency, Recurring, TransactionType } from '@/types'

const FREQUENCIES: Frequency[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']

export function RecurringPage() {
  const { t, i18n } = useTranslation()
  const { toast } = useToast()
  const { data: items = [], isLoading } = useRecurring()
  const del = useDeleteRecurring()
  const save = useSaveRecurring()
  const run = useRunRecurring()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Recurring | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const openNew = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (r: Recurring) => { setEditing(r); setFormOpen(true) }

  const toggleActive = async (r: Recurring) => {
    await save.mutateAsync({
      id: r.id,
      data: {
        categoryId: r.categoryId, type: r.type, amount: r.amount, currency: r.currency,
        frequency: r.frequency, nextRunOn: r.nextRunOn, note: r.note, active: !r.active,
      },
    })
  }

  const confirmDelete = async () => {
    if (deleteId == null) return
    await del.mutateAsync(deleteId)
    toast({ title: t('recurring.deleted'), variant: 'success' })
    setDeleteId(null)
  }

  const runNow = async () => {
    const res = await run.mutateAsync()
    toast({ title: t('recurring.generated', { count: res.created }), variant: 'success' })
  }

  return (
    <>
      <PageHeader
        title={t('recurring.title')}
        subtitle={t('recurring.subtitle')}
        actions={
          <>
            <Button variant="outline" onClick={runNow} disabled={run.isPending} className="gap-1.5">
              {run.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {t('recurring.runNow')}
            </Button>
            <Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('recurring.addNew')}</Button>
          </>
        }
      />

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : items.length === 0 ? (
        <Card><EmptyState icon={Repeat} title={t('recurring.empty')} description={t('recurring.emptyHint')}
          action={<Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('recurring.addNew')}</Button>} /></Card>
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <Card key={r.id} className="group">
              <CardContent className="flex flex-wrap items-center gap-4 p-4">
                <CategoryIcon icon={r.categoryIcon} color={r.categoryColor} size={22} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{r.categoryName ?? r.note ?? t('common.uncategorized')}</p>
                    <Badge variant="muted">{t(`recurring.freq.${r.frequency}`)}</Badge>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {t('recurring.nextRun')}: {formatDate(r.nextRunOn, i18n.language)}{r.note ? ` · ${r.note}` : ''}
                  </p>
                </div>
                <span className={cn('text-sm font-semibold', r.type === 'INCOME' ? 'text-success' : 'text-foreground')}>
                  {r.type === 'INCOME' ? '+' : '−'}{formatCurrency(r.amount, r.currency, i18n.language)}
                </span>
                <div className="flex items-center gap-2">
                  <Switch checked={r.active} onCheckedChange={() => toggleActive(r)} />
                  <span className="hidden text-xs text-muted-foreground sm:inline">
                    {r.active ? t('recurring.active') : t('recurring.paused')}
                  </span>
                </div>
                <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(r)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => setDeleteId(r.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <RecurringFormDialog open={formOpen} onOpenChange={setFormOpen} editing={editing} />
      <ConfirmDialog open={deleteId != null} onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={confirmDelete} loading={del.isPending} />
    </>
  )
}

interface RecurringFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: Recurring | null
}

function RecurringFormDialog({ open, onOpenChange, editing }: RecurringFormProps) {
  const { t, i18n } = useTranslation()
  const { toast } = useToast()
  const { user } = useAuth()
  const { data: categories = [] } = useCategories()
  const { data: currencies = [] } = useCurrencies()
  const save = useSaveRecurring()

  const [type, setType] = useState<TransactionType>('EXPENSE')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState(user?.baseCurrency ?? 'VND')
  const [categoryId, setCategoryId] = useState<string>('')
  const [frequency, setFrequency] = useState<Frequency>('MONTHLY')
  const [nextRunOn, setNextRunOn] = useState(todayIso())
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const filteredCategories = categories.filter((c) => c.type === type)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setType(editing.type); setAmount(String(editing.amount)); setCurrency(editing.currency)
      setCategoryId(editing.categoryId ? String(editing.categoryId) : '')
      setFrequency(editing.frequency); setNextRunOn(editing.nextRunOn); setNote(editing.note ?? '')
    } else {
      setType('EXPENSE'); setAmount(''); setCurrency(user?.baseCurrency ?? 'VND')
      setCategoryId(''); setFrequency('MONTHLY'); setNextRunOn(todayIso()); setNote('')
    }
    setError(null)
  }, [open, editing, user?.baseCurrency])

  const submit = async () => {
    const value = Number(amount)
    if (!value || value <= 0) { setError(t('validation.positiveAmount')); return }
    try {
      await save.mutateAsync({
        id: editing?.id,
        data: {
          type, amount: value, currency,
          categoryId: categoryId ? Number(categoryId) : null,
          frequency, nextRunOn, note: note || null, active: editing?.active ?? true,
        },
      })
      toast({ title: t('recurring.saved'), variant: 'success' })
      onOpenChange(false)
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t('recurring.editTitle') : t('recurring.newTitle')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
            {(['EXPENSE', 'INCOME'] as TransactionType[]).map((tp) => (
              <button key={tp} type="button" onClick={() => { setType(tp); setCategoryId('') }}
                className={cn('rounded-md py-2 text-sm font-medium transition-all',
                  type === tp
                    ? tp === 'EXPENSE' ? 'bg-destructive text-destructive-foreground shadow-sm' : 'bg-success text-success-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground')}>
                {tp === 'EXPENSE' ? t('common.expense') : t('common.income')}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="r-amount">{t('common.amount')}</Label>
              <MoneyInput id="r-amount" placeholder="0" value={amount} onValueChange={setAmount}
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t('common.category')}</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger><SelectValue placeholder={t('common.uncategorized')} /></SelectTrigger>
                <SelectContent>
                  {filteredCategories.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t('recurring.frequency')}</Label>
              <Select value={frequency} onValueChange={(v) => setFrequency(v as Frequency)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FREQUENCIES.map((f) => <SelectItem key={f} value={f}>{t(`recurring.freq.${f}`)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="r-next">{t('recurring.nextRun')}</Label>
            <Input id="r-next" type="date" value={nextRunOn} onChange={(e) => setNextRunOn(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="r-note">{t('common.note')} <span className="text-xs text-muted-foreground">({t('common.optional')})</span></Label>
            <Input id="r-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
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
