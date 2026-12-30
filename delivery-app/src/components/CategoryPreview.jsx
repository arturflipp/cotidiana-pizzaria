import { ChevronDown } from 'lucide-react'
import { flavors, navCategories } from '../data/menu.js'
import { cn } from '../lib/utils.js'
import FlavorCard from './FlavorCard.jsx'

const flavorByCode = new Map(flavors.map((flavor) => [flavor.codigo, flavor]))

export default function CategoryPreview({
  categories = navCategories,
  openIds = navCategories.map((category) => category.id),
  onOpenCategory,
  onAddWhole,
  onStartHalf
}) {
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

      <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5">
        {categories.map((category) => {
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
    </section>
  )
}
