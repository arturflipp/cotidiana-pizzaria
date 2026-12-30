import { describe, expect, it } from 'vitest'
import { combos, flavors, store } from '../data/menu.js'
import {
  buildOrderMessage,
  buildWhatsAppUrl,
  cartCount,
  cartTotal,
  createCartItem,
  createComboCartItem,
  itemLabel,
  itemTotal,
  itemUnitPrice,
  pizzaSelectionLabel,
  validateCheckout
} from './order.js'

const normalize = (value) => value.replace(/\u00a0/g, ' ')
const flavorByCode = new Map(flavors.map((flavor) => [flavor.codigo, flavor]))
const calabresa = flavorByCode.get('05')
const mussarela = flavorByCode.get('01')
const palmito = flavorByCode.get('15')

const catupiry = { nome: 'Catupiry', preco: 16 }

describe('itens do pedido', () => {
  it('cobra o preço cheio da categoria na pizza inteira', () => {
    const item = createCartItem({ id: 'inteira', first: calabresa })

    expect(item.basePrice).toBe(36)
    expect(itemUnitPrice(item)).toBe(36)
    expect(itemTotal(item)).toBe(36)
  })

  it('cobra o maior preço entre os dois sabores no meio a meio', () => {
    const item = createCartItem({ id: 'meio', first: mussarela, second: palmito })

    expect(mussarela.preco).toBe(50)
    expect(palmito.preco).toBe(60)
    expect(item.basePrice).toBe(60)
    expect(itemUnitPrice(item)).toBe(60)
    expect(item.categoryLabel).toBe('Tradizionale + Speciale')

    const marguerita = flavorByCode.get('03')
    const portuguesa = flavorByCode.get('10')
    const exemplo = createCartItem({ id: 'exemplo', first: marguerita, second: portuguesa })
    expect(exemplo.basePrice).toBe(60)
  })

  it('soma borda e quantidade no total do item e do carrinho', () => {
    const item = createCartItem({
      id: 'borda',
      first: calabresa,
      borda: catupiry,
      obs: '  sem cebola  '
    })
    const doubled = { ...item, qty: 2 }

    expect(item.obs).toBe('sem cebola')
    expect(itemUnitPrice(item)).toBe(52)
    expect(itemTotal(doubled)).toBe(104)
    expect(cartCount([doubled])).toBe(2)
    expect(cartTotal([doubled, createCartItem({ id: 'outra', first: mussarela })])).toBe(154)
  })
})

describe('itens de combo', () => {
  const casal = createComboCartItem({
    id: 'casal',
    combo: combos[1],
    pizzas: [{ first: calabresa, second: mussarela }]
  })
  const familia = createComboCartItem({
    id: 'familia',
    combo: combos[2],
    pizzas: [
      { first: mussarela, second: null },
      { first: calabresa, second: palmito }
    ]
  })

  it('usa o preço fixo do combo e multiplica pela quantidade', () => {
    expect(casal).toMatchObject({
      kind: 'combo',
      comboId: 'combo-casal',
      comboNome: 'Combo Casal',
      qty: 1,
      unitPrice: 54.9,
      drink: 'Refrigerante 2L'
    })
    expect(casal.pizzas[0].firstFlavor.nome).toBe('Calabresa')
    expect(casal.pizzas[0].secondFlavor.nome).toBe('Mussarela')
    expect(itemLabel(casal)).toBe('Combo Casal')
    expect(itemUnitPrice(casal)).toBe(54.9)
    expect(itemTotal(casal)).toBe(54.9)
    expect(itemTotal({ ...casal, qty: 2 })).toBe(109.8)
    expect(cartCount([{ ...casal, qty: 2 }, familia])).toBe(3)
    expect(cartTotal([casal, familia])).toBe(194.8)
  })

  it('descreve pizza inteira ou meio a meio', () => {
    expect(pizzaSelectionLabel(casal.pizzas[0])).toBe('Meio a meio: Calabresa + Mussarela')
    expect(pizzaSelectionLabel(familia.pizzas[0])).toBe('Mussarela (inteira)')
    expect(familia).toMatchObject({ bordaIncluida: 'Catupiry', unitPrice: 139.9 })
  })

  it('preserva a observação individual de cada pizza do combo e envia na mensagem', () => {
    const item = createComboCartItem({
      id: 'obs',
      combo: combos[2],
      pizzas: [
        { first: calabresa, second: null, obs: '  sem cebola  ' },
        { first: mussarela, second: palmito, obs: 'bem assada' }
      ]
    })
    const message = normalize(
      buildOrderMessage([item], {
        nome: 'Ana',
        tipoEntrega: 'retirada',
        endereco: '',
        pagamento: 'Pix'
      })
    )

    expect(item.pizzas[0].obs).toBe('sem cebola')
    expect(item.pizzas[1].obs).toBe('bem assada')
    expect(message).toContain('   • Pizza 1: Calabresa (inteira)\n   • Obs. Pizza 1: sem cebola')
    expect(message).toContain(
      '   • Pizza 2: Meio a meio: Mussarela + Palmito\n   • Obs. Pizza 2: bem assada'
    )
  })

  it('detalha combo com refrigerante, borda e sabores na mensagem', () => {
    const message = normalize(
      buildOrderMessage([{ ...casal, qty: 2 }, familia], {
        nome: 'Ana',
        tipoEntrega: 'retirada',
        endereco: '',
        pagamento: 'Pix'
      })
    )

    expect(message).toContain('2x Combo Casal — R$ 109,80')
    expect(message).toContain('   • Pizza 1: Meio a meio: Calabresa + Mussarela')
    expect(message).toContain('   • Refrigerante 2L (incluído)')
    expect(message).toContain('1x Combo Família — R$ 139,90')
    expect(message).toContain('   • Pizza 1: Mussarela (inteira)')
    expect(message).toContain('   • Pizza 2: Meio a meio: Calabresa + Palmito')
    expect(message).toContain('   • Borda: Catupiry (incluída)')
    expect(message).toContain('*Total:* R$ 249,70')
    expect(message).toContain('*Entrega:* Retirada no balcão')
  })
})

describe('mensagem e link do WhatsApp', () => {
  it('monta a mensagem completa com sabores, bordas, quantidade e dados do cliente', () => {
    const cart = [
      createCartItem({
        id: 'meio',
        first: mussarela,
        second: palmito,
        borda: catupiry,
        obs: 'bem assada'
      }),
      createCartItem({ id: 'inteira', first: calabresa })
    ]
    const message = normalize(
      buildOrderMessage(cart, {
        nome: 'Ana',
        tipoEntrega: 'entrega',
        endereco: 'Rua das Flores, 10',
        pagamento: 'Pix',
        obsGeral: 'Tocar o interfone'
      })
    )

    expect(message).toContain('*Pedido pelo site — Cotidiana Pizzaria Delivery*')
    expect(message).toContain('1x Meio a meio: Mussarela + Palmito')
    expect(message).toContain('Borda: Catupiry (+R$ 16,00)')
    expect(message).toContain('Obs.: bem assada')
    expect(message).toContain('1x Calabresa')
    expect(message).toContain('*Total:* R$ 112,00\n+ taxa de entrega, valor a consultar')
    expect(message).toContain('*Cliente:* Ana')
    expect(message).toContain('*Entrega:* Entrega')
    expect(message).toContain('*Endereço:* Rua das Flores, 10')
    expect(message).toContain('*Pagamento:* Pix')
    expect(message).toContain('*Observações:* Tocar o interfone')
  })

  it('usa a retirada no balcão sem endereço e multiplica a quantidade', () => {
    const item = { ...createCartItem({ id: 'unica', first: calabresa }), qty: 2 }
    const message = normalize(
      buildOrderMessage([item], {
        nome: 'Bia',
        tipoEntrega: 'retirada',
        endereco: 'Não deve aparecer',
        pagamento: 'Dinheiro'
      })
    )

    expect(message).toContain('2x Calabresa')
    expect(message).toContain('*Total:* R$ 72,00')
    expect(message).not.toContain('taxa de entrega')
    expect(message).toContain('*Entrega:* Retirada no balcão')
    expect(message).not.toContain('*Endereço:*')
    expect(message).toContain('*Pagamento:* Dinheiro')
  })

  it('gera o link do WhatsApp oficial com a mensagem codificada', () => {
    const message = 'Pedido com acento & quebra de linha'
    const url = buildWhatsAppUrl(message, store.whatsapp)

    expect(store.whatsapp).toBe('5561986510306')
    expect(url).toBe(
      `https://wa.me/5561986510306?text=${encodeURIComponent(message)}`
    )
  })
})

describe('validação da finalização', () => {
  it('exige nome, endereço na entrega e pagamento', () => {
    expect(
      validateCheckout({ nome: ' ', tipoEntrega: 'entrega', endereco: '', pagamento: '' })
    ).toEqual({
      nome: 'Informe seu nome.',
      endereco: 'Informe o endereço de entrega.',
      pagamento: 'Escolha a forma de pagamento.'
    })
  })

  it('aceita retirada sem endereço', () => {
    expect(
      validateCheckout({
        nome: 'Ana',
        tipoEntrega: 'retirada',
        endereco: '',
        pagamento: 'Pix'
      })
    ).toEqual({})
  })
})
