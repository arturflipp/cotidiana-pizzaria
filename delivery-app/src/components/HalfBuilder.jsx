import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { flavors, navCategories } from '../data/menu.js'
import { formatBRL } from '../lib/format.js'
import { halfAndHalfPrice } from '../lib/order.js'
import { cn } from '../lib/utils.js'
import Modal, { ModalCloseButton } from './Modal.jsx'

const normalizeText = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const categoryTabs = navCategories

export default function HalfBuilder({ firstFlavor, onClose, onConfirm }) {
  const [activeTab, setActiveTab] = useState('todos')
  const [query, setQuery] = useState('')
  const [secondFlavor, setSecondFlavor] = useState(null)

  const tabCodes = useMemo(() => {
    if (activeTab === 'todos') return null
    const category = categoryTabs.find((item) => item.id === activeTab)
    return new Set(category?.flavorCodes || [])
  }, [activeTab])

  const candidates = useMemo(
    () => flavors.filter((flavor) => flavor.codigo !== firstFlavor.codigo),
    [firstFlavor.codigo]
  )

  const visibleFlavors = useMemo(() => {
    const term = normalizeText(query.trim())
    return candidates.filter((flavor) => {
      if (tabCodes && !tabCodes.has(flavor.codigo)) return false
      if (!term) return true
      return [flavor.nome, flavor.descricao, flavor.codigo].some((value) =>
        normalizeText(value).includes(term)
      )
    })
  }, [candidates, query, tabCodes])

  const total = secondFlavor
    ? halfAndHalfPrice(firstFlavor.preco, secondFlavor.preco)
    : null

  return (
    <Modal
      titleId="half-builder-title"
      onClose={onClose}
      overlayClassName="items-center justify-center p-3 sm:p-6"
      panelClassName="max-h-[92dvh] w-full max-w-3xl overflow-hidden rounded-[1.75rem] shadow-[0_28px_80px_rgba(17,17,17,0.32)] sm:rounded-[2rem]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-charcoal/10 px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato-deep">
            Monte sua pizza
          </p>
          <h2
            id="half-builder-title"
            className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal sm:text-3xl"
          >
            Meio a meio
          </h2>
        </div>
        <ModalCloseButton label="Fechar montador de meio a meio" onClick={onClose} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
        <div className="rounded-[1.5rem] bg-cheese p-4 ring-1 ring-charcoal/10 sm:p-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
            <div className="relative size-40 shrink-0 overflow-hidden rounded-full bg-charcoal shadow-[0_14px_32px_rgba(17,17,17,0.22)] ring-4 ring-cream sm:size-44">
              <img
                src={firstFlavor.imagem}
                alt={`Metade ${firstFlavor.nome}`}
                className="absolute inset-0 size-full object-contain"
                style={{ clipPath: 'inset(0 50% 0 0)' }}
              />
              {secondFlavor ? (
                <img
                  src={secondFlavor.imagem}
                  alt={`Metade ${secondFlavor.nome}`}
                  className="absolute inset-0 size-full object-contain"
                  style={{ clipPath: 'inset(0 0 0 50%)' }}
                />
              ) : (
                <div className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-center bg-charcoal/95 p-2 text-center text-[0.7rem] font-semibold leading-snug text-white">
                  A escolher
                </div>
              )}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-1/2 z-10 w-0.5 -translate-x-1/2 bg-cheese"
              />
            </div>

            <div className="grid w-full grid-cols-2 gap-3 text-center sm:text-left">
              <div>
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-secondary">
                  1ª metade
                </span>
                <p className="mt-1 font-display text-base font-extrabold leading-tight text-tomato-deep sm:text-lg">
                  {firstFlavor.nome}
                </p>
                <p className="mt-1 text-sm font-semibold text-charcoal">
                  {formatBRL(firstFlavor.preco)}
                </p>
              </div>
              <div>
                <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-secondary">
                  2ª metade
                </span>
                {secondFlavor ? (
                  <>
                    <p className="mt-1 font-display text-base font-extrabold leading-tight text-tomato-deep sm:text-lg">
                      {secondFlavor.nome}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-charcoal">
                      {formatBRL(secondFlavor.preco)}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm font-semibold leading-snug text-secondary">
                    Escolha um sabor na lista abaixo.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex min-h-12 items-center gap-2 rounded-full bg-cheese px-4 ring-1 ring-charcoal/15 focus-within:ring-2 focus-within:ring-tomato">
          <Search aria-hidden="true" className="size-4 shrink-0 text-secondary" />
          <input
            type="search"
            aria-label="Buscar sabor"
            placeholder="Buscar sabor..."
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full bg-transparent py-3 text-sm text-charcoal outline-none placeholder:text-secondary/80"
          />
        </div>

        <div
          role="tablist"
          aria-label="Faixas de sabores"
          className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'todos'}
            onClick={() => setActiveTab('todos')}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato',
              activeTab === 'todos'
                ? 'bg-tomato text-white'
                : 'bg-cheese text-charcoal/70 ring-1 ring-charcoal/10 hover:text-charcoal'
            )}
          >
            Todos
          </button>
          {categoryTabs.map((category) => (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={activeTab === category.id}
              onClick={() => setActiveTab(category.id)}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato',
                activeTab === category.id
                  ? 'bg-tomato text-white'
                  : 'bg-cheese text-charcoal/70 ring-1 ring-charcoal/10 hover:text-charcoal'
              )}
            >
              {category.label}
            </button>
          ))}
        </div>

        {visibleFlavors.length > 0 ? (
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {visibleFlavors.map((flavor) => {
              const comboTotal = halfAndHalfPrice(firstFlavor.preco, flavor.preco)
              const selected = secondFlavor?.codigo === flavor.codigo

              return (
                <li key={flavor.codigo} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={selected}
                    aria-label={`${flavor.nome}, ${formatBRL(comboTotal)}`}
                    onClick={() => setSecondFlavor(flavor)}
                    className={cn(
                      'flex min-h-[4.75rem] w-full min-w-0 items-center gap-2 rounded-2xl p-2 text-left ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none sm:gap-3 sm:p-2.5',
                      selected
                        ? 'bg-tomato/10 ring-2 ring-tomato'
                        : 'bg-cheese ring-charcoal/10 hover:bg-cream'
                    )}
                  >
                    <img
                      src={flavor.imagem}
                      alt=""
                      loading="lazy"
                      className="size-10 shrink-0 rounded-full object-contain sm:size-12"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-sm font-bold leading-tight text-charcoal">
                        {flavor.nome}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-secondary">
                        {flavor.categoriaNome}
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-charcoal">
                        {formatBRL(comboTotal)}
                      </span>
                    </span>
                    {selected && (
                      <Check aria-hidden="true" className="size-4 shrink-0 text-tomato" />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-6 rounded-2xl bg-cheese px-4 py-5 text-center text-sm text-secondary ring-1 ring-charcoal/10">
            Nenhum sabor encontrado.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-charcoal/10 bg-cheese/95 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <span className="block text-xs font-semibold text-secondary">Total</span>
          <strong className="font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal">
            {total === null ? '—' : formatBRL(total)}
          </strong>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <button
            type="button"
            disabled={!secondFlavor}
            onClick={() => onConfirm?.({ first: firstFlavor, second: secondFlavor })}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-tomato px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(225,29,20,0.24)] transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato disabled:cursor-not-allowed disabled:bg-charcoal/20 disabled:text-charcoal/60 disabled:shadow-none motion-reduce:transition-none"
          >
            {secondFlavor ? 'Adicionar ao pedido' : 'Escolha a outra metade'}
          </button>
          <button
            type="button"
            disabled={!secondFlavor}
            onClick={() =>
              onConfirm?.({ first: firstFlavor, second: secondFlavor }, { checkout: true })
            }
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-transparent px-5 py-3 text-sm font-bold text-tomato-deep ring-1 ring-tomato transition-colors hover:bg-tomato/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato disabled:cursor-not-allowed disabled:text-charcoal/40 disabled:ring-charcoal/15 motion-reduce:transition-none"
          >
            Adicionar e finalizar
          </button>
        </div>
      </div>
    </Modal>
  )
}
