import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Wallet, TrendingUp, PiggyBank, BarChart3 } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LanguageToggle } from '@/components/LanguageToggle'

export function AuthShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen">
      {/* Hero panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-24 -left-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Wallet className="h-6 w-6" />
          </div>
          <span className="text-xl font-extrabold">{t('app.name')}</span>
        </div>
        <div className="relative space-y-6">
          <h2 className="max-w-md text-3xl font-bold leading-tight">{t('app.tagline')}</h2>
          <ul className="space-y-3 text-sm text-primary-foreground/90">
            <li className="flex items-center gap-3"><TrendingUp className="h-5 w-5" /> {t('dashboard.trend')}</li>
            <li className="flex items-center gap-3"><PiggyBank className="h-5 w-5" /> {t('budgets.title')}</li>
            <li className="flex items-center gap-3"><BarChart3 className="h-5 w-5" /> {t('dashboard.spendingByCategory')}</li>
          </ul>
        </div>
        <div className="relative text-xs text-primary-foreground/70">© {new Date().getFullYear()} Spendly</div>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-col lg:w-1/2">
        <div className="flex justify-end gap-1 p-4">
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-12">
          <div className="w-full max-w-sm animate-fade-in">{children}</div>
        </div>
      </div>
    </div>
  )
}
