import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import { deliveryApps } from '../data/menu.js'

const normalize = (value) => value.replace(/\u00a0/g, ' ')
const originalScrollIntoView = Element.prototype.scrollIntoView

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.open = vi.fn()
})

afterEach(() => {
  Element.prototype.scrollIntoView = originalScrollIntoView
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const cardFor = (name) => screen.getByRole('heading', { level: 4, name }).closest('li')

describe('pedido pelo cardápio', () => {
  it('pede inteira direto, edita no pedido e envia o resumo pelo WhatsApp', async () => {
    const user = userEvent.setup()
    render(<App />)

    const calabresa = cardFor('Calabresa')
    expect(screen.queryByRole('button', { name: /ver pedido/i })).not.toBeInTheDocument()

    await user.click(within(calabresa).getByRole('button', { name: /pedir inteira/i }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const bar = screen.getByRole('button', { name: /ver pedido/i })
    expect(normalize(bar.textContent)).toContain('1 item')
    expect(normalize(bar.textContent)).toContain('R$ 36,00')

    await user.click(bar)
    const dialog = screen.getByRole('dialog', { name: 'Seu pedido' })
    expect(normalize(dialog.textContent)).toContain('Calabresa')
    expect(normalize(dialog.textContent)).toContain('R$ 36,00')

    await user.selectOptions(within(dialog).getByLabelText('Borda de Calabresa'), 'Catupiry')
    expect(normalize(dialog.textContent)).toContain('R$ 52,00')

    await user.type(within(dialog).getByLabelText('Observação de Calabresa'), 'Sem cebola')
    await user.click(
      within(dialog).getByRole('button', { name: 'Aumentar quantidade de Calabresa' })
    )
    expect(normalize(dialog.textContent)).toContain('R$ 104,00')

    const submit = within(dialog).getByRole('button', { name: 'Enviar pedido no WhatsApp' })
    await user.click(submit)
    expect(window.open).not.toHaveBeenCalled()
    expect(within(dialog).getByText('Informe seu nome.')).toBeInTheDocument()
    expect(within(dialog).getByText('Informe o endereço de entrega.')).toBeInTheDocument()
    expect(
      within(dialog).getByText(
        'Nome e endereço de entrega são obrigatórios para enviar pelo WhatsApp.'
      )
    ).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Nome'), 'Ana')
    await user.click(submit)
    expect(window.open).not.toHaveBeenCalled()
    expect(within(dialog).queryByText('Informe seu nome.')).not.toBeInTheDocument()
    expect(within(dialog).getByText('Informe o endereço de entrega.')).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Endereço de entrega'), 'Rua das Flores, 10')
    await user.click(within(dialog).getByLabelText('Cartão na entrega'))
    await user.type(within(dialog).getByLabelText('Observações do pedido'), 'Tocar o interfone')
    await user.click(submit)

    expect(window.open).toHaveBeenCalledTimes(1)
    const [url, target] = window.open.mock.calls[0]
    expect(url).toMatch(/^https:\/\/wa\.me\/5561986510306\?text=/)
    const message = normalize(decodeURIComponent(url.split('?text=')[1]))
    expect(message).toContain('*Pedido pelo site — Cotidiana Pizzaria Delivery*')
    expect(message).toContain('2x Calabresa')
    expect(message).toContain('Borda: Catupiry (+R$ 16,00)')
    expect(message).toContain('Obs.: Sem cebola')
    expect(message).toContain('*Total:* R$ 104,00\n+ taxa de entrega, valor a consultar')
    expect(message).toContain('*Cliente:* Ana')
    expect(message).toContain('*Endereço:* Rua das Flores, 10')
    expect(message).toContain('*Pagamento:* Cartão na entrega')
    expect(message).toContain('*Observações:* Tocar o interfone')
    expect(target).toBe('_blank')
  })

  it('monta meio a meio com abas, busca, preço calculado e adiciona ao pedido', async () => {
    const user = userEvent.setup()
    render(<App />)

    const calabresa = cardFor('Calabresa')
    await user.click(within(calabresa).getByRole('button', { name: /meio a meio/i }))

    const dialog = screen.getByRole('dialog', { name: 'Meio a meio' })
    expect(within(dialog).getByRole('button', { name: 'Escolha a outra metade' })).toBeDisabled()
    expect(within(dialog).getByRole('tab', { name: 'Todos' })).toHaveAttribute(
      'aria-selected',
      'true'
    )

    await user.click(within(dialog).getByRole('tab', { name: 'Especiais' }))
    expect(within(dialog).getByRole('button', { name: /Palmito,/ })).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Marguerita/ })).not.toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Buscar sabor'), 'palmito')
    expect(within(dialog).queryByRole('button', { name: /Bacon,/ })).not.toBeInTheDocument()
    const palmito = within(dialog).getByRole('button', { name: /Palmito,/ })
    expect(normalize(palmito.textContent)).toContain('R$ 60,00')

    await user.click(palmito)

    const confirm = within(dialog).getByRole('button', { name: 'Adicionar ao pedido' })
    expect(confirm).toBeEnabled()
    expect(normalize(dialog.textContent)).toContain('R$ 60,00')

    await user.click(confirm)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const bar = screen.getByRole('button', { name: /ver pedido/i })
    expect(normalize(bar.textContent)).toContain('1 item')
    expect(normalize(bar.textContent)).toContain('R$ 60,00')

    await user.click(bar)
    const order = screen.getByRole('dialog', { name: 'Seu pedido' })
    expect(order.textContent).toContain('Meio a meio: Calabresa + Palmito')
    expect(order.textContent).toContain('Promocional (tam. grande) + Speciale')
  })

  it('adiciona meio a meio e abre direto o checkout', async () => {
    const user = userEvent.setup()
    render(<App />)

    const calabresa = cardFor('Calabresa')
    await user.click(within(calabresa).getByRole('button', { name: /meio a meio/i }))
    const builder = screen.getByRole('dialog', { name: 'Meio a meio' })
    await user.click(within(builder).getByRole('tab', { name: 'Especiais' }))
    await user.click(within(builder).getByRole('button', { name: /Palmito,/ }))
    await user.click(within(builder).getByRole('button', { name: 'Adicionar e finalizar' }))

    const order = screen.getByRole('dialog', { name: 'Seu pedido' })
    expect(normalize(order.textContent)).toContain('Meio a meio: Calabresa + Palmito')
    expect(normalize(order.textContent)).toContain('R$ 60,00')
    expect(within(order).getByText('Finalizar pedido')).toBeInTheDocument()
  })

  it('fecha o montador com Escape e permite remover o item do pedido', async () => {
    const user = userEvent.setup()
    render(<App />)

    const calabresa = cardFor('Calabresa')
    await user.click(within(calabresa).getByRole('button', { name: /meio a meio/i }))
    expect(screen.getByRole('dialog', { name: 'Meio a meio' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(within(calabresa).getByRole('button', { name: /pedir inteira/i }))
    await user.click(screen.getByRole('button', { name: /ver pedido/i }))
    const dialog = screen.getByRole('dialog', { name: 'Seu pedido' })

    await user.click(within(dialog).getByRole('button', { name: 'Remover Calabresa' }))

    expect(screen.queryByRole('button', { name: /ver pedido/i })).not.toBeInTheDocument()
    expect(within(dialog).getByText('Seu pedido está vazio.')).toBeInTheDocument()
    for (const app of deliveryApps) {
      expect(within(dialog).getByRole('link', { name: `Pedir pelo ${app.nome}` })).toHaveAttribute(
        'href',
        app.url
      )
    }
  })

  it('oferece pedir pelo iFood ou 99 também com itens no pedido', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(within(cardFor('Calabresa')).getByRole('button', { name: /pedir inteira/i }))
    await user.click(screen.getByRole('button', { name: /ver pedido/i }))
    const dialog = screen.getByRole('dialog', { name: 'Seu pedido' })

    for (const app of deliveryApps) {
      const link = within(dialog).getByRole('link', { name: `Pedir pelo ${app.nome}` })
      expect(link).toHaveAttribute('href', app.url)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noreferrer')
      expect(link.querySelector('img')).toHaveAttribute('src', app.icon)
    }
  })

  it('adiciona a Pizza do Dia direto ao pedido', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Pedir combo: Pizza do Dia' }))

    const bar = screen.getByRole('button', { name: /ver pedido/i })
    expect(normalize(bar.textContent)).toContain('1 item')
    expect(normalize(bar.textContent)).toContain('R$ 36,00')

    await user.click(bar)
    const order = screen.getByRole('dialog', { name: 'Seu pedido' })
    expect(normalize(order.textContent)).toContain('Calabresa')
    expect(normalize(order.textContent)).toContain('R$ 36,00')
  })

  it('pede Combo Casal meio a meio com refrigerante incluso e multiplica a quantidade', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Pedir combo: Combo Casal' }))
    const builder = screen.getByRole('dialog', { name: 'Combo Casal' })
    await user.click(within(builder).getByRole('radio', { name: 'Meio a meio' }))
    await user.click(within(builder).getByRole('button', { name: 'Calabresa' }))
    await user.click(within(builder).getByRole('button', { name: 'Palmito' }))
    await user.click(within(builder).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const bar = screen.getByRole('button', { name: /ver pedido/i })
    expect(normalize(bar.textContent)).toContain('R$ 54,90')

    await user.click(bar)
    const order = screen.getByRole('dialog', { name: 'Seu pedido' })
    expect(normalize(order.textContent)).toContain('Combo com refrigerante incluso')
    expect(normalize(order.textContent)).toContain('Pizza 1')
    expect(normalize(order.textContent)).toContain('Meio a meio: Calabresa + Palmito')
    expect(normalize(order.textContent)).toContain('Refrigerante 2L (incluído)')
    expect(normalize(order.textContent)).toContain('R$ 54,90')

    await user.click(
      within(order).getByRole('button', { name: 'Aumentar quantidade de Combo Casal' })
    )
    expect(normalize(order.textContent)).toContain('R$ 109,80')
  })

  it('mostra a taxa de entrega a consultar e oculta na retirada', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(within(cardFor('Calabresa')).getByRole('button', { name: /pedir inteira/i }))
    await user.click(screen.getByRole('button', { name: /ver pedido/i }))

    const dialog = screen.getByRole('dialog', { name: 'Seu pedido' })
    expect(within(dialog).getByText('+ taxa de entrega, valor a consultar')).toBeInTheDocument()

    await user.click(within(dialog).getByLabelText('Retirada'))
    expect(
      within(dialog).queryByText('+ taxa de entrega, valor a consultar')
    ).not.toBeInTheDocument()

    await user.click(within(dialog).getByLabelText('Entrega'))
    expect(within(dialog).getByText('+ taxa de entrega, valor a consultar')).toBeInTheDocument()
  })

  it('mantém os dados do formulário ao fechar e reabrir o pedido', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(within(cardFor('Calabresa')).getByRole('button', { name: /pedir inteira/i }))
    await user.click(screen.getByRole('button', { name: /ver pedido/i }))
    let dialog = screen.getByRole('dialog', { name: 'Seu pedido' })

    await user.type(within(dialog).getByLabelText('Nome'), 'Ana')
    await user.type(within(dialog).getByLabelText('Endereço de entrega'), 'Rua das Flores, 10')
    await user.click(within(dialog).getByLabelText('Cartão na entrega'))
    await user.click(within(dialog).getByLabelText('Retirada'))
    await user.type(within(dialog).getByLabelText('Observações do pedido'), 'Tocar o interfone')

    await user.click(within(dialog).getByRole('button', { name: 'Fechar pedido' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /ver pedido/i }))
    dialog = screen.getByRole('dialog', { name: 'Seu pedido' })

    expect(within(dialog).getByLabelText('Nome')).toHaveValue('Ana')
    expect(within(dialog).getByLabelText('Retirada')).toBeChecked()
    expect(within(dialog).getByLabelText('Cartão na entrega')).toBeChecked()
    expect(within(dialog).getByLabelText('Observações do pedido')).toHaveValue('Tocar o interfone')

    await user.click(within(dialog).getByLabelText('Entrega'))
    expect(within(dialog).getByLabelText('Endereço de entrega')).toHaveValue('Rua das Flores, 10')
  })

  it('leva a observação de cada pizza do combo do montador para o pedido', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Pedir combo: Combo Família' }))
    const builder = screen.getByRole('dialog', { name: 'Combo Família' })
    await user.click(within(builder).getByRole('button', { name: 'Calabresa' }))
    await user.type(within(builder).getByLabelText('Observação da Pizza 1'), 'Sem cebola')
    await user.click(within(builder).getByRole('button', { name: 'Escolher Pizza 2' }))
    await user.click(within(builder).getByRole('button', { name: 'Mussarela' }))
    await user.type(within(builder).getByLabelText('Observação da Pizza 2'), 'Bem assada')
    await user.click(within(builder).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    await user.click(screen.getByRole('button', { name: /ver pedido/i }))
    const order = screen.getByRole('dialog', { name: 'Seu pedido' })
    const pizza1 = within(order).getByLabelText('Observação da Pizza 1 de Combo Família')
    const pizza2 = within(order).getByLabelText('Observação da Pizza 2 de Combo Família')

    expect(pizza1).toHaveValue('Sem cebola')
    expect(pizza2).toHaveValue('Bem assada')

    await user.clear(pizza1)
    await user.type(pizza1, 'Pouca cebola')
    await user.clear(pizza2)
    await user.type(pizza2, 'Sem orégano')

    expect(pizza1).toHaveValue('Pouca cebola')
    expect(pizza2).toHaveValue('Sem orégano')
  })

  it('pede Combo Família com duas pizzas, borda e refrigerante', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Pedir combo: Combo Família' }))
    const builder = screen.getByRole('dialog', { name: 'Combo Família' })
    await user.click(within(builder).getByRole('button', { name: 'Calabresa' }))
    await user.click(within(builder).getByRole('button', { name: 'Escolher Pizza 2' }))
    await user.click(within(builder).getByRole('radio', { name: 'Meio a meio' }))
    await user.click(within(builder).getByRole('button', { name: 'Mussarela' }))
    await user.click(within(builder).getByRole('button', { name: 'Palmito' }))
    await user.click(within(builder).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    await user.click(screen.getByRole('button', { name: /ver pedido/i }))
    const order = screen.getByRole('dialog', { name: 'Seu pedido' })
    const content = normalize(order.textContent)
    expect(content).toContain('Combo com refrigerante incluso')
    expect(content).toContain('Pizza 1')
    expect(content).toContain('Calabresa (inteira)')
    expect(content).toContain('Pizza 2')
    expect(content).toContain('Meio a meio: Mussarela + Palmito')
    expect(content).toContain('Borda Catupiry (incluída)')
    expect(content).toContain('Refrigerante 2L (incluído)')
    expect(content).toContain('R$ 139,90')
  })
})
