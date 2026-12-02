import { useState } from 'react'

/** One step per page of the Form 4 community-art source. Sketch is 12. Share is 13. */
export const F4_COMMUNITY_STEP_COUNT = 17

function slideSrc(step: number): string {
  return `/content/f4-community-interactive/slide-${String(step).padStart(2, '0')}.jpg`
}

/**
 * Click-through classroom. Steps follow the 17 source pages.
 * Hand-in stays on the existing homework upload. No sketch board, share field, or answer field.
 */
export function F4CommunityClassroom({ title, intro }: { title: string; intro: string }) {
  const [step, setStep] = useState(1)

  function go(next: number) {
    setStep(Math.min(F4_COMMUNITY_STEP_COUNT, Math.max(1, next)))
  }

  return (
    <section
      data-testid="hw-interactive-f4-room"
      data-interactive-step={step}
      data-interactive-steps={F4_COMMUNITY_STEP_COUNT}
      data-soft-motion="off"
      aria-label={title}
      className="rounded-[2rem] border-2 border-[#0D9488] bg-[#FFF9E9] p-4"
    >
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">{intro}</p>
      <div role="group" aria-label={title} className="mt-3 flex flex-wrap gap-1.5">
        {Array.from({ length: F4_COMMUNITY_STEP_COUNT }, (_, index) => {
          const n = index + 1
          const selected = n === step
          const reached = n <= step
          return (
            <button
              key={n}
              type="button"
              data-interactive-dot={n}
              aria-pressed={selected}
              aria-current={selected ? 'step' : undefined}
              onClick={() => go(n)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
            >
              <span
                aria-hidden
                className={
                  reached ? 'h-3.5 w-3.5 rounded-full bg-[#0D9488]' : 'h-3.5 w-3.5 rounded-full border border-[#0D9488] bg-white'
                }
              />
              <span className="sr-only">{n}</span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        data-testid="hw-interactive-f4-stage"
        aria-label={String(step)}
        onClick={() => go(step + 1)}
        className="mt-3 block w-full overflow-hidden rounded-2xl border border-[#0D9488]/40 bg-white text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
      >
        <img src={slideSrc(step)} alt="" data-interactive-slide={step} className="max-h-[70vh] w-full object-contain" />
      </button>
    </section>
  )
}

/** Entrance on the Form 4 homework list. Opening it does not add a hand-in control. */
export function F4CommunityInteractiveCard({
  title,
  openLabel,
  intro,
  open,
  onToggle,
}: {
  title: string
  openLabel: string
  intro: string
  open: boolean
  onToggle: () => void
}) {
  return (
    <li data-testid="hw-interactive-f4" className="rounded-3xl border-2 border-[#0D9488] bg-white p-4">
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <button
        type="button"
        data-testid="hw-interactive-f4-open"
        aria-expanded={open}
        onClick={onToggle}
        className="mt-3 inline-flex min-h-9 items-center rounded-full bg-[#0D9488] px-4 py-2 text-sm font-semibold text-[#FFF9E9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
      >
        {openLabel}
      </button>
      <p className="mt-3 text-sm leading-relaxed text-slate-700">{intro}</p>
    </li>
  )
}
