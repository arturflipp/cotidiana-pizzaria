import { ArrowDown, Flame } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { formatBRL } from '../lib/format.js'

export default function Hero() {
  const prefersReducedMotion = useReducedMotion()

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
          <div className="overflow-hidden rounded-[2rem] bg-charcoal">
            <img
              src={`${import.meta.env.BASE_URL}images/pizza-marguerita.jpg`}
              alt="Pizza marguerita com manjericão e tomate"
              fetchPriority="high"
              className="aspect-[4/3] w-full object-cover sm:aspect-[16/11] lg:aspect-[4/3]"
            />
          </div>
        </div>
        <div className="absolute bottom-5 left-5 inline-flex max-w-[calc(100%-2.5rem)] items-center gap-2 rounded-full bg-cheese px-4 py-2.5 font-display text-sm font-bold text-charcoal shadow-[0_12px_30px_rgba(17,17,17,0.18)] sm:bottom-7 sm:left-7 sm:text-base">
          <Flame aria-hidden="true" className="size-4 shrink-0 text-tomato" />
          <span className="whitespace-nowrap">Pizza do Dia • {formatBRL(36)}</span>
        </div>
      </motion.div>
    </section>
  )
}
