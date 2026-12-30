import { useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { combos } from '../data/menu.js'
import { formatBRL } from '../lib/format.js'
import { cn } from '../lib/utils.js'

const DRAG_THRESHOLD = 6
const FLING_VELOCITY = 0.35

export default function ComboCarousel({ onOrderCombo }) {
  const prefersReducedMotion = useReducedMotion()
  const listRef = useRef(null)
  const dragState = useRef(null)
  const suppressClick = useRef(false)
  const [dragging, setDragging] = useState(false)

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

  const nearestIndex = () => {
    const list = listRef.current
    if (!list) return 0
    const listRect = list.getBoundingClientRect()
    const center = listRect.left + listRect.width / 2
    let best = 0
    let bestDistance = Infinity
    Array.from(list.children).forEach((card, index) => {
      const rect = card.getBoundingClientRect()
      const distance = Math.abs(rect.left + rect.width / 2 - center)
      if (distance < bestDistance) {
        bestDistance = distance
        best = index
      }
    })
    return best
  }

  const snapTo = (index) => {
    const list = listRef.current
    if (!list) return
    const clamped = Math.min(Math.max(index, 0), list.children.length - 1)
    const left = cardTargetLeft(clamped)
    if (typeof list.scrollTo === 'function') {
      list.scrollTo({ left, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
    } else {
      list.scrollLeft = left
    }
  }

  const resetDrag = () => {
    dragState.current = null
    setDragging(false)
  }

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const list = listRef.current
    if (!list) return
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp || performance.now(),
      velocity: 0,
      startScrollLeft: list.scrollLeft,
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
    const now = event.timeStamp || performance.now()
    const elapsed = now - state.lastTime
    if (elapsed > 0) {
      state.velocity = (event.clientX - state.lastX) / elapsed
      state.lastX = event.clientX
      state.lastTime = now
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
      const velocity = now - state.lastTime > 120 ? 0 : state.velocity
      let target = nearestIndex()
      if (velocity <= -FLING_VELOCITY) target += 1
      else if (velocity >= FLING_VELOCITY) target -= 1
      list.style.scrollSnapType = ''
      snapTo(target)
      window.setTimeout(() => {
        suppressClick.current = false
      }, 0)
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
      list.style.scrollSnapType = ''
      snapTo(nearestIndex())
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
          '-mx-4 flex touch-pan-y snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0',
          dragging ? 'cursor-grabbing select-none' : 'cursor-grab'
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
