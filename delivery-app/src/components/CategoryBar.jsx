import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { navCategories } from '../data/menu.js'
import { cn } from '../lib/utils.js'

export default function CategoryBar({
  categories = navCategories,
  activeId = categories[0]?.id,
  onSelect,
  onInView
}) {
  const prefersReducedMotion = useReducedMotion()
  const frameRef = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const active = list.querySelector('[aria-current="true"]')
    if (!active) return

    const listRect = list.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    const target =
      list.scrollLeft +
      activeRect.left -
      listRect.left -
      (list.clientWidth - activeRect.width) / 2
    list.scrollLeft = Math.max(0, target)
  }, [activeId])

  useEffect(() => {
    const updateActive = () => {
      const sections = categories
        .map((category) => document.getElementById(category.id))
        .filter(Boolean)
      if (sections.length === 0) return

      const atBottom =
        document.documentElement.scrollHeight > window.innerHeight &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const positioned = sections.map((section) => ({
        section,
        top: section.getBoundingClientRect().top
      }))
      const next = positioned.find(({ top }) => top > 140)
      const current = atBottom
        ? next && next.top < window.innerHeight
          ? next.section
          : sections.at(-1)
        : positioned.filter(({ top }) => top <= 140).at(-1)?.section
      if (current) onInView?.(current.id)
    }

    const onScroll = () => {
      if (frameRef.current !== null) return
      frameRef.current = window.requestAnimationFrame(() => {
        frameRef.current = null
        updateActive()
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
    }
  }, [categories, onInView])

  return (
    <nav
      aria-label="Categorias do cardápio"
      className="sticky top-0 z-30 -mx-4 border-y border-charcoal/10 bg-cream/90 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
    >
      <ul
        ref={listRef}
        className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => {
          const isActive = category.id === activeId
          return (
            <li key={category.id} className="shrink-0">
              <button
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onClick={() => onSelect?.(category.id)}
                className={cn(
                  'relative isolate inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato',
                  isActive ? 'text-white' : 'text-charcoal/70 hover:text-charcoal'
                )}
              >
                {isActive && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="active-category"
                    className="absolute inset-0 -z-10 rounded-full bg-tomato"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 520, damping: 42 }
                    }
                  />
                )}
                {category.label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
