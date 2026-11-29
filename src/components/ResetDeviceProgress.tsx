import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGame } from '../context/GameContext'
import { type MessageKey } from '../i18n'
import { BiKey } from './game/BilingualText'

type ResetStep = 'closed' | 'warn' | 'confirm'

function DialogLine({ name }: { name: MessageKey }) {
  return (
    <p>
      <BiKey name={name} />
    </p>
  )
}

/**
 * Secondary clear-progress control. The first step only warns.
 * Progress is cleared after the second confirmation.
 */
export function ResetDeviceProgress() {
  const { resetGame } = useGame()
  const [step, setStep] = useState<ResetStep>('closed')
  const cancelRef = useRef<HTMLButtonElement>(null)
  const openButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (step === 'closed') return
    cancelRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setStep('closed')
      openButtonRef.current?.focus()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [step])

  function close() {
    setStep('closed')
    openButtonRef.current?.focus()
  }

  function proceed() {
    if (step === 'warn') {
      setStep('confirm')
      return
    }
    if (step !== 'confirm') return
    resetGame()
    setStep('closed')
  }

  const dialog =
    step === 'closed' || typeof document === 'undefined'
      ? null
      : createPortal(
          <div
            data-testid="ach-reset-dialog"
            data-reset-step={step}
            className="fixed inset-0 z-[80] flex items-end justify-center bg-[#042f2e]/25 p-4 sm:items-center"
            onMouseDown={(event) => {
              event.stopPropagation()
              if (event.target === event.currentTarget) close()
            }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="ach-reset-dialog-copy"
              className="w-full max-w-lg rounded-[1.75rem] border-2 border-[#0D9488] bg-white p-5 text-slate-900 shadow-xl"
            >
              <div id="ach-reset-dialog-copy" className="space-y-3 text-base font-semibold leading-relaxed">
                {step === 'warn' ? <DialogLine name="ach.reset.warn" /> : null}
                {step === 'confirm' ? (
                  <>
                    <DialogLine name="ach.reset.confirmAgain" />
                    <div className="text-sm font-normal text-slate-700">
                      <DialogLine name="ach.resetConfirm" />
                    </div>
                  </>
                ) : null}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  ref={cancelRef}
                  type="button"
                  data-testid="ach-reset-cancel"
                  onClick={close}
                  className="min-h-11 rounded-full border border-[#0D9488] bg-white px-4 py-2 text-sm font-semibold text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
                >
                  <BiKey name="sba.delete.cancel" />
                </button>
                <button
                  type="button"
                  data-testid="ach-reset-proceed"
                  data-reset-clears={step === 'confirm' ? 'yes' : 'no'}
                  onClick={proceed}
                  className={
                    step === 'confirm'
                      ? 'min-h-11 rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700'
                      : 'min-h-11 rounded-full border border-rose-600 bg-white px-4 py-2 text-sm font-semibold text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700'
                  }
                >
                  <BiKey name="ach.reset" />
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )

  return (
    <section
      data-testid="settings-advanced"
      aria-labelledby="settings-advanced-title"
      className="mt-4 rounded-2xl border border-[#0D9488] bg-[#FFF9E9] p-3"
    >
      <h3 id="settings-advanced-title" className="text-sm font-bold text-[#0D9488]">
        <BiKey name="settings.advanced" />
      </h3>
      <button
        ref={openButtonRef}
        type="button"
        data-testid="ach-reset"
        onClick={() => setStep('warn')}
        className="mt-2 min-h-9 rounded-full border border-rose-600 bg-white px-3 py-1 text-xs font-semibold text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
      >
        <BiKey name="ach.reset" />
      </button>
      {dialog}
    </section>
  )
}
