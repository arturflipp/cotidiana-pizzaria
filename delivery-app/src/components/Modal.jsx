import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../lib/utils.js'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Modal({
  titleId,
  onClose,
  children,
  panelClassName,
  overlayClassName
}) {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = [...(panelRef.current?.querySelectorAll(FOCUSABLE) || [])]
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable.at(-1)
      const active = document.activeElement
      const inside = panelRef.current?.contains(active)

      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const initialFocus =
      panelRef.current?.querySelector('[data-autofocus]') ||
      panelRef.current?.querySelector(FOCUSABLE)
    initialFocus?.focus?.()

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.()
    }
  }, [])

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex bg-charcoal/60 backdrop-blur-sm',
        overlayClassName
      )}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current?.()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn('relative flex flex-col bg-cream text-charcoal', panelClassName)}
      >
        {children}
      </div>
    </div>,
    document.body
  )
}

export function ModalCloseButton({ label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-cheese text-charcoal ring-1 ring-charcoal/10 transition-colors hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
    >
      <X aria-hidden="true" className="size-5" />
    </button>
  )
}
