import * as React from 'react'
import { cn } from '@/lib/utils'

/** Masque visuellement le contenu tout en le gardant accessible (screen readers). */
export function VisuallyHidden({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'sr-only absolute size-px overflow-hidden whitespace-nowrap border-0 p-0 [-webkit-clip-path:inset(50%)] [clip-path:inset(50%)]',
        className,
      )}
      {...props}
    />
  )
}
