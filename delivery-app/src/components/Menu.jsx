import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { navCategories } from '../data/menu.js'
import CategoryBar from './CategoryBar.jsx'
import CategoryPreview from './CategoryPreview.jsx'

const INITIAL_CATEGORY = 'ofertas'
const ALL_CATEGORY_IDS = navCategories.map((category) => category.id)

const currentTime = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()

export default function Menu({ onAddWhole, onStartHalf }) {
  const [openIds, setOpenIds] = useState(() => [...ALL_CATEGORY_IDS])
  const [activeId, setActiveId] = useState(INITIAL_CATEGORY)
  const lastInViewRef = useRef(INITIAL_CATEGORY)
  const pendingScrollRef = useRef(null)
  const suppressAutoOpenUntilRef = useRef(0)

  const markInteraction = () => {
    suppressAutoOpenUntilRef.current = currentTime() + 1200
  }

  const handleSelect = useCallback((id) => {
    markInteraction()
    lastInViewRef.current = id
    setActiveId(id)
    setOpenIds((previous) => (previous.includes(id) ? previous : [...previous, id]))
    pendingScrollRef.current = id
  }, [])

  const handleAccordionOpen = useCallback((id) => {
    suppressAutoOpenUntilRef.current = currentTime() + 400
    pendingScrollRef.current = null
    lastInViewRef.current = id
    setActiveId(id)
    setOpenIds((previous) =>
      previous.includes(id)
        ? previous.filter((categoryId) => categoryId !== id)
        : [...previous, id]
    )
  }, [])

  const handleInView = useCallback(
    (id) => {
      if (currentTime() < suppressAutoOpenUntilRef.current) return

      if (id === lastInViewRef.current) {
        if (activeId !== id) setActiveId(id)
        return
      }

      lastInViewRef.current = id
      setActiveId(id)
    },
    [activeId]
  )

  useLayoutEffect(() => {
    if (!pendingScrollRef.current) return
    const id = pendingScrollRef.current
    pendingScrollRef.current = null
    const reduceMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    document.getElementById(id)?.scrollIntoView?.({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start'
    })
  }, [activeId, openIds])

  return (
    <div className="[overflow-anchor:none]">
      <CategoryBar
        categories={navCategories}
        activeId={activeId}
        onSelect={handleSelect}
        onInView={handleInView}
      />
      <CategoryPreview
        categories={navCategories}
        openIds={openIds}
        onOpenCategory={handleAccordionOpen}
        onAddWhole={onAddWhole}
        onStartHalf={onStartHalf}
      />
    </div>
  )
}
