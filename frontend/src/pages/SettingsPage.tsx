import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2, Moon, Sun, User as UserIcon, SlidersHorizontal, Shield } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { api, apiErrorMessage } from '@/lib/api'
import { setStoredLocale } from '@/i18n'
import { useTheme } from '@/theme/ThemeProvider'
import { useAuth } from '@/auth/AuthContext'
import { useCurrencies, useInvalidateMoney } from '@/lib/hooks'
import type { User } from '@/types'

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const { user, updateUser } = useAuth()
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const { data: currencies = [] } = useCurrencies()
  const invalidateMoney = useInvalidateMoney()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [baseCurrency, setBaseCurrency] = useState(user?.baseCurrency ?? 'VND')
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [savingPw, setSavingPw] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)

  const saveProfile = async () => {
    setSavingProfile(true)
    try {
      const currencyChanged = baseCurrency !== user?.baseCurrency
      const res = await api.put<User>('/users/me/settings', { fullName, baseCurrency })
      updateUser(res.data)
      // Backend re-bases stored amounts; refresh every money view so totals match.
      if (currencyChanged) invalidateMoney()
      toast({ title: t('settings.saved'), variant: 'success' })
    } catch (e) {
      toast({ title: apiErrorMessage(e), variant: 'error' })
    } finally {
      setSavingProfile(false)
    }
  }

  const changeLanguage = async (locale: string) => {
    i18n.changeLanguage(locale)
    setStoredLocale(locale)
    try {
      const res = await api.put<User>('/users/me/settings', { locale })
      updateUser(res.data)
    } catch { /* non-critical */ }
  }

  const changeTheme = async (next: 'light' | 'dark') => {
    setTheme(next)
    try {
      const res = await api.put<User>('/users/me/settings', { theme: next })
      updateUser(res.data)
    } catch { /* non-critical */ }
  }

  const changePassword = async () => {
    setPwError(null)
    if (newPassword.length < 6) { setPwError(t('validation.minPassword')); return }
    setSavingPw(true)
    try {
      await api.put('/users/me/password', { currentPassword, newPassword })
      toast({ title: t('settings.passwordChanged'), variant: 'success' })
      setCurrentPassword(''); setNewPassword('')
    } catch (e) {
      setPwError(apiErrorMessage(e))
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile" className="gap-1.5"><UserIcon className="h-4 w-4" />{t('settings.profile')}</TabsTrigger>
          <TabsTrigger value="preferences" className="gap-1.5"><SlidersHorizontal className="h-4 w-4" />{t('settings.preferences')}</TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5"><Shield className="h-4 w-4" />{t('settings.security')}</TabsTrigger>
        </TabsList>

        {/* Profile */}
        <TabsContent value="profile">
          <Card className="max-w-xl">
            <CardHeader><CardTitle>{t('settings.profile')}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="s-name">{t('settings.fullName')}</Label>
                <Input id="s-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('auth.email')}</Label>
                <Input value={user?.email ?? ''} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>{t('settings.baseCurrency')}</Label>
                <Select value={baseCurrency} onValueChange={setBaseCurrency}>
                  <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {currencies.map((c) => <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={saveProfile} disabled={savingProfile}>
                {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences */}
        <TabsContent value="preferences">
          <Card className="max-w-xl">
            <CardHeader><CardTitle>{t('settings.preferences')}</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>{t('settings.language')}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {[{ v: 'vi', label: t('settings.vietnamese') }, { v: 'en', label: t('settings.english') }].map((o) => (
                    <button key={o.v} onClick={() => changeLanguage(o.v)}
                      className={cn('rounded-lg border p-3 text-sm font-medium transition-colors',
                        i18n.language === o.v ? 'border-primary bg-accent text-accent-foreground' : 'border-border hover:bg-secondary')}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('settings.theme')}</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => changeTheme('light')}
                    className={cn('flex items-center justify-center gap-2 rounded-lg border p-3 text-sm font-medium transition-colors',
                      theme === 'light' ? 'border-primary bg-accent text-accent-foreground' : 'border-border hover:bg-secondary')}>
                    <Sun className="h-4 w-4" /> {t('settings.light')}
                  </button>
                  <button onClick={() => changeTheme('dark')}
                    className={cn('flex items-center justify-center gap-2 rounded-lg border p-3 text-sm font-medium transition-colors',
                      theme === 'dark' ? 'border-primary bg-accent text-accent-foreground' : 'border-border hover:bg-secondary')}>
                    <Moon className="h-4 w-4" /> {t('settings.dark')}
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security */}
        <TabsContent value="security">
          <Card className="max-w-xl">
            <CardHeader><CardTitle>{t('settings.changePassword')}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cur-pw">{t('settings.currentPassword')}</Label>
                <Input id="cur-pw" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">{t('settings.newPassword')}</Label>
                <Input id="new-pw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
              {pwError && <p className="text-sm text-destructive">{pwError}</p>}
              <Button onClick={changePassword} disabled={savingPw}>
                {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('settings.changePassword')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
