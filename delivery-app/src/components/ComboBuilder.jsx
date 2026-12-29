import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { flavors, navCategories } from '../data/menu.js'
import { formatBRL } from '../lib/format.js'
import { cn } from '../lib/utils.js'
import Modal, { ModalCloseButton } from './Modal.jsx'

const normalizeText = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const categoryTabs = navCategories.filter((category) => category.kind !== 'filter')

const inputClass =
  'min-h-11 w-full rounded-xl border-0 bg-cream px-3 py-2.5 text-sm text-charcoal ring-1 ring-charcoal/15 placeholder:text-secondary/70 focus:outline-none focus:ring-2 focus:ring-tomato'

const blankSelection = () => ({ mode: 'whole', first: null, second: null, obs: '' })
const isComplete = (selection) =>
  Boolean(selection.first && (selection.mode === 'whole' || selection.second))

export default function ComboBuilder({ combo, onClose, onConfirm }) {
  const pizzaCount = combo.pizzas ?? 1
  const [activePizzaIndex, setActivePizzaIndex] = useState(0)
  const [selections, setSelections] = useState(() =>
    Array.from({ length: pizzaCount }, blankSelection)
  )
  const [activeTab, setActiveTab] = useState('todos')
  const [query, setQuery] = useState('')

  const selection = selections[activePizzaIndex]
  const activeComplete = isComplete(selection)
  const allComplete = selections.every(isComplete)
  const nextIncompleteIndex = selections.findIndex((item) => !isComplete(item))

  const tabCodes = useMemo(() => {
    if (activeTab === 'todos') return null
    const category = categoryTabs.find((item) => item.id === activeTab)
    return new Set(category?.flavorCodes || [])
  }, [activeTab])

  const visibleFlavors = useMemo(() => {
    const term = normalizeText(query.trim())
    return flavors.filter((flavor) => {
      if (tabCodes && !tabCodes.has(flavor.codigo)) return false
      if (!term) return true
      return [flavor.nome, flavor.descricao, flavor.codigo].some((value) =>
        normalizeText(value).includes(term)
      )
    })
  }, [query, tabCodes])

  const updateActiveSelection = (updater) => {
    setSelections((previous) =>
      previous.map((item, index) => (index === activePizzaIndex ? updater(item) : item))
    )
  }

  const setMode = (mode) => {
    updateActiveSelection((previous) => ({
      ...previous,
      mode,
      second: mode === 'half' ? previous.second : null
    }))
  }

  const selectFlavor = (flavor) => {
    updateActiveSelection((previous) => {
      if (previous.mode === 'whole') {
        return {
          ...previous,
          first: previous.first?.codigo === flavor.codigo ? null : flavor,
          second: null
        }
      }

      if (previous.first?.codigo === flavor.codigo) {
        return { ...previous, first: previous.second, second: null }
      }
      if (previous.second?.codigo === flavor.codigo) {
        return { ...previous, second: null }
      }
      if (!previous.first) {
        return { ...previous, first: flavor }
      }
      return { ...previous, second: flavor }
    })
  }

  const buttonLabel = allComplete
    ? 'Adicionar combo ao pedido'
    : activeComplete
      ? `Escolher Pizza ${nextIncompleteIndex + 1}`
      : selection.mode === 'half' && selection.first
        ? 'Escolha a outra metade'
        : 'Escolha os sabores'

  const handleAction = () => {
    if (allComplete) {
      onConfirm?.(
        selections.map((item) => ({
          first: item.first,
          second: item.mode === 'half' ? item.second : null,
          obs: item.obs.trim()
        }))
      )
      return
    }
    if (activeComplete && nextIncompleteIndex !== -1) {
      setActivePizzaIndex(nextIncompleteIndex)
    }
  }

  const summary = [
    `${pizzaCount} ${pizzaCount === 1 ? 'pizza grande' : 'pizzas grandes'}`,
    combo.bordaIncluida ? `Borda ${combo.bordaIncluida} inclusa` : null,
    combo.drink ? `${combo.drink} incluso` : null
  ]
    .filter(Boolean)
    .join(' • ')

  return (
    <Modal
      titleId="combo-builder-title"
      onClose={onClose}
      overlayClassName="items-center justify-center p-3 sm:p-6"
      panelClassName="max-h-[92dvh] w-full max-w-3xl overflow-hidden rounded-[1.75rem] shadow-[0_28px_80px_rgba(17,17,17,0.32)] sm:rounded-[2rem]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-charcoal/10 px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato-deep">
            Monte seu combo
          </p>
          <h2
            id="combo-builder-title"
            className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal sm:text-3xl"
          >
            {combo.nome}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-secondary">{summary}</p>
        </div>
        <ModalCloseButton label="Fechar montador de combo" onClick={onClose} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
        {pizzaCount > 1 && (
          <div
            role="tablist"
            aria-label="Pizzas do combo"
            className="grid grid-cols-2 gap-2"
          >
            {selections.map((item, index) => {
              const isActive = activePizzaIndex === index
              const flavorSummary = item.first
                ? item.second
                  ? `${item.first.nome} + ${item.second.nome}`
                  : item.first.nome
                : 'A escolher'

              return (
                <button
                  key={index}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Pizza ${index + 1}`}
                  onClick={() => setActivePizzaIndex(index)}
                  className={cn(
                    'min-h-11 min-w-0 rounded-2xl px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none',
                    isActive
                      ? 'bg-tomato text-white'
                      : 'bg-cheese text-charcoal ring-1 ring-charcoal/10 hover:bg-cream'
                  )}
                >
                  <span className="block text-sm font-bold">Pizza {index + 1}</span>
                  <span
                    className={cn(
                      'mt-0.5 block truncate text-xs',
                      isActive ? 'text-white/80' : 'text-secondary'
                    )}
                  >
                    {flavorSummary}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <div className="mt-4 rounded-[1.5rem] bg-cheese p-4 ring-1 ring-charcoal/10 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary">
                {pizzaCount > 1 ? `Pizza ${activePizzaIndex + 1}` : 'Sua pizza'}
              </p>
              <p className="mt-1 font-display text-lg font-extrabold tracking-[-0.02em] text-charcoal sm:text-xl">
                {selection.mode === 'whole' ? 'Inteira' : 'Meio a meio'}
              </p>
            </div>
            <div
              role="radiogroup"
              aria-label={`Tipo da Pizza ${activePizzaIndex + 1}`}
              className="inline-flex rounded-full bg-cream p-1 ring-1 ring-charcoal/10"
            >
              {[
                ['whole', 'Inteira'],
                ['half', 'Meio a meio']
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selection.mode === value}
                  onClick={() => setMode(value)}
                  className={cn(
                    'min-h-10 rounded-full px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none sm:px-4 sm:text-sm',
                    selection.mode === value
                      ? 'bg-tomato text-white'
                      : 'text-secondary hover:text-charcoal'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {selection.mode === 'half' ? (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                ['1ª metade', selection.first],
                ['2ª metade', selection.second]
              ].map(([label, flavor]) => (
                <div
                  key={label}
                  className="min-w-0 rounded-xl bg-cream p-3 ring-1 ring-charcoal/10"
                >
                  <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-secondary">
                    {label}
                  </span>
                  <p
                    className={cn(
                      'mt-1 break-words font-display text-sm font-bold leading-tight',
                      flavor ? 'text-tomato-deep' : 'text-secondary'
                    )}
                  >
                    {flavor ? flavor.nome : 'A escolher'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-cream p-3 ring-1 ring-charcoal/10">
              <span className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-secondary">
                Sabor
              </span>
              <p
                className={cn(
                  'mt-1 break-words font-display text-sm font-bold leading-tight',
                  selection.first ? 'text-tomato-deep' : 'text-secondary'
                )}
              >
                {selection.first ? selection.first.nome : 'Escolha 1 sabor abaixo'}
              </p>
            </div>
          )}

          <label className="mt-4 grid gap-1.5">
            <span className="text-xs font-semibold text-secondary">
              {`Observação da Pizza ${activePizzaIndex + 1} (opcional)`}
            </span>
            <input
              type="text"
              aria-label={`Observação da Pizza ${activePizzaIndex + 1}`}
              placeholder="Ex.: sem cebola, bem assada"
              value={selection.obs}
              onChange={(event) =>
                updateActiveSelection((previous) => ({ ...previous, obs: event.target.value }))
              }
              className={inputClass}
            />
          </label>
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
          <ul className="mt-3 grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:grid-cols-3">
            {visibleFlavors.map((flavor) => {
              const selected =
                selection.first?.codigo === flavor.codigo ||
                selection.second?.codigo === flavor.codigo

              return (
                <li key={flavor.codigo} className="min-w-0">
                  <button
                    type="button"
                    aria-label={flavor.nome}
                    aria-pressed={selected}
                    onClick={() => selectFlavor(flavor)}
                    className={cn(
                      'flex min-h-[4.25rem] w-full min-w-0 items-center gap-2 rounded-2xl p-2 text-left ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none sm:gap-3 sm:p-2.5',
                      selected
                        ? 'bg-tomato/10 ring-2 ring-tomato'
                        : 'bg-cheese ring-charcoal/10 hover:bg-cream'
                    )}
                  >
                    <img
                      src={flavor.imagem}
                      alt=""
                      loading="lazy"
                      className="size-10 shrink-0 rounded-full object-cover sm:size-12"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-sm font-bold leading-tight text-charcoal">
                        {flavor.nome}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-secondary">
                        {flavor.categoriaNome}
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
          <span className="block text-xs font-semibold text-secondary">Total do combo</span>
          <strong className="font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal">
            {formatBRL(combo.precoAtual)}
          </strong>
        </div>
        <button
          type="button"
          disabled={!activeComplete}
          onClick={handleAction}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-tomato px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(225,29,20,0.24)] transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato disabled:cursor-not-allowed disabled:bg-charcoal/20 disabled:text-charcoal/60 disabled:shadow-none motion-reduce:transition-none sm:w-auto"
        >
          {buttonLabel}
        </button>
      </div>
    </Modal>
  )
}
