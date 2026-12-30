import { store } from '../data/menu.js'
import { formatBRL } from './format.js'

export const PAYMENT_OPTIONS = ['Pix', 'Cartão na entrega', 'Dinheiro']
export const DELIVERY_FEE_NOTICE = '+ taxa de entrega, valor a consultar'

let nextItemId = 0

const roundCurrency = (value) => Math.round(Number(value || 0) * 100) / 100

export const halfAndHalfPrice = (firstPrice, secondPrice) =>
  roundCurrency(Math.max(Number(firstPrice || 0), Number(secondPrice || 0)))

const summarizeFlavor = (flavor) => ({
  codigo: flavor.codigo,
  nome: flavor.nome,
  categoriaNome: flavor.categoriaNome,
  preco: Number(flavor.preco || 0)
})

export function createCartItem({ first, second = null, borda = null, obs = '', id }) {
  const firstFlavor = summarizeFlavor(first)
  const secondFlavor = second ? summarizeFlavor(second) : null
  const basePrice = secondFlavor
    ? halfAndHalfPrice(firstFlavor.preco, secondFlavor.preco)
    : firstFlavor.preco
  const categoryLabel = secondFlavor
    ? secondFlavor.categoriaNome === firstFlavor.categoriaNome
      ? firstFlavor.categoriaNome
      : `${firstFlavor.categoriaNome} + ${secondFlavor.categoriaNome}`
    : firstFlavor.categoriaNome

  return {
    id: id ?? `item-${++nextItemId}`,
    qty: 1,
    firstFlavor,
    secondFlavor,
    categoryLabel,
    basePrice,
    borda: borda ? { nome: borda.nome, preco: Number(borda.preco || 0) } : null,
    obs: obs.trim()
  }
}

export function createComboCartItem({ combo, pizzas, id }) {
  return {
    id: id ?? `item-${++nextItemId}`,
    kind: 'combo',
    comboId: combo.id,
    comboNome: combo.nome,
    qty: 1,
    unitPrice: roundCurrency(combo.precoAtual),
    pizzas: pizzas.map((pizza) => ({
      firstFlavor: summarizeFlavor(pizza.first),
      secondFlavor: pizza.second ? summarizeFlavor(pizza.second) : null,
      obs: String(pizza.obs || '').trim()
    })),
    drink: combo.drink || null,
    bordaIncluida: combo.bordaIncluida || null,
    obs: ''
  }
}

export function itemLabel(item) {
  if (item.kind === 'combo') return item.comboNome
  return item.secondFlavor
    ? `Meio a meio: ${item.firstFlavor.nome} + ${item.secondFlavor.nome}`
    : item.firstFlavor.nome
}

export function pizzaSelectionLabel(pizza) {
  return pizza.secondFlavor
    ? `Meio a meio: ${pizza.firstFlavor.nome} + ${pizza.secondFlavor.nome}`
    : `${pizza.firstFlavor.nome} (inteira)`
}

export function itemUnitPrice(item) {
  if (item.kind === 'combo') return roundCurrency(item.unitPrice)
  return roundCurrency(Number(item.basePrice || 0) + Number(item.borda?.preco || 0))
}

export function itemTotal(item) {
  return roundCurrency(itemUnitPrice(item) * Number(item.qty || 0))
}

export function cartCount(cart) {
  return cart.reduce((total, item) => total + Number(item.qty || 0), 0)
}

export function cartTotal(cart) {
  return roundCurrency(cart.reduce((total, item) => total + itemTotal(item), 0))
}

export function buildOrderMessage(cart, customer) {
  const lines = [`*Pedido pelo site — ${store.nome}*`, '', '*Itens do pedido:*']

  cart.forEach((item, index) => {
    if (item.kind === 'combo') {
      lines.push(`${index + 1}. ${item.qty}x ${item.comboNome} — ${formatBRL(itemTotal(item))}`)
      item.pizzas.forEach((pizza, pizzaIndex) => {
        lines.push(`   • Pizza ${pizzaIndex + 1}: ${pizzaSelectionLabel(pizza)}`)
        if (pizza.obs?.trim()) {
          lines.push(`   • Obs. Pizza ${pizzaIndex + 1}: ${pizza.obs.trim()}`)
        }
      })
      if (item.bordaIncluida) {
        lines.push(`   • Borda: ${item.bordaIncluida} (incluída)`)
      }
      if (item.drink) {
        lines.push(`   • ${item.drink} (incluído)`)
      }
      if (item.obs?.trim()) {
        lines.push(`   • Obs.: ${item.obs.trim()}`)
      }
      return
    }

    lines.push(
      `${index + 1}. ${item.qty}x ${itemLabel(item)} — ${item.categoryLabel} — ${formatBRL(itemTotal(item))}`
    )
    if (item.borda?.nome) {
      lines.push(`   • Borda: ${item.borda.nome} (+${formatBRL(item.borda.preco)})`)
    }
    if (item.obs?.trim()) {
      lines.push(`   • Obs.: ${item.obs.trim()}`)
    }
  })

  lines.push('', `*Total:* ${formatBRL(cartTotal(cart))}`)
  if (customer.tipoEntrega !== 'retirada') {
    lines.push(DELIVERY_FEE_NOTICE)
  }
  lines.push('')
  lines.push(`*Cliente:* ${customer.nome.trim()}`)

  if (customer.tipoEntrega === 'retirada') {
    lines.push('*Entrega:* Retirada no balcão')
  } else {
    lines.push('*Entrega:* Entrega')
    lines.push(`*Endereço:* ${customer.endereco.trim()}`)
  }

  lines.push(`*Pagamento:* ${customer.pagamento}`)

  if (customer.obsGeral?.trim()) {
    lines.push(`*Observações:* ${customer.obsGeral.trim()}`)
  }

  return lines.join('\n')
}

export function buildWhatsAppUrl(message, phone = store.whatsapp) {
  const digits = String(phone || '').replace(/\D+/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function validateCheckout(customer) {
  const errors = {}

  if (!customer.nome?.trim()) {
    errors.nome = 'Informe seu nome.'
  }
  if (customer.tipoEntrega === 'entrega' && !customer.endereco?.trim()) {
    errors.endereco = 'Informe o endereço de entrega.'
  }
  if (!PAYMENT_OPTIONS.includes(customer.pagamento)) {
    errors.pagamento = 'Escolha a forma de pagamento.'
  }

  return errors
}
