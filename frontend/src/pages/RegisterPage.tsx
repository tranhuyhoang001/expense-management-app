import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/auth/AuthContext'
import { apiErrorMessage } from '@/lib/api'

interface FormValues {
  fullName: string
  email: string
  password: string
}

const CURRENCIES = ['VND', 'USD', 'EUR', 'JPY', 'GBP', 'SGD']

export function RegisterPage() {
  const { t, i18n } = useTranslation()
  const { register: signup } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [currency, setCurrency] = useState('VND')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>()

  const onSubmit = async (values: FormValues) => {
    setError(null)
    try {
      await signup({ ...values, baseCurrency: currency, locale: i18n.language })
      navigate('/')
    } catch (e) {
      setError(apiErrorMessage(e, 'Registration failed'))
    }
  }

  return (
    <AuthShell>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">{t('auth.registerTitle')}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{t('auth.registerSubtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="fullName">{t('auth.fullName')}</Label>
          <Input id="fullName" placeholder="Nguyễn Văn A" {...register('fullName', { required: true })} />
          {errors.fullName && <p className="text-xs text-destructive">{t('validation.required')}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">{t('auth.email')}</Label>
          <Input id="email" type="email" placeholder="you@example.com"
            {...register('email', { required: true, pattern: /^\S+@\S+$/ })} />
          {errors.email && <p className="text-xs text-destructive">{t('validation.email')}</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="password">{t('auth.password')}</Label>
            <Input id="password" type="password" placeholder="••••••••"
              {...register('password', { required: true, minLength: 6 })} />
            {errors.password && <p className="text-xs text-destructive">{t('validation.minPassword')}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>{t('auth.baseCurrency')}</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {t('auth.register')}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t('auth.hasAccount')}{' '}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          {t('auth.signIn')}
        </Link>
      </p>
    </AuthShell>
  )
}
