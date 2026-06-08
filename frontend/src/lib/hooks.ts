import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type {
  BudgetStatus, ByCategoryReport, Category, CurrencyOption, Page, Recurring,
  Summary, Transaction, TransactionType, TrendReport,
} from '@/types'

// ---- Categories ----
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get<Category[]>('/categories')).data,
  })
}

export function useSaveCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { id?: number; data: Partial<Category> }) => {
      if (payload.id) return (await api.put(`/categories/${payload.id}`, payload.data)).data
      return (await api.post('/categories', payload.data)).data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] })
      qc.invalidateQueries({ queryKey: ['transactions'] })
    },
  })
}

// ---- Transactions ----
export interface TxFilters {
  type?: TransactionType
  categoryId?: number
  from?: string
  to?: string
  search?: string
  page?: number
  size?: number
}

export function useTransactions(filters: TxFilters) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: async () => {
      const params: Record<string, unknown> = { page: filters.page ?? 0, size: filters.size ?? 20 }
      if (filters.type) params.type = filters.type
      if (filters.categoryId) params.categoryId = filters.categoryId
      if (filters.from) params.from = filters.from
      if (filters.to) params.to = filters.to
      if (filters.search) params.search = filters.search
      return (await api.get<Page<Transaction>>('/transactions', { params })).data
    },
  })
}

export function useRecentTransactions() {
  return useQuery({
    queryKey: ['transactions', 'recent'],
    queryFn: async () => (await api.get<Transaction[]>('/transactions/recent')).data,
  })
}

export function useSaveTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { id?: number; data: Record<string, unknown> }) => {
      if (payload.id) return (await api.put(`/transactions/${payload.id}`, payload.data)).data
      return (await api.post('/transactions', payload.data)).data
    },
    onSuccess: () => invalidateMoney(qc),
  })
}

export function useDeleteTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/transactions/${id}`),
    onSuccess: () => invalidateMoney(qc),
  })
}

export function useSummary(month: string) {
  return useQuery({
    queryKey: ['summary', month],
    queryFn: async () => (await api.get<Summary>('/transactions/summary', { params: { month } })).data,
  })
}

// ---- Budgets ----
export function useBudgets(month: string) {
  return useQuery({
    queryKey: ['budgets', month],
    queryFn: async () => (await api.get<BudgetStatus[]>('/budgets', { params: { month } })).data,
  })
}

export function useSaveBudget() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { id?: number; data: Record<string, unknown> }) => {
      if (payload.id) return (await api.put(`/budgets/${payload.id}`, payload.data)).data
      return (await api.post('/budgets', payload.data)).data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  })
}

export function useDeleteBudget() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/budgets/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  })
}

// ---- Recurring ----
export function useRecurring() {
  return useQuery({
    queryKey: ['recurring'],
    queryFn: async () => (await api.get<Recurring[]>('/recurring')).data,
  })
}

export function useSaveRecurring() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { id?: number; data: Record<string, unknown> }) => {
      if (payload.id) return (await api.put(`/recurring/${payload.id}`, payload.data)).data
      return (await api.post('/recurring', payload.data)).data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recurring'] }),
  })
}

export function useDeleteRecurring() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/recurring/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recurring'] }),
  })
}

export function useRunRecurring() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => (await api.post<{ created: number }>('/recurring/run')).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['recurring'] })
      invalidateMoney(qc)
    },
  })
}

// ---- Reports ----
export function useByCategory(month: string, type: TransactionType) {
  return useQuery({
    queryKey: ['report', 'by-category', month, type],
    queryFn: async () =>
      (await api.get<ByCategoryReport>('/reports/by-category', { params: { month, type } })).data,
  })
}

export function useTrend(months = 6) {
  return useQuery({
    queryKey: ['report', 'trend', months],
    queryFn: async () => (await api.get<TrendReport>('/reports/trend', { params: { months } })).data,
  })
}

// ---- Currencies ----
export function useCurrencies() {
  return useQuery({
    queryKey: ['currencies'],
    queryFn: async () => (await api.get<CurrencyOption[]>('/currencies')).data,
    staleTime: 1000 * 60 * 60,
  })
}

function invalidateMoney(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['transactions'] })
  qc.invalidateQueries({ queryKey: ['summary'] })
  qc.invalidateQueries({ queryKey: ['budgets'] })
  qc.invalidateQueries({ queryKey: ['report'] })
}

/** Returns a callback that refreshes every money-related query (e.g. after a base-currency change). */
export function useInvalidateMoney() {
  const qc = useQueryClient()
  return () => invalidateMoney(qc)
}
