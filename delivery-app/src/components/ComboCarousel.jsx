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
            className="w-[82%] min-w-[82%] shrink-0 snap-center sm:w-[320px] sm:min-w-[320px] lg:w-[340px] lg:min-w-[340px]"
          >
            <article className="flex h-full flex-col rounded-[28px] bg-cheese p-3 shadow-[0_12px_32px_rgba(17,17,17,0.08)] ring-1 ring-charcoal/5">
              <div className="relative overflow-hidden rounded-[22px] bg-charcoal">
                <img
                  src={combo.imagem}
                  alt={`${combo.nome}: ${combo.descricao}`}
                  className="aspect-[4/3] w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-tomato px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                  {combo.selo}
                </span>
              </div>
              <div className="flex flex-1 flex-col px-2 pb-2 pt-4 sm:px-3 sm:pt-5">
                <h3 className="font-display text-2xl font-bold tracking-[-0.025em] text-charcoal">
                  {combo.nome}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{combo.descricao}</p>
                <div className="mt-auto pt-4">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    {combo.precoAnterior && (
                      <span className="text-sm font-medium text-secondary line-through">
                        De {formatBRL(combo.precoAnterior)}
                      </span>
                    )}
                    <span className="font-display text-[1.75rem] font-extrabold leading-none tracking-[-0.03em] text-charcoal">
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
