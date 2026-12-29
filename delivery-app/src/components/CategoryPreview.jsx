import { ChevronDown, X } from 'lucide-react'
import { flavors, navCategories } from '../data/menu.js'
import { cn } from '../lib/utils.js'
import FlavorCard from './FlavorCard.jsx'

const flavorByCode = new Map(flavors.map((flavor) => [flavor.codigo, flavor]))

export default function CategoryPreview({
  categories = navCategories,
  openIds = ['ofertas'],
  docesOnly = false,
  onOpenCategory,
  onClearFilter,
  onAddWhole,
  onStartHalf
}) {
  const flavorCategories = categories.filter((category) => category.kind !== 'filter')
  const filterCategory = categories.find((category) => category.kind === 'filter')
  const filterItems = filterCategory
    ? filterCategory.flavorCodes.map((code) => flavorByCode.get(code)).filter(Boolean)
    : []

  return (
    <section id="cardapio" className="scroll-mt-24 pb-4 pt-8 sm:pt-12">
      <div className="max-w-xl">
        <h2 className="font-display text-3xl font-extrabold tracking-[-0.035em] text-charcoal sm:text-4xl">
          Cardápio
        </h2>
        <p className="mt-2 text-base leading-relaxed text-secondary sm:text-lg">
          Todos os sabores, organizados por categoria.
        </p>
      </div>

      {docesOnly && filterCategory ? (
        <section
          id={filterCategory.id}
          aria-labelledby="doces-title"
          className="mt-8 scroll-mt-24 border-t border-charcoal/10 pt-8 sm:mt-10 sm:pt-10"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <h3
                id="doces-title"
                className="font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal sm:text-3xl"
              >
                {filterCategory.label}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-secondary sm:text-base">
                {filterCategory.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex w-fit shrink-0 items-center rounded-full bg-cheese px-3.5 py-1.5 text-xs font-semibold text-charcoal ring-1 ring-charcoal/10 sm:text-sm">
                {`${filterCategory.count} sabores • ${filterCategory.priceLabel}`}
              </p>
              <button
                type="button"
                onClick={onClearFilter}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none sm:text-sm"
              >
                <X aria-hidden="true" className="size-4" />
                Limpar filtro
              </button>
            </div>
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {filterItems.map((flavor) => (
              <FlavorCard
                key={flavor.codigo}
                flavor={flavor}
                onAddWhole={onAddWhole}
                onStartHalf={onStartHalf}
              />
            ))}
          </ul>
        </section>
      ) : (
        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5">
          {flavorCategories.map((category) => {
            const isOpen = openIds.includes(category.id)
            const items = category.flavorCodes
              .map((code) => flavorByCode.get(code))
              .filter(Boolean)

            return (
              <section
                key={category.id}
                id={category.id}
                aria-labelledby={`${category.id}-title`}
                className={cn(
                  'scroll-mt-24 overflow-hidden rounded-[1.5rem] bg-cheese shadow-[0_8px_24px_rgba(17,17,17,0.06)] ring-1 ring-charcoal/10 sm:rounded-[1.75rem]',
                  isOpen && 'shadow-[0_16px_36px_rgba(17,17,17,0.1)]'
                )}
              >
                <div className="px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
                  <h3 id={`${category.id}-title`}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${category.id}-panel`}
                      aria-label={`${category.label}, ${category.count} sabores`}
                      onClick={() => onOpenCategory?.(category.id)}
                      className="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato"
                    >
                      <span className="font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal sm:text-3xl">
                        {category.label}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-charcoal ring-1 ring-charcoal/10 sm:text-sm">
                          {`${category.count} sabores • ${category.priceLabel}`}
                        </span>
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-charcoal ring-1 ring-charcoal/10">
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              'size-4 transition-transform duration-300 motion-reduce:transition-none',
                              isOpen && 'rotate-180'
                            )}
                          />
                        </span>
                      </span>
                    </button>
                  </h3>
                  <p
                    id={`${category.id}-description`}
                    className="mt-1.5 text-sm leading-relaxed text-secondary sm:text-base"
                  >
                    {category.description}
                  </p>
                </div>

                <div
                  id={`${category.id}-panel`}
                  role="region"
                  aria-labelledby={`${category.id}-title`}
                  aria-hidden={!isOpen}
                  hidden={!isOpen}
                  inert={!isOpen}
                  className={isOpen ? 'grid' : 'hidden'}
                >
                  <div className="min-h-0 overflow-hidden">
                    <ul className="grid grid-cols-2 gap-3 px-4 pb-5 sm:gap-4 sm:px-6 sm:pb-6 lg:grid-cols-4">
                      {items.map((flavor) => (
                        <FlavorCard
                          key={flavor.codigo}
                          flavor={flavor}
                          onAddWhole={onAddWhole}
                          onStartHalf={onStartHalf}
                        />
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </section>
  )
}
