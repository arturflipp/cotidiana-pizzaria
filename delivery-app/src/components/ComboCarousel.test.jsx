import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { combos } from '../data/menu.js'
import ComboCarousel from './ComboCarousel.jsx'

const normalize = (value) => value.replace(/\u00a0/g, ' ')

describe('ComboCarousel', () => {
  it('apresenta três combos oficiais com preços e botões de pedido', () => {
    const onOrderCombo = vi.fn()
    render(<ComboCarousel onOrderCombo={onOrderCombo} />)

    expect(screen.getByRole('heading', { name: 'Combos e destaques' })).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Combos e destaques' })
    expect(list).toHaveClass('overflow-x-auto', 'snap-x')

    const cards = within(list).getAllByRole('listitem')
    expect(cards).toHaveLength(3)
    const [pizza, casal, familia] = cards.map((card) => normalize(card.textContent))
    expect(pizza).toContain('Pizza do Dia')
    expect(pizza).toContain('R$ 36,00')
    expect(pizza).not.toContain('De R$')
    expect(casal).toContain('Combo Casal')
    expect(casal).toContain('De R$ 64,90')
    expect(casal).toContain('R$ 54,90')
    expect(familia).toContain('Combo Família')
    expect(familia).toContain('De R$ 156,90')
    expect(familia).toContain('R$ 139,90')

    expect(screen.queryByText('Exemplo')).not.toBeInTheDocument()
    expect(screen.queryByText(/exemplos de prévia/i)).not.toBeInTheDocument()
    expect(screen.getByText('Deslize para ver os combos')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Os combos Casal e Família já incluem refrigerante 2L; o Combo Família inclui borda Catupiry.'
      )
    ).toBeInTheDocument()

    const buttons = within(list).getAllByRole('button')
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(
      combos.map((combo) => `Pedir combo: ${combo.nome}`)
    )
  })

  it('permite arrastar os combos com o toque', () => {
    render(<ComboCarousel />)
    const list = screen.getByRole('list', { name: 'Combos e destaques' })
    let scrollLeft = 0
    Object.defineProperty(list, 'scrollLeft', {
      configurable: true,
      get: () => scrollLeft,
      set: (value) => {
        scrollLeft = value
      }
    })
    list.scrollTo = vi.fn()

    fireEvent.pointerDown(list, {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 250,
      clientY: 20,
      button: 0
    })
    fireEvent.pointerMove(list, {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 150,
      clientY: 20
    })

    expect(scrollLeft).toBe(100)

    fireEvent.pointerUp(list, {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 150,
      clientY: 20
    })
  })

  it('avisa qual combo o usuário quer pedir', async () => {
    const user = userEvent.setup()
    const onOrderCombo = vi.fn()
    render(<ComboCarousel onOrderCombo={onOrderCombo} />)

    await user.click(screen.getByRole('button', { name: 'Pedir combo: Combo Casal' }))

    expect(onOrderCombo).toHaveBeenCalledWith(combos[1])
  })
})
