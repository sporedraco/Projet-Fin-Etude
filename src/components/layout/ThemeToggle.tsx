import { useCallback, useState, useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  applyUiThemeClass,
  getStoredUiTheme,
  setStoredUiTheme,
  type UiTheme,
} from '@/lib/uiTheme'

/**
 * Bascule mode clair / sombre (persisté). Les règles `html.theme-on-image[data-luminance]`
 * restent prioritaires sur le fond personnalisé.
 */
export function ThemeToggle() {
  const [mode, setMode] = useState<UiTheme>(() =>
    typeof window !== 'undefined' ? getStoredUiTheme() : 'dark',
  )

  useEffect(() => {
    setMode(getStoredUiTheme())
  }, [])

  const toggle = useCallback(() => {
    const next: UiTheme = mode === 'dark' ? 'light' : 'dark'
    setMode(next)
    setStoredUiTheme(next)
    applyUiThemeClass(next)
  }, [mode])

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="shrink-0"
      onClick={toggle}
      aria-label={mode === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={mode === 'dark' ? 'Mode clair' : 'Mode sombre'}
    >
      {mode === 'dark' ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
    </Button>
  )
}
