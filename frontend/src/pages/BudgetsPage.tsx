import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2, PiggyBank, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { MonthPicker } from '@/components/MonthPicker'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MoneyInput } from '@/components/MoneyInput'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CategoryIcon } from '@/components/CategoryIcon'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useToast } from '@/components/ui/toast'
import { apiErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { currentMonth, formatCurrency } from '@/lib/format'
import { budgetTone } from '@/lib/budget'
import { useBudgets, useCategories, useCurrencies, useDeleteBudget, useSaveBudget } from '@/lib/hooks'
import { useAuth } from '@/auth/AuthContext'
import type { BudgetStatus } from '@/types'

export function BudgetsPage() {
  const { t, i18n } = useTranslation()
  const { toast } = useToast()
  const [month, setMonth] = useState(currentMonth())
  const { data: budgets = [], isLoading } = useBudgets(month)
  const del = useDeleteBudget()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<BudgetStatus | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const openNew = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (b: BudgetStatus) => { setEditing(b); setFormOpen(true) }

  const confirmDelete = async () => {
    if (deleteId == null) return
    await del.mutateAsync(deleteId)
    toast({ title: t('budgets.deleted'), variant: 'success' })
    setDeleteId(null)
  }

  return (
    <>
      <PageHeader
        title={t('budgets.title')}
        subtitle={t('budgets.subtitle')}
        actions={
          <>
            <MonthPicker value={month} onChange={setMonth} />
            <Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('budgets.addNew')}</Button>
          </>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 w-full" />)}
        </div>
      ) : budgets.length === 0 ? (
        <Card><EmptyState icon={PiggyBank} title={t('budgets.empty')} description={t('budgets.emptyHint')}
          action={<Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('budgets.addNew')}</Button>} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {budgets.map((b) => {
            const tone = budgetTone(b.percentage)
            const fmt = (n: number) => formatCurrency(n, b.baseCurrency, i18n.language)
            return (
              <Card key={b.id} className="group">
                <CardContent className="p-5">
                  <div className="mb-4 flex items-center gap-3">
                    <CategoryIcon icon={b.categoryIcon ?? 'wallet'} color={b.categoryColor ?? '#6366f1'} size={22} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{b.categoryName ?? t('budgets.overall')}</p>
                      <Badge variant={tone.badge} className="mt-0.5">{t(tone.labelKey)}</Badge>
                    </div>
                    <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(b)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteId(b.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <Progress value={b.percentage} indicatorClassName={tone.bar} className="h-3" />
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <div>
                      <span className="text-muted-foreground">{t('budgets.spent')}: </span>
                      <span className={cn('font-semibold', tone.text)}>{fmt(b.spentInBase)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground">{t('budgets.limit')}: </span>
                      <span className="font-semibold">{fmt(b.limitInBase)}</span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {b.remainingInBase >= 0
                      ? `${t('budgets.remaining')}: ${fmt(b.remainingInBase)}`
                      : `${t('budgets.overBudget')}: ${fmt(Math.abs(b.remainingInBase))}`} · {b.percentage}%
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <BudgetFormDialog open={formOpen} onOpenChange={setFormOpen} editing={editing} month={month} />
      <ConfirmDialog open={deleteId != null} onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={confirmDelete} loading={del.isPending} />
    </>
  )
}

interface BudgetFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: BudgetStatus | null
  month: string
}

function BudgetFormDialog({ open, onOpenChange, editing, month }: BudgetFormProps) {
  const { t, i18n } = useTranslation()
  const { toast } = useToast()
  const { user } = useAuth()
  const { data: categories = [] } = useCategories()
  const { data: currencies = [] } = useCurrencies()
  const save = useSaveBudget()

  const expenseCats = categories.filter((c) => c.type === 'EXPENSE')

  const [categoryId, setCategoryId] = useState<string>('OVERALL')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState(user?.baseCurrency ?? 'VND')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setCategoryId(editing.categoryId ? String(editing.categoryId) : 'OVERALL')
      setAmount(String(editing.limitInBase))
      setCurrency(editing.baseCurrency)
    } else {
      setCategoryId('OVERALL'); setAmount(''); setCurrency(user?.baseCurrency ?? 'VND')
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
          categoryId: categoryId === 'OVERALL' ? null : Number(categoryId),
          amount: value,
          currency,
          periodMonth: editing?.periodMonth ?? month,
        },
      })
      toast({ title: t('budgets.saved'), variant: 'success' })
      onOpenChange(false)
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t('budgets.editTitle') : t('budgets.newTitle')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>{t('common.category')}</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="OVERALL">{t('budgets.overallOption')}</SelectItem>
                {expenseCats.map((c) => (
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

          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="b-amount">{t('budgets.limit')}</Label>
              <MoneyInput id="b-amount" placeholder="0" value={amount} onValueChange={setAmount}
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
