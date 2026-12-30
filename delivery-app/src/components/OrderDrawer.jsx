import { MessageCircle, Minus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { borders, store } from '../data/menu.js'
import { formatBRL } from '../lib/format.js'
import {
  DELIVERY_FEE_NOTICE,
  PAYMENT_OPTIONS,
  buildOrderMessage,
  buildWhatsAppUrl,
  cartCount,
  cartTotal,
  itemLabel,
  itemTotal,
  itemUnitPrice,
  pizzaSelectionLabel,
  validateCheckout
} from '../lib/order.js'
import { cn } from '../lib/utils.js'
import Modal, { ModalCloseButton } from './Modal.jsx'
import OrderApps from './OrderApps.jsx'

const inputClass =
  'min-h-11 w-full rounded-xl border-0 bg-cheese px-3 py-2.5 text-sm text-charcoal ring-1 ring-charcoal/15 placeholder:text-secondary/70 focus:outline-none focus:ring-2 focus:ring-tomato'

const choiceClass = (selected) =>
  cn(
    'flex min-h-11 cursor-pointer items-center justify-center rounded-xl px-3 py-2 text-center text-sm font-semibold transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-tomato motion-reduce:transition-none',
    selected
      ? 'bg-tomato/10 text-tomato-deep ring-2 ring-tomato'
      : 'bg-cheese text-charcoal ring-1 ring-charcoal/15 hover:bg-cream'
  )

export default function OrderDrawer({ cart, onClose, onChangeQty, onRemove, onUpdateItem }) {
  const [customer, setCustomer] = useState({
    nome: '',
    tipoEntrega: 'entrega',
    endereco: '',
    pagamento: 'Pix',
    obsGeral: ''
  })
  const [errors, setErrors] = useState({})

  const updateCustomer = (patch) => {
    setCustomer((previous) => ({ ...previous, ...patch }))
    setErrors((previous) => {
      const next = { ...previous }
      for (const key of Object.keys(patch)) delete next[key]
      if (patch.tipoEntrega === 'retirada') delete next.endereco
      return next
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = validateCheckout(customer)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.nome) document.getElementById('customer-name')?.focus()
      else if (nextErrors.endereco) document.getElementById('customer-address')?.focus()
      return
    }

    const message = buildOrderMessage(cart, customer)
    const url = buildWhatsAppUrl(message, store.whatsapp)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const count = cartCount(cart)
  const itemCountLabel = count === 1 ? '1 item' : `${count} itens`

  return (
    <Modal
      titleId="order-title"
      onClose={onClose}
      overlayClassName="justify-end"
      panelClassName="h-[100dvh] w-full shadow-[-24px_0_60px_rgba(17,17,17,0.24)] sm:max-w-xl sm:rounded-l-[2rem]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-charcoal/10 px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato-deep">
            Revise e finalize
          </p>
          <h2
            id="order-title"
            className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal sm:text-3xl"
          >
            Seu pedido
          </h2>
          <p className="mt-1 text-sm text-secondary">{itemCountLabel}</p>
        </div>
        <ModalCloseButton label="Fechar pedido" onClick={onClose} />
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-1 flex-col items-start gap-4 px-4 py-6 sm:px-6">
          <p className="text-base text-secondary">Seu pedido está vazio.</p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-tomato px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
          >
            Voltar ao cardápio
          </button>
          <OrderApps layout="row" className="mt-2 w-full" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-8 overflow-y-auto px-4 py-5 sm:px-6">
            <ul aria-label="Itens do pedido" className="grid gap-3">
              {cart.map((item) => {
                const label = itemLabel(item)

                return (
                  <li
                    key={item.id}
                    className="rounded-[1.5rem] bg-cheese p-4 ring-1 ring-charcoal/10"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-bold leading-tight tracking-[-0.02em] text-charcoal">
                          {label}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-secondary">
                          {item.kind === 'combo'
                            ? 'Combo com refrigerante incluso'
                            : item.categoryLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remover ${label}`}
                        onClick={() => onRemove(item.id)}
                        className="grid size-11 shrink-0 place-items-center rounded-full bg-cream text-tomato-deep ring-1 ring-charcoal/10 transition-colors hover:bg-tomato/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>

                    {item.kind === 'combo' ? (
                      <div className="mt-4 rounded-xl bg-cream p-3 ring-1 ring-charcoal/10">
                        <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-tomato-deep">
                          Itens inclusos
                        </p>
                        <ul className="mt-2 space-y-3 text-sm text-charcoal">
                          {item.pizzas.map((pizza, index) => (
                            <li key={index}>
                              <div className="flex flex-wrap gap-x-1.5 leading-snug">
                                <span className="font-semibold">Pizza {index + 1}</span>
                                <span className="text-secondary">{pizzaSelectionLabel(pizza)}</span>
                              </div>
                              <label className="mt-2 grid gap-1 text-xs font-semibold text-secondary">
                                <span>{`Observação da Pizza ${index + 1}`}</span>
                                <input
                                  type="text"
                                  aria-label={`Observação da Pizza ${index + 1} de ${item.comboNome}`}
                                  placeholder="Ex.: sem cebola, bem assada"
                                  value={pizza.obs || ''}
                                  onChange={(event) =>
                                    onUpdateItem(item.id, {
                                      pizzas: item.pizzas.map((pizzaItem, pizzaIndex) =>
                                        pizzaIndex === index
                                          ? { ...pizzaItem, obs: event.target.value }
                                          : pizzaItem
                                      )
                                    })
                                  }
                                  className={inputClass}
                                />
                              </label>
                            </li>
                          ))}
                        </ul>
                        {item.bordaIncluida && (
                          <p className="mt-2 text-sm text-secondary">
                            Borda {item.bordaIncluida} (incluída)
                          </p>
                        )}
                        {item.drink && (
                          <p className="mt-1 text-sm text-secondary">{item.drink} (incluído)</p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <label className="grid gap-1.5 text-xs font-semibold text-secondary">
                          <span>Borda</span>
                          <select
                            aria-label={`Borda de ${label}`}
                            value={item.borda?.nome || ''}
                            onChange={(event) => {
                              const border =
                                borders.find((option) => option.nome === event.target.value) ||
                                null
                              onUpdateItem(item.id, { borda: border })
                            }}
                            className={inputClass}
                          >
                            <option value="">Sem borda</option>
                            {borders.map((border) => (
                              <option key={border.nome} value={border.nome}>
                                {`${border.nome} (+${formatBRL(border.preco)})`}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="grid gap-1.5 text-xs font-semibold text-secondary">
                          <span>Observação da pizza</span>
                          <input
                            type="text"
                            aria-label={`Observação de ${label}`}
                            placeholder="Ex.: sem cebola, bem assada"
                            value={item.obs || ''}
                            onChange={(event) =>
                              onUpdateItem(item.id, { obs: event.target.value })
                            }
                            className={inputClass}
                          />
                        </label>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-full bg-cream p-1 ring-1 ring-charcoal/10">
                        <button
                          type="button"
                          aria-label={`Diminuir quantidade de ${label}`}
                          disabled={item.qty <= 1}
                          onClick={() => onChangeQty(item.id, -1)}
                          className="grid size-10 place-items-center rounded-full text-charcoal transition-colors hover:bg-cheese focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
                        >
                          <Minus aria-hidden="true" className="size-4" />
                        </button>
                        <span
                          aria-label={`Quantidade de ${label}`}
                          className="min-w-9 text-center text-sm font-bold text-charcoal"
                        >
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar quantidade de ${label}`}
                          onClick={() => onChangeQty(item.id, 1)}
                          className="grid size-10 place-items-center rounded-full text-charcoal transition-colors hover:bg-cheese focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none"
                        >
                          <Plus aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-secondary">
                          {formatBRL(itemUnitPrice(item))} cada
                        </p>
                        <p className="font-display text-lg font-extrabold tracking-[-0.02em] text-charcoal">
                          {formatBRL(itemTotal(item))}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <OrderApps layout="row" />

            <section aria-labelledby="checkout-title" className="space-y-5">
              <div>
                <h3
                  id="checkout-title"
                  className="font-display text-xl font-extrabold tracking-[-0.025em] text-charcoal"
                >
                  Finalizar pedido
                </h3>
                <p className="mt-1 text-sm text-secondary">
                  {customer.tipoEntrega === 'entrega'
                    ? 'Nome e endereço de entrega são obrigatórios para enviar pelo WhatsApp.'
                    : 'Informe seu nome para enviar pelo WhatsApp.'}
                </p>
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="customer-name" className="text-xs font-semibold text-secondary">
                  Nome
                </label>
                <input
                  id="customer-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Seu nome"
                  required
                  aria-required="true"
                  value={customer.nome}
                  aria-invalid={Boolean(errors.nome)}
                  aria-describedby={errors.nome ? 'customer-name-error' : undefined}
                  onChange={(event) => updateCustomer({ nome: event.target.value })}
                  className={inputClass}
                />
                {errors.nome && (
                  <p
                    id="customer-name-error"
                    role="alert"
                    className="text-xs font-semibold text-tomato"
                  >
                    {errors.nome}
                  </p>
                )}
              </div>

              <fieldset>
                <legend className="text-xs font-semibold text-secondary">
                  Como quer receber?
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[
                    ['entrega', 'Entrega'],
                    ['retirada', 'Retirada']
                  ].map(([value, label]) => (
                    <label key={value} className={choiceClass(customer.tipoEntrega === value)}>
                      <input
                        type="radio"
                        name="tipoEntrega"
                        value={value}
                        checked={customer.tipoEntrega === value}
                        onChange={() => updateCustomer({ tipoEntrega: value })}
                        className="sr-only"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              {customer.tipoEntrega === 'entrega' && (
                <div className="grid gap-1.5">
                  <label htmlFor="customer-address" className="text-xs font-semibold text-secondary">
                    Endereço de entrega
                  </label>
                  <input
                    id="customer-address"
                    type="text"
                    autoComplete="street-address"
                    placeholder="Rua, número, bairro e complemento"
                    required
                    aria-required="true"
                    value={customer.endereco}
                    aria-invalid={Boolean(errors.endereco)}
                    aria-describedby={errors.endereco ? 'customer-address-error' : undefined}
                    onChange={(event) => updateCustomer({ endereco: event.target.value })}
                    className={inputClass}
                  />
                  {errors.endereco && (
                    <p
                      id="customer-address-error"
                      role="alert"
                      className="text-xs font-semibold text-tomato"
                    >
                      {errors.endereco}
                    </p>
                  )}
                </div>
              )}

              <fieldset>
                <legend className="text-xs font-semibold text-secondary">
                  Forma de pagamento
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {PAYMENT_OPTIONS.map((option) => (
                    <label key={option} className={choiceClass(customer.pagamento === option)}>
                      <input
                        type="radio"
                        name="pagamento"
                        value={option}
                        checked={customer.pagamento === option}
                        onChange={() => updateCustomer({ pagamento: option })}
                        className="sr-only"
                      />
                      {option}
                    </label>
                  ))}
                </div>
                {errors.pagamento && (
                  <p role="alert" className="mt-1.5 text-xs font-semibold text-tomato">
                    {errors.pagamento}
                  </p>
                )}
              </fieldset>

              <div className="grid gap-1.5">
                <label htmlFor="order-notes" className="text-xs font-semibold text-secondary">
                  Observações do pedido
                </label>
                <textarea
                  id="order-notes"
                  rows="2"
                  placeholder="Alguma orientação para a entrega ou para a pizzaria?"
                  value={customer.obsGeral}
                  onChange={(event) => updateCustomer({ obsGeral: event.target.value })}
                  className={cn(inputClass, 'min-h-20 resize-y')}
                />
              </div>
            </section>
          </div>

          <div className="border-t border-charcoal/10 bg-cheese/95 px-4 py-4 sm:px-6 sm:py-5">
            <div className="mb-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-semibold text-secondary">Total</span>
                <strong className="font-display text-2xl font-extrabold tracking-[-0.03em] text-charcoal">
                  {formatBRL(cartTotal(cart))}
                </strong>
              </div>
              {customer.tipoEntrega === 'entrega' && (
                <p className="mt-1 text-right text-xs font-semibold text-secondary">
                  {DELIVERY_FEE_NOTICE}
                </p>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-tomato px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(225,29,20,0.24)] transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              Enviar pedido no WhatsApp
            </button>
            <p className="mt-2 text-center text-xs leading-relaxed text-secondary">
              O WhatsApp abre com o pedido pronto para você enviar.
            </p>
          </div>
        </form>
      )}
    </Modal>
  )
}
