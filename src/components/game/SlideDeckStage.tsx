import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { SOFT_EASE, SOFT_EVENTS } from '../../game/softMotion'
import { BiKey } from './BilingualText'

export type DeckSlide = {
  key: string
  lines: readonly string[]
  image?: string
  title?: boolean
}

/**
 * In-app deck. Wide screens keep the 16:9 frame.
 * A phone preview top-aligns the card and scrolls inside it.
 * Previous / next sit in their own bar. Labels stay on the live strings.
 */
export function SlideDeckStage({
  deckId,
  slides,
  index,
  onIndex,
  playSoft,
  theatre,
  onTheatre,
}: {
  deckId: string
  slides: readonly DeckSlide[]
  index: number
  onIndex: (next: number) => void
  playSoft: boolean
  theatre: boolean
  onTheatre: (next: boolean) => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const touchRef = useRef<{ x: number; y: number } | null>(null)
  const count = slides.length
  const at = count ? Math.min(Math.max(index, 0), count - 1) : 0
  const slide = slides[at]

  useEffect(() => {
    if (!theatre) return
    rootRef.current?.focus()
  }, [theatre, deckId])

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTop = 0
  }, [at, deckId, theatre])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Escape') return
      const root = rootRef.current
      if (!root || count === 0) return
      const openTheatre = document.querySelector('[data-slide-theatre="on"]')
      if (openTheatre && openTheatre !== root) return
      const target = event.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return
      }
      const inside = target instanceof Node && root.contains(target)
      const players = document.querySelectorAll('[data-slide-player]')
      if (!theatre && !inside && (players.length !== 1 || players[0] !== root)) return
      if (event.key === 'Escape') {
        if (!theatre) return
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
        event.preventDefault()
        onTheatre(false)
        return
      }
      event.preventDefault()
      const step = event.key === 'ArrowLeft' ? -1 : 1
      onIndex(Math.min(count - 1, Math.max(0, at + step)))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [at, count, onIndex, onTheatre, theatre])

  if (!slide) return null

  const progress = ((at + 1) / Math.max(count, 1)) * 100
  const split = Boolean(slide.image && slide.lines.length > 0)

  function swipe(nextX: number, nextY: number) {
    const start = touchRef.current
    touchRef.current = null
    if (!start) return
    const dx = nextX - start.x
    const dy = nextY - start.y
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return
    onIndex(Math.min(count - 1, Math.max(0, at + (dx < 0 ? 1 : -1))))
  }

  const stage = (
    <div
      ref={rootRef}
      tabIndex={-1}
      data-slide-player={deckId}
      data-slide-index={at + 1}
      data-slide-total={count}
      data-slide-theatre={theatre ? 'on' : 'off'}
      data-soft-motion={playSoft ? 'on' : 'off'}
      className={
        theatre
          ? 'fixed inset-0 z-[80] flex h-[100dvh] max-h-[100dvh] flex-col bg-[#FFF9E9] px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] outline-none md:p-6'
          : 'mt-2 flex w-full min-w-0 max-w-full flex-col overflow-hidden rounded-3xl border-2 border-[#0D9488] bg-[#FFF9E9] p-3 shadow-sm outline-none sm:p-4'
      }
    >
      <div className="grid min-w-0 shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[#E7D3A4] px-3 py-0.5 text-xs font-bold text-[#1E293B]">
          {at + 1} / {count}
        </span>
        <div className="h-1.5 min-w-0 w-full overflow-hidden rounded-full bg-[#E6E8F2]">
          <div
            className="h-full rounded-full bg-[#0D9488]"
            data-pace-motion={playSoft ? 'on' : 'off'}
            style={{
              width: `${progress}%`,
              transition: playSoft ? `width ${SOFT_EVENTS.stepAdvance.ms}ms ${SOFT_EASE}` : 'none',
            }}
          />
        </div>
        <button
          type="button"
          data-slide-fullscreen=""
          onClick={() => onTheatre(!theatre)}
          className="min-h-9 max-w-full shrink-0 rounded-full border border-[#0D9488] bg-white px-3 py-1 text-center text-xs font-semibold leading-tight text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
        >
          <BiKey name={theatre ? 'slides.exitFullscreen' : 'slides.fullscreen'} />
        </button>
      </div>

      <div className={theatre ? 'flex min-h-0 flex-1 flex-col py-2 md:items-center md:justify-center' : 'min-h-0 py-2'}>
        <div
          ref={scrollRef}
          data-slide-canvas=""
          className={
            theatre
              ? 'min-h-0 w-full flex-1 overflow-y-auto overscroll-y-contain rounded-2xl border border-[#0D9488]/25 bg-white md:aspect-video md:h-auto md:max-h-full md:w-full md:max-w-[calc((100dvh-9rem)*16/9)] md:flex-none'
              : 'mx-auto w-full overflow-y-auto overscroll-y-contain rounded-2xl border border-[#0D9488]/25 bg-white max-md:max-h-[min(22rem,62dvh)] max-md:min-h-[8rem] md:aspect-video md:max-w-[calc((100dvh-9rem)*16/9)]'
          }
          onTouchStart={(event) => {
            const touch = event.changedTouches[0]
            touchRef.current = touch ? { x: touch.clientX, y: touch.clientY } : null
          }}
          onTouchEnd={(event) => {
            const touch = event.changedTouches[0]
            if (!touch) return
            swipe(touch.clientX, touch.clientY)
          }}
        >
          <div
            key={playSoft ? `${deckId}-${at}` : deckId}
            className={`grid content-start items-start gap-3 p-3 sm:p-5 md:min-h-full md:content-center md:items-center ${
              split ? 'md:grid-cols-[1.15fr_0.85fr]' : 'grid-cols-1'
            }${playSoft ? ' quest-slide-in' : ''}`}
          >
            {slide.lines.length > 0 ? (
              <div className="space-y-2 text-slate-800">
                {slide.title ? <div className="h-1.5 w-14 rounded-full bg-[#E7D3A4]" aria-hidden /> : null}
                {slide.lines.map((line, lineIndex) => (
                  <p
                    key={lineIndex}
                    className={
                      lineIndex === 0
                        ? 'text-base font-bold text-[#1E293B] sm:text-lg'
                        : 'flex gap-2 text-sm leading-relaxed text-slate-700 sm:text-base'
                    }
                  >
                    {lineIndex === 0 ? null : (
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0D9488]" aria-hidden />
                    )}
                    <span>{line}</span>
                  </p>
                ))}
              </div>
            ) : null}
            {slide.image ? (
              <div className={`flex items-center justify-center rounded-xl bg-[#FFF9E9] ${slide.lines.length === 0 ? 'min-h-[10rem] md:h-full' : 'p-2'}`}>
                <img
                  src={slide.image}
                  alt=""
                  className={slide.lines.length === 0 ? 'max-h-[70dvh] w-full object-contain md:h-full md:max-h-full' : 'max-h-56 w-full rounded-lg object-contain'}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div data-slide-controls="" className="mt-1 grid w-full min-w-0 shrink-0 grid-cols-2 gap-2 border-t border-[#0D9488]/20 pt-2 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center">
        <div className="col-span-2 flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain py-1 md:col-span-1 md:col-start-2 md:row-start-1">
          {slides.map((item, itemIndex) => (
            <button
              key={item.key}
              type="button"
              data-slide-dot={itemIndex + 1}
              aria-current={itemIndex === at ? 'true' : undefined}
              onClick={() => onIndex(itemIndex)}
              className={
                itemIndex === at
                  ? 'h-7 min-w-7 shrink-0 rounded-full bg-[#0D9488] px-1.5 text-xs font-bold text-[#FFF9E9]'
                  : 'h-7 min-w-7 shrink-0 rounded-full border border-[#0D9488]/40 bg-white px-1.5 text-xs font-semibold text-[#0D9488]'
              }
            >
              {itemIndex + 1}
            </button>
          ))}
        </div>
        <button
          type="button"
          data-slide-nav="prev"
          disabled={at <= 0}
          onClick={() => onIndex(Math.max(0, at - 1))}
          className="min-h-11 min-w-0 rounded-full border border-[#0D9488] bg-white px-3 py-1 text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:opacity-40 md:col-start-1 md:row-start-1"
        >
          <BiKey name="slides.prev" />
        </button>
        <button
          type="button"
          data-slide-nav="next"
          disabled={at >= count - 1}
          onClick={() => onIndex(Math.min(count - 1, at + 1))}
          className="min-h-11 min-w-0 rounded-full border border-[#0D9488] bg-[#0D9488] px-3 py-1 text-sm font-semibold text-[#FFF9E9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:opacity-40 md:col-start-3 md:row-start-1"
        >
          <BiKey name="lp.next" />
        </button>
      </div>
    </div>
  )
  if (theatre && typeof document !== 'undefined') return createPortal(stage, document.body)
  return stage
}
