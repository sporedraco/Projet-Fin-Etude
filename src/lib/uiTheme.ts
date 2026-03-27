/** Préférence d’interface clair / sombre (indépendante du fond image/couleur). */

export const UI_THEME_KEY = 'socialapp-ui-theme'

export type UiTheme = 'light' | 'dark'

export function getStoredUiTheme(): UiTheme {
  try {
    const v = localStorage.getItem(UI_THEME_KEY)
    if (v === 'light' || v === 'dark') return v
  } catch {
    /* ignore */
  }
  return 'dark'
}

export function setStoredUiTheme(theme: UiTheme): void {
  try {
    localStorage.setItem(UI_THEME_KEY, theme)
  } catch {
    /* ignore */
  }
}

/** Applique la classe `dark` sur `<html>` pour Tailwind + variables `.dark`. */
export function applyUiThemeClass(theme: UiTheme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function initUiThemeFromStorage(): void {
  applyUiThemeClass(getStoredUiTheme())
}
