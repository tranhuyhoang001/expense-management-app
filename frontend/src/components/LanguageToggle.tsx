import { useTranslation } from 'react-i18next'
import { Languages } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { setStoredLocale } from '@/i18n'
import { api } from '@/lib/api'

export function LanguageToggle() {
  const { i18n } = useTranslation()
  const current = i18n.language

  const handle = () => {
    const next = current === 'vi' ? 'en' : 'vi'
    i18n.changeLanguage(next)
    setStoredLocale(next)
    api.put('/users/me/settings', { locale: next }).catch(() => {})
  }

  return (
    <Button variant="ghost" size="sm" onClick={handle} className="gap-1.5 font-semibold">
      <Languages className="h-4 w-4" />
      {current === 'vi' ? 'VI' : 'EN'}
    </Button>
  )
}
