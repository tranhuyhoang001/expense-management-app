import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts'
import { ArrowDownRight, ArrowUpRight, Plus, Wallet, TrendingUp, TrendingDown, Inbox } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { MonthPicker } from '@/components/MonthPicker'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { Progress } from '@/components/ui/progress'
import { CategoryIcon } from '@/components/CategoryIcon'
import { TransactionForm } from '@/components/TransactionForm'
import { cn } from '@/lib/utils'
import { currentMonth, formatCurrency, formatDate, formatMonthLabel } from '@/lib/format'
import { useByCategory, useBudgets, useRecentTransactions, useSummary, useTrend } from '@/lib/hooks'
import { budgetTone } from '@/lib/budget'

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const [month, setMonth] = useState(currentMonth())
  const [formOpen, setFormOpen] = useState(false)

  const summary = useSummary(month)
  const byCategory = useByCategory(month, 'EXPENSE')
  const trend = useTrend(6)
  const budgets = useBudgets(month)
  const recent = useRecentTransactions()

  const base = summary.data?.baseCurrency ?? 'VND'
  const fmt = (n: number) => formatCurrency(n, base, i18n.language)

  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle', { month: formatMonthLabel(month, i18n.language) })}
        actions={
          <>
            <MonthPicker value={month} onChange={setMonth} />
            <Button onClick={() => setFormOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" /> {t('transactions.addNew')}
            </Button>
          </>
        }
      />

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t('dashboard.income')} loading={summary.isLoading}
          value={summary.data ? fmt(summary.data.income) : ''}
          icon={TrendingUp} tone="success"
        />
        <StatCard
          label={t('dashboard.expense')} loading={summary.isLoading}
          value={summary.data ? fmt(summary.data.expense) : ''}
          icon={TrendingDown} tone="destructive"
        />
        <StatCard
          label={t('dashboard.balance')} loading={summary.isLoading}
          value={summary.data ? fmt(summary.data.balance) : ''}
          icon={Wallet} tone="primary"
          highlight={(summary.data?.balance ?? 0) >= 0 ? 'up' : 'down'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Trend chart */}
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle>{t('dashboard.trend')}</CardTitle></CardHeader>
          <CardContent>
            {trend.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trend.data?.points} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tickFormatter={(v) => formatMonthLabel(v, i18n.language).split(' ')[0]}
                    tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => compact(v, i18n.language)} width={48}
                    tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip fmt={fmt} />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => v === 'income' ? t('dashboard.income') : t('dashboard.expense')} />
                  <Bar dataKey="income" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Pie by category */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{t('dashboard.spendingByCategory')}</CardTitle></CardHeader>
          <CardContent>
            {byCategory.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : !byCategory.data || byCategory.data.slices.length === 0 ? (
              <EmptyState icon={Inbox} title={t('dashboard.noTransactions')} className="py-10" />
            ) : (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={byCategory.data.slices} dataKey="total" nameKey="categoryName"
                      cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={2}>
                      {byCategory.data.slices.map((s, i) => <Cell key={i} fill={s.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip fmt={fmt} single />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 space-y-2">
                  {byCategory.data.slices.slice(0, 5).map((s) => (
                    <div key={s.categoryId ?? 'none'} className="flex items-center gap-2 text-sm">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="flex-1 truncate">{s.categoryName}</span>
                      <span className="text-muted-foreground">{s.percentage}%</span>
                      <span className="font-medium">{fmt(s.total)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Budget status */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>{t('dashboard.budgetStatus')}</CardTitle>
            <Button variant="ghost" size="sm" asChild><Link to="/budgets">{t('dashboard.viewAll')}</Link></Button>
          </CardHeader>
          <CardContent>
            {budgets.isLoading ? (
              <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : !budgets.data || budgets.data.length === 0 ? (
              <EmptyState icon={Wallet} title={t('dashboard.noBudgets')} className="py-8" />
            ) : (
              <div className="space-y-4">
                {budgets.data.slice(0, 4).map((b) => {
                  const tone = budgetTone(b.percentage)
                  return (
                    <div key={b.id}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-medium">
                          <CategoryIcon icon={b.categoryIcon} color={b.categoryColor} size={14} />
                          {b.categoryName ?? t('budgets.overall')}
                        </span>
                        <span className="text-muted-foreground">
                          {fmt(b.spentInBase)} / {fmt(b.limitInBase)}
                        </span>
                      </div>
                      <Progress value={b.percentage} indicatorClassName={tone.bar} />
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent transactions */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>{t('dashboard.recentTransactions')}</CardTitle>
            <Button variant="ghost" size="sm" asChild><Link to="/transactions">{t('dashboard.viewAll')}</Link></Button>
          </CardHeader>
          <CardContent>
            {recent.isLoading ? (
              <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : !recent.data || recent.data.length === 0 ? (
              <EmptyState icon={Inbox} title={t('dashboard.noTransactions')}
                description={t('dashboard.emptyHint')} className="py-8" />
            ) : (
              <div className="divide-y divide-border">
                {recent.data.map((tx) => (
                  <div key={tx.id} className="flex items-center gap-3 py-2.5">
                    <CategoryIcon icon={tx.categoryIcon} color={tx.categoryColor} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{tx.categoryName ?? t('common.uncategorized')}</p>
                      <p className="truncate text-xs text-muted-foreground">{tx.note || formatDate(tx.occurredOn, i18n.language)}</p>
                    </div>
                    <span className={cn('text-sm font-semibold', tx.type === 'INCOME' ? 'text-success' : 'text-foreground')}>
                      {tx.type === 'INCOME' ? '+' : '−'}{formatCurrency(tx.amount, tx.currency, i18n.language)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <TransactionForm open={formOpen} onOpenChange={setFormOpen} />
    </>
  )
}

interface StatCardProps {
  label: string
  value: string
  loading?: boolean
  icon: typeof Wallet
  tone: 'success' | 'destructive' | 'primary'
  highlight?: 'up' | 'down'
}

function StatCard({ label, value, loading, icon: Icon, tone, highlight }: StatCardProps) {
  const toneMap = {
    success: 'bg-success/15 text-success',
    destructive: 'bg-destructive/15 text-destructive',
    primary: 'bg-primary/15 text-primary',
  }
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', toneMap[tone])}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-1 h-7 w-28" />
          ) : (
            <p className="flex items-center gap-1 text-xl font-bold tracking-tight">
              {value}
              {highlight === 'up' && <ArrowUpRight className="h-4 w-4 text-success" />}
              {highlight === 'down' && <ArrowDownRight className="h-4 w-4 text-destructive" />}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function compact(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
    notation: 'compact', maximumFractionDigits: 1,
  }).format(value)
}

interface TooltipProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; payload: { categoryName?: string } }>
  label?: string
  fmt: (n: number) => string
  single?: boolean
}

function ChartTooltip({ active, payload, label, fmt, single }: TooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      {!single && label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">{single ? p.payload.categoryName : p.name}</span>
          <span className="font-semibold">{fmt(p.value)}</span>
        </p>
      ))}
    </div>
  )
}
