/**
 * Règles : au moins 7 caractères/chiffres, 1 majuscule, 1 minuscule, 1 chiffre, 1 caractère spécial.
 */
export function validatePassword(password: string): { ok: true } | { ok: false; error: string } {
  const passwordValue = String(password ?? '')
  if (passwordValue.length < 7) return { ok: false, error: 'Le mot de passe doit contenir au moins 7 caractères ou chiffres' }
  if (!/[A-Z]/.test(passwordValue)) return { ok: false, error: 'Le mot de passe doit contenir au moins une majuscule' }
  if (!/[a-z]/.test(passwordValue)) return { ok: false, error: 'Le mot de passe doit contenir au moins une minuscule' }
  if (!/\d/.test(passwordValue)) return { ok: false, error: 'Le mot de passe doit contenir au moins un chiffre' }
  if (!/[^A-Za-z0-9]/.test(passwordValue)) return { ok: false, error: 'Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&*...)' }
  return { ok: true }
}

export const PASSWORD_HINT = 'Min. 7 caractères/chiffres, 1 majuscule, 1 minuscule, 1 chiffre, 1 caractère spécial'
