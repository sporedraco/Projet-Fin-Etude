/**
 * Calcule la luminosité d'un fond (couleur ou image) pour proposer
 * automatiquement un thème texte/boutons lisible (clair sur fond sombre ou sombre sur fond clair).
 */

/** Luminance relative sRGB (0 = noir, 1 = blanc) à partir d'une composante 0-255. */
function linearize(channel: number): number {
  const normalized = channel / 255
  return normalized <= 0.03928
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4)
}

function luminanceFromRgb(red: number, green: number, blue: number): number {
  return 0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue)
}

/**
 * Luminosité d'une couleur hex (#rgb ou #rrggbb). Retourne 0–1.
 */
export function getLuminanceFromColor(hex: string): number {
  const cleanedHex = hex.replace(/^#/, '').trim()
  let red: number, green: number, blue: number
  if (cleanedHex.length === 3) {
    red = parseInt(cleanedHex[0] + cleanedHex[0], 16)
    green = parseInt(cleanedHex[1] + cleanedHex[1], 16)
    blue = parseInt(cleanedHex[2] + cleanedHex[2], 16)
  } else if (cleanedHex.length >= 6) {
    red = parseInt(cleanedHex.slice(0, 2), 16)
    green = parseInt(cleanedHex.slice(2, 4), 16)
    blue = parseInt(cleanedHex.slice(4, 6), 16)
  } else {
    return 0.5
  }
  if (Number.isNaN(red) || Number.isNaN(green) || Number.isNaN(blue)) return 0.5
  return luminanceFromRgb(red, green, blue)
}

/**
 * Luminosité moyenne d'une image (URL). Échantillonne l'image en petit pour performance.
 * Retourne 0–1. En cas d'erreur (CORS, chargement), retourne 0.5 (neutre).
 */
export function getLuminanceFromImage(url: string): Promise<number> {
  return new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'

    const cleanup = () => {
      image.onload = null
      image.onerror = null
      image.src = ''
    }

    image.onerror = () => {
      cleanup()
      resolve(0.5)
    }

    image.onload = () => {
      try {
        const naturalWidth = image.naturalWidth
        const naturalHeight = image.naturalHeight
        if (!naturalWidth || !naturalHeight) {
          cleanup()
          resolve(0.5)
          return
        }
        const sampleSize = 32
        const canvas = document.createElement('canvas')
        canvas.width = sampleSize
        canvas.height = sampleSize
        const context = canvas.getContext('2d')
        if (!context) {
          cleanup()
          resolve(0.5)
          return
        }
        context.drawImage(image, 0, 0, naturalWidth, naturalHeight, 0, 0, sampleSize, sampleSize)
        const pixels = context.getImageData(0, 0, sampleSize, sampleSize).data
        const luminances: number[] = []
        for (let pixelIndex = 0; pixelIndex < pixels.length; pixelIndex += 4) {
          const alpha = pixels[pixelIndex + 3]
          if (alpha < 10) continue
          luminances.push(luminanceFromRgb(pixels[pixelIndex], pixels[pixelIndex + 1], pixels[pixelIndex + 2]))
        }
        if (luminances.length === 0) {
          cleanup()
          resolve(0.5)
          return
        }
        luminances.sort((first, second) => first - second)
        const percentile70Index = Math.floor(luminances.length * 0.7)
        const luminance = luminances[Math.min(percentile70Index, luminances.length - 1)]
        cleanup()
        resolve(luminance)
      } catch {
        cleanup()
        resolve(0.5)
      }
    }

    image.src = url
  })
}

/**
 * Luminosité du fond (couleur hex ou URL d'image).
 * - Si fond sombre (luminance < 0.5) → on utilisera texte clair / panneaux clairs (comme actuellement).
 * - Si fond clair (luminance >= 0.5) → on utilisera texte sombre / panneaux sombres.
 * Retourne 'dark' | 'light' pour l’attribut data-luminance.
 */
export async function getBackgroundLuminance(
  background: string,
  resolveImageUrl?: (path: string) => string
): Promise<'dark' | 'light'> {
  const normalizedBackground = String(background).trim()
  if (!normalizedBackground) return 'dark'

  let luminance: number
  if (normalizedBackground.startsWith('#')) {
    luminance = getLuminanceFromColor(normalizedBackground)
  } else {
    const imageUrl =
      normalizedBackground.startsWith('http') || normalizedBackground.startsWith('data:')
        ? normalizedBackground
        : (resolveImageUrl?.(normalizedBackground) ?? normalizedBackground)
    luminance = await getLuminanceFromImage(imageUrl)
  }

  return luminance < 0.42 ? 'dark' : 'light'
}
