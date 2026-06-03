import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Pencil, Trash2, Tags, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { CategoryIcon, ICON_OPTIONS } from '@/components/CategoryIcon'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { apiErrorMessage } from '@/lib/api'
import { useCategories, useDeleteCategory, useSaveCategory } from '@/lib/hooks'
import type { Category, TransactionType } from '@/types'

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#3b82f6', '#64748b']

export function CategoriesPage() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const { data: categories = [], isLoading } = useCategories()
  const del = useDeleteCategory()

  const [tab, setTab] = useState<TransactionType>('EXPENSE')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const list = categories.filter((c) => c.type === tab)

  const openNew = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (c: Category) => { setEditing(c); setFormOpen(true) }

  const confirmDelete = async () => {
    if (deleteId == null) return
    try {
      await del.mutateAsync(deleteId)
      toast({ title: t('categories.deleted'), variant: 'success' })
    } catch (e) {
      toast({ title: apiErrorMessage(e), variant: 'error' })
    }
    setDeleteId(null)
  }

  return (
    <>
      <PageHeader
        title={t('categories.title')}
        subtitle={t('categories.subtitle')}
        actions={<Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('categories.addNew')}</Button>}
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as TransactionType)}>
        <TabsList>
          <TabsTrigger value="EXPENSE">{t('categories.expenseCategories')}</TabsTrigger>
          <TabsTrigger value="INCOME">{t('categories.incomeCategories')}</TabsTrigger>
        </TabsList>

        <TabsContent value={tab}>
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
            </div>
          ) : list.length === 0 ? (
            <Card><EmptyState icon={Tags} title={t('categories.empty')}
              action={<Button onClick={openNew} className="gap-1.5"><Plus className="h-4 w-4" /> {t('categories.addNew')}</Button>} /></Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((c) => (
                <Card key={c.id} className="group transition-shadow hover:shadow-md">
                  <CardContent className="flex items-center gap-3 p-4">
                    <CategoryIcon icon={c.icon} color={c.color} size={22} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{c.name}</p>
                      {c.isDefault && <Badge variant="muted" className="mt-1">{t('categories.default')}</Badge>}
                    </div>
                    <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteId(c.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <CategoryFormDialog open={formOpen} onOpenChange={setFormOpen} editing={editing} defaultType={tab} />
      <ConfirmDialog open={deleteId != null} onOpenChange={(o) => !o && setDeleteId(null)}
        onConfirm={confirmDelete} loading={del.isPending} />
    </>
  )
}

interface CategoryFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: Category | null
  defaultType: TransactionType
}

function CategoryFormDialog({ open, onOpenChange, editing, defaultType }: CategoryFormProps) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const save = useSaveCategory()

  const [name, setName] = useState('')
  const [type, setType] = useState<TransactionType>(defaultType)
  const [color, setColor] = useState(COLORS[0])
  const [icon, setIcon] = useState('tag')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setName(editing.name); setType(editing.type); setColor(editing.color); setIcon(editing.icon)
    } else {
      setName(''); setType(defaultType); setColor(COLORS[0]); setIcon('tag')
    }
    setError(null)
  }, [open, editing, defaultType])

  const submit = async () => {
    if (!name.trim()) { setError(t('validation.required')); return }
    try {
      await save.mutateAsync({ id: editing?.id, data: { name, type, color, icon } })
      toast({ title: t('categories.saved'), variant: 'success' })
      onOpenChange(false)
    } catch (e) {
      setError(apiErrorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t('categories.editTitle') : t('categories.newTitle')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <CategoryIcon icon={icon} color={color} size={26} />
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="cat-name">{t('categories.name')}</Label>
              <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </div>
          </div>

          {!editing && (
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
              {(['EXPENSE', 'INCOME'] as TransactionType[]).map((tp) => (
                <button key={tp} type="button" onClick={() => setType(tp)}
                  className={cn('rounded-md py-2 text-sm font-medium transition-all',
                    type === tp ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground')}>
                  {tp === 'EXPENSE' ? t('common.expense') : t('common.income')}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <Label>{t('categories.color')}</Label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)}
                  className={cn('h-8 w-8 rounded-full transition-transform', color === c && 'ring-2 ring-offset-2 ring-offset-background scale-110')}
                  style={{ backgroundColor: c, '--tw-ring-color': c } as React.CSSProperties} />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t('categories.icon')}</Label>
            <div className="grid grid-cols-7 gap-2">
              {ICON_OPTIONS.map((ic) => (
                <button key={ic} type="button" onClick={() => setIcon(ic)}
                  className={cn('flex items-center justify-center rounded-lg border p-2 transition-colors',
                    icon === ic ? 'border-primary bg-accent' : 'border-border hover:bg-secondary')}>
                  <CategoryIcon icon={ic} color={color} size={16} className="!bg-transparent" />
                </button>
              ))}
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
