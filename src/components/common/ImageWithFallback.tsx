import React, { useState } from 'react'
import { cn } from '@/lib/utils'

const ERROR_IMG_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4='

export function ImageWithFallback(
  props: React.ImgHTMLAttributes<HTMLImageElement> & { fallbackClassName?: string },
) {
  const [didError, setDidError] = useState(false)
  const { src, alt, style, className, fallbackClassName, ...rest } = props

  if (didError) {
    return (
      <div
        className={cn('inline-flex items-center justify-center bg-muted text-muted-foreground', className, fallbackClassName)}
        style={style}
      >
        <img src={ERROR_IMG_SRC} alt={alt ?? 'Erreur chargement'} {...rest} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      onError={() => setDidError(true)}
      {...rest}
    />
  )
}
