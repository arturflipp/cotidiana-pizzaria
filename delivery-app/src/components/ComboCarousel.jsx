import { MoveHorizontal } from 'lucide-react'
import { combos } from '../data/menu.js'
import { formatBRL } from '../lib/format.js'

export default function ComboCarousel({ onOrderCombo }) {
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
        aria-label="Combos e destaques"
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
      >
        {combos.map((combo) => (
          <li
            key={combo.id}
            className="w-[86%] min-w-[86%] shrink-0 snap-center sm:w-[280px] sm:min-w-[280px] lg:w-[300px] lg:min-w-[300px]"
          >
            <article className="group flex h-full flex-col rounded-[1.5rem] bg-cheese p-3 shadow-[0_8px_24px_rgba(17,17,17,0.06)] ring-1 ring-charcoal/10 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(17,17,17,0.12)] motion-reduce:transform-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:rounded-[1.75rem] sm:p-5">
              <div className="relative">
                <img
                  src={combo.imagem}
                  alt={`${combo.nome}: ${combo.descricao}`}
                  className="aspect-[4/3] w-full object-contain drop-shadow-[0_12px_14px_rgba(17,17,17,0.16)] transition duration-500 ease-out group-hover:scale-110 group-hover:rotate-[5deg] group-hover:drop-shadow-[0_22px_24px_rgba(17,17,17,0.22)] motion-reduce:transform-none motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover:rotate-0"
                />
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
