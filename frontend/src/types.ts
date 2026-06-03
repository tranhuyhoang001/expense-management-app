export type TransactionType = 'INCOME' | 'EXPENSE'
export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

export interface User {
  id: number
  email: string
  fullName: string
  baseCurrency: string
  locale: string
  theme: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface Category {
  id: number
  name: string
  type: TransactionType
  color: string
  icon: string
  isDefault: boolean
}

export interface Transaction {
  id: number
  categoryId: number | null
  categoryName: string | null
  categoryColor: string | null
  categoryIcon: string | null
  type: TransactionType
  amount: number
  currency: string
  amountInBase: number
  occurredOn: string
  note: string | null
}

export interface Summary {
  periodMonth: string
  baseCurrency: string
  income: number
  expense: number
  balance: number
}

export interface BudgetStatus {
  id: number
  categoryId: number | null
  categoryName: string | null
  categoryColor: string | null
  categoryIcon: string | null
  periodMonth: string
  baseCurrency: string
  limitInBase: number
  spentInBase: number
  remainingInBase: number
  percentage: number
}

export interface Recurring {
  id: number
  categoryId: number | null
  categoryName: string | null
  categoryColor: string | null
  categoryIcon: string | null
  type: TransactionType
  amount: number
  currency: string
  frequency: Frequency
  nextRunOn: string
  note: string | null
  active: boolean
}

export interface CategorySlice {
  categoryId: number | null
  categoryName: string
  color: string
  icon: string
  total: number
  percentage: number
}

export interface ByCategoryReport {
  baseCurrency: string
  type: TransactionType
  total: number
  slices: CategorySlice[]
}

export interface TrendPoint {
  label: string
  income: number
  expense: number
}

export interface TrendReport {
  baseCurrency: string
  points: TrendPoint[]
}

export interface CurrencyOption {
  code: string
  usdRate: number
}

export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}
