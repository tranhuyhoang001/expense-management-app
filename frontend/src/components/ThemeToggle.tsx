import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/theme/ThemeProvider'
import { api } from '@/lib/api'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  const handle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    toggleTheme()
    // Persist silently; ignore failures (e.g. when not yet authenticated).
    api.put('/users/me/settings', { theme: next }).catch(() => {})
  }

  return (
    <Button variant="ghost" size="icon" onClick={handle} aria-label="Toggle theme">
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  )
}
