/**
 * Calcule la luminosité d'un fond (couleur ou image) pour proposer
 * automatiquement un thème texte/boutons lisible (clair sur fond sombre ou sombre sur fond clair).
 */

/** Luminance relative sRGB (0 = noir, 1 = blanc) à partir de composantes 0-255. */
function linearize(c: number): number {
  const x = c / 255
  return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)
}

function luminanceFromRgb(r: number, g: number, b: number): number {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

/**
 * Luminosité d'une couleur hex (#rgb ou #rrggbb). Retourne 0–1.
 */
export function getLuminanceFromColor(hex: string): number {
  const s = hex.replace(/^#/, '').trim()
  let r: number, g: number, b: number
  if (s.length === 3) {
    r = parseInt(s[0] + s[0], 16)
    g = parseInt(s[1] + s[1], 16)
    b = parseInt(s[2] + s[2], 16)
  } else if (s.length >= 6) {
    r = parseInt(s.slice(0, 2), 16)
    g = parseInt(s.slice(2, 4), 16)
    b = parseInt(s.slice(4, 6), 16)
  } else {
    return 0.5
  }
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return 0.5
  return luminanceFromRgb(r, g, b)
}

/**
 * Luminosité moyenne d'une image (URL). Échantillonne l'image en petit pour performance.
 * Retourne 0–1. En cas d'erreur (CORS, chargement), retourne 0.5 (neutre).
 */
export function getLuminanceFromImage(url: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'

    const cleanup = () => {
      img.onload = null
      img.onerror = null
      img.src = ''
    }

    img.onerror = () => {
      cleanup()
      resolve(0.5)
    }

    img.onload = () => {
      try {
        const w = img.naturalWidth
        const h = img.naturalHeight
        if (!w || !h) {
          cleanup()
          resolve(0.5)
          return
        }
        const size = 32
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          cleanup()
          resolve(0.5)
          return
        }
        ctx.drawImage(img, 0, 0, w, h, 0, 0, size, size)
        const data = ctx.getImageData(0, 0, size, size).data
        const luminances: number[] = []
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3]
          if (a < 10) continue
          luminances.push(luminanceFromRgb(data[i], data[i + 1], data[i + 2]))
        }
        if (luminances.length === 0) {
          cleanup()
          resolve(0.5)
          return
        }
        luminances.sort((a, b) => a - b)
        const p70 = Math.floor(luminances.length * 0.7)
        const L = luminances[Math.min(p70, luminances.length - 1)]
        cleanup()
        resolve(L)
      } catch {
        cleanup()
        resolve(0.5)
      }
    }

    img.src = url
  })
}

/**
 * Luminosité du fond (couleur hex ou URL d'image).
 * - Si fond sombre (luminance < 0.5) → on utilisera texte clair / panneaux clairs (comme actuellement).
 * - Si fond clair (luminance >= 0.5) → on utilisera texte sombre / panneaux sombres.
 * Retourne 'dark' | 'light' pour l’attribut data-luminance.
 */
export async function getBackgroundLuminance(
  bg: string,
  resolveImageUrl?: (path: string) => string
): Promise<'dark' | 'light'> {
  const v = String(bg).trim()
  if (!v) return 'dark'

  let L: number
  if (v.startsWith('#')) {
    L = getLuminanceFromColor(v)
  } else {
    const url = v.startsWith('http') || v.startsWith('data:') ? v : (resolveImageUrl?.(v) ?? v)
    L = await getLuminanceFromImage(url)
  }

  return L < 0.42 ? 'dark' : 'light'
}
