import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog'
import { VisuallyHidden } from '../ui/visually-hidden'
import { ImageWithFallback } from '../common/ImageWithFallback'
import { getImageFullUrl } from '@/services/upload'
import type { MediaItem } from '@/types'

interface PostMediaProps {
  media: MediaItem[]
  alt?: string
}

/**
 * Média d'une publication : carrousel (plusieurs images/vidéos) + lightbox.
 * - Navigation : flèches, points, glissement tactile.
 * - Images : clic pour agrandir.
 * - Vidéos : lecture automatique (muette) dans le fil ; 1er clic = agrandir,
 *   puis dans le lightbox un clic bascule lecture/pause (2e clic = stop).
 */
export function PostMedia({ media, alt = '' }: PostMediaProps) {
  const [index, setIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)

  const count = media.length
  const clamp = useCallback((i: number) => (count ? (i + count) % count : 0), [count])

  const goPrev = useCallback(() => setIndex((i) => clamp(i - 1)), [clamp])
  const goNext = useCallback(() => setIndex((i) => clamp(i + 1)), [clamp])

  const openLightbox = (i: number) => {
    setLightboxIndex(i)
    setLightboxOpen(true)
  }

  if (count === 0) return null

  const current = media[Math.min(index, count - 1)]

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || count < 2) return
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current
    if (dx > 40) goPrev()
    else if (dx < -40) goNext()
    touchStartX.current = null
  }

  return (
    <>
      <div
        className="relative w-full max-w-[600px] mx-auto min-w-0 overflow-hidden bg-muted"
        style={{ aspectRatio: '1 / 1' }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {current.type === 'video' ? (
          <video
            key={current.url}
            src={getImageFullUrl(current.url)}
            className="absolute inset-0 w-full h-full object-cover object-center cursor-zoom-in bg-black"
            autoPlay
            muted
            loop
            playsInline
            onClick={() => openLightbox(index)}
          />
        ) : (
          <ImageWithFallback
            src={getImageFullUrl(current.url)}
            alt={alt}
            className="absolute inset-0 w-full h-full object-cover object-center cursor-zoom-in"
            onClick={() => openLightbox(index)}
          />
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Média précédent"
              className="absolute left-2 top-1/2 -translate-y-1/2 grid place-items-center h-8 w-8 rounded-full bg-black/45 text-white hover:bg-black/65 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Média suivant"
              className="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center h-8 w-8 rounded-full bg-black/45 text-white hover:bg-black/65 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white">
              {index + 1}/{count}
            </div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              {media.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Aller au média ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${i === index ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <MediaLightbox
        media={media}
        open={lightboxOpen}
        startIndex={lightboxIndex}
        alt={alt}
        onOpenChange={setLightboxOpen}
      />
    </>
  )
}

interface MediaLightboxProps {
  media: MediaItem[]
  open: boolean
  startIndex: number
  alt: string
  onOpenChange: (open: boolean) => void
}

function MediaLightbox({ media, open, startIndex, alt, onOpenChange }: MediaLightboxProps) {
  const [index, setIndex] = useState(startIndex)
  const [videoPaused, setVideoPaused] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const count = media.length
  const clamp = (i: number) => (count ? (i + count) % count : 0)

  useEffect(() => {
    if (open) setIndex(startIndex)
  }, [open, startIndex])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setIndex((i) => clamp(i - 1))
      else if (e.key === 'ArrowRight') setIndex((i) => clamp(i + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, count])

  if (count === 0) return null
  const current = media[Math.min(index, count - 1)]

  // Clic sur la vidéo agrandie : bascule lecture / pause (2e clic = stop).
  const toggleVideo = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) void v.play().catch(() => {})
    else v.pause()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onClose={() => onOpenChange(false)}
        className="max-w-[95vw] md:max-w-4xl w-auto border-none bg-transparent p-0 shadow-none"
      >
        <VisuallyHidden>
          <DialogTitle>Média de la publication</DialogTitle>
        </VisuallyHidden>
        <div className="relative flex items-center justify-center">
          {current.type === 'video' ? (
            <div className="relative flex items-center justify-center">
              <video
                key={current.url}
                ref={videoRef}
                src={getImageFullUrl(current.url)}
                className="max-h-[85vh] max-w-full rounded-lg bg-black cursor-pointer"
                autoPlay
                loop
                playsInline
                onClick={toggleVideo}
                onPlay={() => setVideoPaused(false)}
                onPause={() => setVideoPaused(true)}
              />
              {videoPaused && (
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  aria-hidden
                >
                  <span className="grid place-items-center h-16 w-16 rounded-full bg-black/55 text-white">
                    <Play className="h-8 w-8 translate-x-0.5" fill="currentColor" />
                  </span>
                </div>
              )}
            </div>
          ) : (
            <img
              src={getImageFullUrl(current.url)}
              alt={alt}
              className="max-h-[85vh] max-w-full rounded-lg object-contain"
            />
          )}

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIndex((i) => clamp(i - 1))}
                aria-label="Média précédent"
                className="absolute left-2 top-1/2 -translate-y-1/2 grid place-items-center h-10 w-10 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((i) => clamp(i + 1))}
                aria-label="Média suivant"
                className="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center h-10 w-10 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                {media.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Aller au média ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${i === index ? 'w-5 bg-white' : 'w-2 bg-white/60'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
