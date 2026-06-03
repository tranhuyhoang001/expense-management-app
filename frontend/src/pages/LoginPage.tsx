import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/auth/AuthContext'
import { apiErrorMessage } from '@/lib/api'

interface FormValues {
  email: string
  password: string
}

export function LoginPage() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>()

  const onSubmit = async (values: FormValues) => {
    setError(null)
    try {
      await login(values.email, values.password)
      navigate('/')
    } catch (e) {
      setError(apiErrorMessage(e, 'Login failed'))
    }
  }

  const fillDemo = () => {
    setValue('email', 'demo@expense.app')
    setValue('password', 'demo1234')
  }

  return (
    <AuthShell>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">{t('auth.loginTitle')}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{t('auth.loginSubtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">{t('auth.email')}</Label>
          <Input id="email" type="email" placeholder="you@example.com"
            {...register('email', { required: true })} />
          {errors.email && <p className="text-xs text-destructive">{t('validation.required')}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">{t('auth.password')}</Label>
          <Input id="password" type="password" placeholder="••••••••"
            {...register('password', { required: true })} />
          {errors.password && <p className="text-xs text-destructive">{t('validation.required')}</p>}
        </div>

        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {t('auth.login')}
        </Button>
      </form>

      <button onClick={fillDemo} className="mt-4 w-full rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted-foreground transition hover:border-primary hover:text-primary">
        {t('auth.demoHint')}
      </button>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="font-semibold text-primary hover:underline">
          {t('auth.signUp')}
        </Link>
      </p>
    </AuthShell>
  )
}
