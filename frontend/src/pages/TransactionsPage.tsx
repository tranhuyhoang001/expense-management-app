import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { CategoryIcon } from '@/components/CategoryIcon'
import { TransactionForm } from '@/components/TransactionForm'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { formatCurrency, formatDate } from '@/lib/format'
import { useCategories, useDeleteTransaction, useTransactions, type TxFilters } from '@/lib/hooks'
import { useAuth } from '@/auth/AuthContext'
import type { Transaction, TransactionType } from '@/types'

const PAGE_SIZE = 15

export function TransactionsPage() {
  const { t, i18n } = useTranslation()
  const { toast } = useToast()
  const { user } = useAuth()
  const { data: categories = [] } = useCategories()
  const del = useDeleteTransaction()
  const base = user?.baseCurrency ?? 'VND'

  const [search, setSearch] = useState('')
  const [type, setType] = useState<string>('ALL')
  const [categoryId, setCategoryId] = useState<string>('ALL')
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const filters: TxFilters = {
    page,
    size: PAGE_SIZE,
    search: search || undefined,
    type: type === 'ALL' ? undefined : (type as TransactionType),
    categoryId: categoryId === 'ALL' ? undefined : Number(categoryId),
  }
  const { data, isLoading } = useTransactions(filters)

  const openNew = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (tx: Transaction) => { setEditing(tx); setFormOpen(true) }

  const confirmDelete = async () => {
    if (deleteId == null) return
    await del.mutateAsync(deleteId)
    toast({ title: t('transactions.deleted'), variant: 'success' })
    setDeleteId(null)
  }

  const resetPage = () => setPage(0)

  return (
    <>
      <PageHeader
        title={t('transactions.title')}
        subtitle={t('transactions.subtitle')}
        actions={<Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('transactions.addNew')}</Button>}
      />

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder={t('transactions.searchPlaceholder')}
              value={search} onChange={(e) => { setSearch(e.target.value); resetPage() }} />
          </div>
          <Select value={type} onValueChange={(v) => { setType(v); resetPage() }}>
            <SelectTrigger className="sm:w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('transactions.allTypes')}</SelectItem>
              <SelectItem value="INCOME">{t('common.income')}</SelectItem>
              <SelectItem value="EXPENSE">{t('common.expense')}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); resetPage() }}>
            <SelectTrigger className="sm:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('transactions.allCategories')}</SelectItem>
              {categories.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* List */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-1 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : !data || data.content.length === 0 ? (
            <EmptyState icon={Inbox} title={t('transactions.empty')} description={t('transactions.emptyHint')}
              action={<Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('transactions.addNew')}</Button>} />
          ) : (
            <div className="divide-y divide-border">
              {data.content.map((tx) => (
                <div key={tx.id} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary/50">
                  <CategoryIcon icon={tx.categoryIcon} color={tx.categoryColor} size={20} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{tx.categoryName ?? t('common.uncategorized')}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDate(tx.occurredOn, i18n.language)}{tx.note ? ` · ${tx.note}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={cn('text-sm font-semibold', tx.type === 'INCOME' ? 'text-success' : 'text-foreground')}>
                      {tx.type === 'INCOME' ? '+' : '−'}{formatCurrency(tx.amount, tx.currency, i18n.language)}
                    </p>
                    {tx.currency !== base && (
                      <p className="text-xs text-muted-foreground">≈ {formatCurrency(tx.amountInBase, base, i18n.language)}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(tx)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteId(tx.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{data.number * PAGE_SIZE + 1}–{Math.min((data.number + 1) * PAGE_SIZE, data.totalElements)} {t('transactions.of')} {data.totalElements}</span>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= data.totalPages - 1} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <TransactionForm open={formOpen} onOpenChange={setFormOpen} editing={editing} />
      <ConfirmDialog open={deleteId != null} onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={confirmDelete} loading={del.isPending} />
    </>
  )
}
