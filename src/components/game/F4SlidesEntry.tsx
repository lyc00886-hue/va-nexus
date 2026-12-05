import { useState } from 'react'
import { BiKey } from './BilingualText'
import { F4CalmPresent } from './F4CalmPresent'

/** Official Form 4 demo deck. The address stays the link target. A plain click stays in the app. */
export const F4_DEMO_SLIDES_URL = 'https://gamma.app/docs/-il0yjfxm1yuw5gd'

/** One shell entry. Callers show it on the Form 4 shell only, never inside a lesson card. */
export function F4SlidesEntry({ heading = true }: { heading?: boolean } = {}) {
  const [present, setPresent] = useState(false)
  const link = (
    <a
      href={F4_DEMO_SLIDES_URL}
      target="_blank"
      rel="noopener noreferrer"
      data-f4-slides={heading ? undefined : 'entry'}
      data-f4-present={present ? 'on' : 'off'}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
        event.preventDefault()
        setPresent((open) => !open)
      }}
      className="mt-3 inline-flex min-h-9 items-center rounded-full border border-[#0D9488] bg-white px-3 py-1 text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
    >
      <BiKey name="lesson.slides.open" />
    </a>
  )
  const stage = present ? <F4CalmPresent /> : null
  if (!heading) {
    return (
      <>
        {link}
        {stage}
      </>
    )
  }
  return (
    <section data-f4-slides="entry" className="rounded-3xl border-2 border-[#0D9488] bg-white px-4 py-3">
      <h2 className="text-base font-bold text-[#0D9488]">
        <BiKey name="lesson.slides.label" />
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        <BiKey name="lesson.slides.hint" />
      </p>
      {link}
      {stage}
    </section>
  )
}
