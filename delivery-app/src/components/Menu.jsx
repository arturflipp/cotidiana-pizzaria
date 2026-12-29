import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { navCategories } from '../data/menu.js'
import CategoryBar from './CategoryBar.jsx'
import CategoryPreview from './CategoryPreview.jsx'

const INITIAL_CATEGORY = 'ofertas'

const currentTime = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()

export default function Menu({ onAddWhole, onStartHalf }) {
  const [openIds, setOpenIds] = useState([INITIAL_CATEGORY])
  const [activeId, setActiveId] = useState(INITIAL_CATEGORY)
  const [docesOnly, setDocesOnly] = useState(false)
  const lastCategoryRef = useRef(INITIAL_CATEGORY)
  const lastInViewRef = useRef(INITIAL_CATEGORY)
  const pendingScrollRef = useRef(null)
  const suppressAutoOpenUntilRef = useRef(0)

  const markInteraction = () => {
    suppressAutoOpenUntilRef.current = currentTime() + 1200
  }

  const handleSelect = useCallback(
    (id) => {
      markInteraction()
      pendingScrollRef.current = null

      if (id === 'doces') {
        if (docesOnly) {
          const target = lastCategoryRef.current || INITIAL_CATEGORY
          lastInViewRef.current = target
          setDocesOnly(false)
          setActiveId(target)
          setOpenIds((previous) =>
            previous.includes(target) ? previous : [...previous, target]
          )
          pendingScrollRef.current = target
        } else {
          setDocesOnly(true)
          setActiveId('doces')
          pendingScrollRef.current = 'doces'
        }
        return
      }

      setDocesOnly(false)
      lastCategoryRef.current = id
      lastInViewRef.current = id
      setActiveId(id)
      setOpenIds((previous) => (previous.includes(id) ? previous : [...previous, id]))
      pendingScrollRef.current = id
    },
    [docesOnly]
  )

  const handleAccordionOpen = useCallback((id) => {
    suppressAutoOpenUntilRef.current = currentTime() + 400
    pendingScrollRef.current = null
    lastCategoryRef.current = id
    lastInViewRef.current = id
    setDocesOnly(false)
    setActiveId(id)
    setOpenIds((previous) =>
      previous.includes(id)
        ? previous.filter((categoryId) => categoryId !== id)
        : [...previous, id]
    )
  }, [])

  const handleClearFilter = useCallback(() => {
    markInteraction()
    const target = lastCategoryRef.current || INITIAL_CATEGORY
    lastInViewRef.current = target
    setDocesOnly(false)
    setActiveId(target)
    setOpenIds((previous) => (previous.includes(target) ? previous : [...previous, target]))
    pendingScrollRef.current = target
  }, [])

  const handleInView = useCallback(
    (id) => {
      if (docesOnly || id === 'doces') return
      if (currentTime() < suppressAutoOpenUntilRef.current) return

      if (id === lastInViewRef.current) {
        if (activeId !== id) setActiveId(id)
        return
      }

      lastInViewRef.current = id
      lastCategoryRef.current = id
      setActiveId(id)
      setOpenIds((previous) => (previous.includes(id) ? previous : [...previous, id]))
    },
    [activeId, docesOnly]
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
  }, [activeId, docesOnly, openIds])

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
        docesOnly={docesOnly}
        onOpenCategory={handleAccordionOpen}
        onClearFilter={handleClearFilter}
        onAddWhole={onAddWhole}
        onStartHalf={onStartHalf}
      />
    </div>
  )
}
