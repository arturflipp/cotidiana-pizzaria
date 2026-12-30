import { useEffect, useState } from 'react'
import { ArrowDown, Plus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { offers } from '../data/menu.js'
import { formatBRL } from '../lib/format.js'
import { cn } from '../lib/utils.js'

const SLIDE_INTERVAL = 5000

export default function Hero({ onAddWhole }) {
  const prefersReducedMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [introDone, setIntroDone] = useState(false)
  const activeOffer = offers[activeIndex]

  useEffect(() => {
    if (prefersReducedMotion || paused) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % offers.length)
    }, SLIDE_INTERVAL)
    return () => window.clearInterval(timer)
  }, [prefersReducedMotion, paused])

  return (
    <section className="grid items-center gap-8 pb-10 pt-2 sm:gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14 lg:pb-16 lg:pt-8">
      <div className="order-last lg:order-first">
        <h1 className="max-w-xl font-display text-[2.5rem] font-extrabold leading-[0.98] tracking-[-0.045em] text-charcoal sm:text-6xl lg:text-[4.25rem]">
          Pizza boa, <span className="text-tomato">quentinha</span>, sem complicação.
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-secondary sm:mt-5 sm:text-lg">
          Escolha seus sabores favoritos e monte seu pedido em poucos toques.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-4 sm:gap-x-7">
          <a
            href="#cardapio"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-tomato px-6 py-3 text-base font-bold text-white shadow-[0_12px_28px_rgba(225,29,20,0.24)] transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato"
          >
            Montar meu pedido
          </a>
          <a
            href="#combos"
            className="group inline-flex min-h-12 items-center gap-2 rounded-full px-2 text-base font-bold text-charcoal underline decoration-fire decoration-2 underline-offset-8 transition-colors hover:text-tomato focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato"
          >
            Ver combos
            <ArrowDown
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-y-0.5"
            />
          </a>
        </div>
      </div>
      <motion.div
        className="relative order-first lg:order-last"
        initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
        }
      >
        <div className="rounded-[2.5rem] bg-cheese p-2 shadow-[0_24px_60px_rgba(17,17,17,0.14)] sm:p-3">
          <div
            className="group relative aspect-[4/3] rounded-[2rem] bg-cream shadow-[inset_0_6px_22px_rgba(17,17,17,0.1)] ring-1 ring-inset ring-charcoal/10 sm:aspect-[16/11] lg:aspect-[4/3]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <AnimatePresence initial={!prefersReducedMotion}>
              <motion.div
                key={activeOffer.codigo}
                initial={
                  prefersReducedMotion
                    ? false
                    : {
                        opacity: 0,
                        x: introDone ? -22 : -44,
                        scale: introDone ? 0.94 : 0.9,
                        rotate: introDone ? 0 : -2.5
                      }
                }
                animate={{ opacity: 1, x: 0, scale: 1, rotate: 0 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: 26, scale: 0.96, rotate: 1.5 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : introDone
                      ? { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
                      : { duration: 1.15, ease: [0.16, 1, 0.3, 1] }
                }
                onAnimationComplete={() => {
                  if (!introDone) setIntroDone(true)
                }}
                className="absolute inset-0 flex items-center justify-center p-3 pb-24 sm:p-4 sm:pb-28"
              >
                <img
                  src={activeOffer.imagem}
                  alt={`Foto ilustrativa de pizza ${activeOffer.nome}`}
                  fetchPriority="high"
                  className="h-full w-full scale-[1.29] object-contain drop-shadow-[0_6px_10px_rgba(17,17,17,0.16)] drop-shadow-[0_18px_28px_rgba(17,17,17,0.24)] transition duration-500 ease-out group-hover:scale-[1.35] group-hover:-rotate-2 group-hover:drop-shadow-[0_8px_12px_rgba(17,17,17,0.18)] group-hover:drop-shadow-[0_24px_34px_rgba(17,17,17,0.28)] motion-reduce:transform-none motion-reduce:transition-none"
                />
              </motion.div>
            </AnimatePresence>
            <span
              aria-hidden="true"
              className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-cheese/85 px-2 py-1.5 shadow-sm ring-1 ring-charcoal/10 backdrop-blur-sm sm:right-6 sm:top-6"
            >
              {offers.map((offer, index) => (
                <span
                  key={offer.codigo}
                  className={cn(
                    'size-2 rounded-full transition-colors duration-300 motion-reduce:transition-none',
                    index === activeIndex ? 'bg-charcoal' : 'bg-charcoal/20'
                  )}
                />
              ))}
            </span>
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-[1.35rem] bg-cheese p-3 shadow-[0_12px_30px_rgba(17,17,17,0.18)] ring-1 ring-charcoal/10 sm:inset-x-4 sm:bottom-4 sm:p-4">
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-extrabold tracking-[-0.02em] text-charcoal sm:text-2xl">
                  {activeOffer.nome}
                </p>
                <p className="text-sm font-bold text-tomato-deep sm:text-base">
                  {formatBRL(activeOffer.preco)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Adicionar ${activeOffer.nome} ao pedido`}
                onClick={() => onAddWhole?.(activeOffer)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-tomato px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(225,29,20,0.2)] transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none"
              >
                <Plus aria-hidden="true" className="size-4" />
                Pedir agora
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
