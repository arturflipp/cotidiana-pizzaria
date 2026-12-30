import { useEffect, useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { combos } from '../data/menu.js'
import { formatBRL } from '../lib/format.js'
import { cn } from '../lib/utils.js'

const DRAG_THRESHOLD = 6
const PROJECTION_MS = 180
const VELOCITY_WINDOW_MS = 100

export default function ComboCarousel({ onOrderCombo }) {
  const prefersReducedMotion = useReducedMotion()
  const listRef = useRef(null)
  const dragState = useRef(null)
  const animationRef = useRef(null)
  const suppressClick = useRef(false)
  const [dragging, setDragging] = useState(false)

  useEffect(
    () => () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
    },
    []
  )

  const cardTargetLeft = (index) => {
    const list = listRef.current
    const card = list?.children[index]
    if (!list || !card) return 0
    const listRect = list.getBoundingClientRect()
    const cardRect = card.getBoundingClientRect()
    const cardLeft = cardRect.left - listRect.left + list.scrollLeft
    const target = cardLeft + cardRect.width / 2 - list.clientWidth / 2
    const max = Math.max(0, list.scrollWidth - list.clientWidth)
    return Math.min(Math.max(target, 0), max)
  }

  const targetIndexFor = (projectedLeft) => {
    const list = listRef.current
    if (!list) return 0
    let best = 0
    let bestDistance = Infinity
    Array.from(list.children).forEach((_, index) => {
      const distance = Math.abs(cardTargetLeft(index) - projectedLeft)
      if (distance < bestDistance) {
        bestDistance = distance
        best = index
      }
    })
    return best
  }

  const stopAnimation = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }
  }

  const restoreSnap = () => {
    const list = listRef.current
    if (list) list.style.scrollSnapType = ''
  }

  const animateTo = (targetLeft) => {
    const list = listRef.current
    if (!list) return
    stopAnimation()
    const startLeft = list.scrollLeft
    const distance = targetLeft - startLeft
    if (prefersReducedMotion || Math.abs(distance) < 1) {
      list.scrollLeft = targetLeft
      restoreSnap()
      return
    }
    const duration = Math.min(420, Math.max(240, Math.abs(distance) * 0.5))
    let startTime = null
    const step = (time) => {
      if (startTime === null) startTime = time
      const progress = Math.min((time - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      list.scrollLeft = startLeft + distance * eased
      if (progress < 1) {
        animationRef.current = requestAnimationFrame(step)
      } else {
        animationRef.current = null
        list.scrollLeft = targetLeft
        restoreSnap()
      }
    }
    animationRef.current = requestAnimationFrame(step)
  }

  const resetDrag = () => {
    dragState.current = null
    setDragging(false)
  }

  const settleToNearest = () => {
    const list = listRef.current
    if (!list) return
    animateTo(cardTargetLeft(targetIndexFor(list.scrollLeft)))
  }

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (dragState.current?.locked) return
    const list = listRef.current
    if (!list) return
    stopAnimation()
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: list.scrollLeft,
      samples: [{ x: event.clientX, time: event.timeStamp || performance.now() }],
      locked: false,
      cancelled: false
    }
  }

  const handlePointerMove = (event) => {
    const state = dragState.current
    const list = listRef.current
    if (!state || !list || state.pointerId !== event.pointerId || state.cancelled) return
    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    if (!state.locked) {
      if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return
      if (Math.abs(dy) > Math.abs(dx)) {
        state.cancelled = true
        return
      }
      state.locked = true
      list.style.scrollSnapType = 'none'
      try {
        list.setPointerCapture?.(event.pointerId)
      } catch {}
      suppressClick.current = true
      setDragging(true)
    }
    const time = event.timeStamp || performance.now()
    state.samples.push({ x: event.clientX, time })
    while (state.samples.length > 2 && time - state.samples[0].time > VELOCITY_WINDOW_MS) {
      state.samples.shift()
    }
    list.scrollLeft = state.startScrollLeft - dx
  }

  const finishDrag = (event) => {
    const state = dragState.current
    const list = listRef.current
    if (!state || !list) return
    if (event && state.pointerId !== event.pointerId) return
    if (state.locked) {
      try {
        list.releasePointerCapture?.(state.pointerId)
      } catch {}
      const now = event?.timeStamp || performance.now()
      let velocity = 0
      const first = state.samples[0]
      const last = state.samples[state.samples.length - 1]
      if (now - last.time <= VELOCITY_WINDOW_MS && last.time > first.time) {
        velocity = (last.x - first.x) / (last.time - first.time)
      }
      const currentIndex = targetIndexFor(list.scrollLeft)
      const projectedLeft = list.scrollLeft - velocity * PROJECTION_MS
      const projectedIndex = targetIndexFor(projectedLeft)
      const targetIndex = Math.min(Math.max(projectedIndex, currentIndex - 1), currentIndex + 1)
      animateTo(cardTargetLeft(targetIndex))
      window.setTimeout(() => {
        suppressClick.current = false
      }, 0)
    } else if (list.style.scrollSnapType === 'none') {
      settleToNearest()
    }
    resetDrag()
  }

  const handlePointerCancel = () => {
    const state = dragState.current
    const list = listRef.current
    if (state?.locked && list) {
      try {
        list.releasePointerCapture?.(state.pointerId)
      } catch {}
      settleToNearest()
    } else if (list?.style.scrollSnapType === 'none') {
      settleToNearest()
    }
    resetDrag()
  }

  const handleClickCapture = (event) => {
    if (suppressClick.current) {
      event.preventDefault()
      event.stopPropagation()
      suppressClick.current = false
    }
  }

  const pizzaMotionProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, x: -44, scale: 0.9, rotate: -2.5 },
        whileInView: { opacity: 1, x: 0, scale: 1, rotate: 0 },
        viewport: { once: true, amount: 0.3 },
        transition: { duration: 1.15, ease: [0.16, 1, 0.3, 1] }
      }

  return (
    <section
      id="combos"
      aria-labelledby="combos-title"
      className="scroll-mt-24 pb-12 pt-10 sm:pb-16 sm:pt-14"
    >
      <div className="mb-5 flex flex-col gap-2 sm:mb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <h2
          id="combos-title"
          className="font-display text-3xl font-extrabold tracking-[-0.035em] text-charcoal sm:text-4xl"
        >
          Combos e destaques
        </h2>
        <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-cheese px-3 py-1.5 text-xs font-semibold text-secondary">
          <MoveHorizontal aria-hidden="true" className="size-4 text-tomato" />
          Deslize para ver os combos
        </span>
      </div>

      <ul
        ref={listRef}
        aria-label="Combos e destaques"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={handlePointerCancel}
        onClickCapture={handleClickCapture}
        className={cn(
          '-mx-4 flex touch-pan-y snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 pt-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0',
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        )}
      >
        {combos.map((combo) => (
          <li
            key={combo.id}
            className="w-[86%] min-w-[86%] shrink-0 snap-center sm:w-[280px] sm:min-w-[280px] lg:w-[300px] lg:min-w-[300px]"
          >
            <article className="group flex h-full flex-col rounded-[1.5rem] bg-cheese p-3 shadow-[0_8px_24px_rgba(17,17,17,0.06)] ring-1 ring-charcoal/10 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(17,17,17,0.12)] motion-reduce:transform-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:rounded-[1.75rem] sm:p-5">
              <div className="relative">
                <motion.div {...pizzaMotionProps}>
                  <img
                    src={combo.imagem}
                    alt={`${combo.nome}: ${combo.descricao}`}
                    draggable="false"
                    className="aspect-[4/3] w-full object-contain drop-shadow-[0_12px_14px_rgba(17,17,17,0.16)] transition duration-500 ease-out group-hover:scale-110 group-hover:rotate-[5deg] group-hover:drop-shadow-[0_22px_24px_rgba(17,17,17,0.22)] motion-reduce:transform-none motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover:rotate-0"
                  />
                </motion.div>
                <span className="absolute left-1 top-1 rounded-full bg-tomato px-3 py-1.5 text-xs font-bold text-white shadow-sm sm:left-2 sm:top-2">
                  {combo.selo}
                </span>
              </div>
              <div className="flex flex-1 flex-col items-center px-1 pb-2 pt-4 text-center sm:px-2 sm:pt-5">
                <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-tomato-deep sm:text-2xl">
                  {combo.nome}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-secondary">{combo.descricao}</p>
                <div className="mt-auto w-full pt-4">
                  <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
                    {combo.precoAnterior && (
                      <span className="text-sm font-medium text-secondary line-through">
                        De {formatBRL(combo.precoAnterior)}
                      </span>
                    )}
                    <span className="font-display text-2xl font-extrabold leading-none tracking-[-0.03em] text-charcoal sm:text-[1.75rem]">
                      {formatBRL(combo.precoAtual)}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Pedir combo: ${combo.nome}`}
                    onClick={() => onOrderCombo?.(combo)}
                    className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-tomato px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(225,29,20,0.2)] transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none"
                  >
                    {combo.fixedFlavorCode ? 'Pedir agora' : 'Montar combo'}
                  </button>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>

      <div className="mt-3 text-xs leading-relaxed text-secondary">
        Os combos Casal e Família já incluem refrigerante 2L; o Combo Família inclui borda
        Catupiry.
      </div>
    </section>
  )
}
