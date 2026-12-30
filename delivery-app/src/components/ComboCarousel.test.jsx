import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { combos } from '../data/menu.js'
import ComboCarousel from './ComboCarousel.jsx'

const normalize = (value) => value.replace(/\u00a0/g, ' ')

function setupCarouselGeometry(list) {
  let scrollLeft = 0
  Object.defineProperty(list, 'scrollLeft', {
    configurable: true,
    get: () => scrollLeft,
    set: (value) => {
      scrollLeft = value
    }
  })
  Object.defineProperty(list, 'clientWidth', { configurable: true, value: 390 })
  Object.defineProperty(list, 'scrollWidth', { configurable: true, value: 1069 })
  list.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    right: 390,
    bottom: 450,
    width: 390,
    height: 450,
    x: 0,
    y: 0
  })
  within(list)
    .getAllByRole('listitem')
    .forEach((card, index) => {
      const layoutLeft = 16 + index * 351
      card.getBoundingClientRect = () => ({
        left: layoutLeft - scrollLeft,
        top: 0,
        right: layoutLeft - scrollLeft + 335,
        bottom: 400,
        width: 335,
        height: 400,
        x: layoutLeft - scrollLeft,
        y: 0
      })
    })
  return { getScrollLeft: () => scrollLeft }
}

function mockAnimationFrames() {
  const frames = []
  let id = 0
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    id += 1
    frames.push(callback)
    return id
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
  return {
    flush() {
      let time = 0
      for (let i = 0; i < 10 && frames.length; i += 1) {
        time += 500
        const batch = frames.splice(0)
        batch.forEach((callback) => callback(time))
      }
    }
  }
}

const mouse = (clientX, clientY = 20) => ({
  pointerId: 5,
  pointerType: 'mouse',
  clientX,
  clientY,
  button: 0
})

describe('ComboCarousel', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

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

  it('deixa o toque livre para o scroll nativo sem travar o carrossel', () => {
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
    list.setPointerCapture = vi.fn()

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

    expect(list.setPointerCapture).not.toHaveBeenCalled()
    expect(scrollLeft).toBe(0)
    expect(list).toHaveClass('touch-auto', 'snap-x', 'snap-mandatory')
  })

  it('permite arrastar os combos com o mouse no desktop', () => {
    render(<ComboCarousel />)
    const list = screen.getByRole('list', { name: 'Combos e destaques' })
    const { getScrollLeft } = setupCarouselGeometry(list)

    fireEvent.pointerDown(list, mouse(250))
    fireEvent.pointerMove(list, mouse(150))

    expect(getScrollLeft()).toBe(100)
  })

  it('volta para o combo atual quando o arraste é curto', async () => {
    render(<ComboCarousel />)
    const list = screen.getByRole('list', { name: 'Combos e destaques' })
    const { getScrollLeft } = setupCarouselGeometry(list)
    const frames = mockAnimationFrames()

    fireEvent.pointerDown(list, mouse(250))
    fireEvent.pointerMove(list, mouse(200))
    fireEvent.pointerMove(list, mouse(190))
    expect(getScrollLeft()).toBe(60)

    await new Promise((resolve) => setTimeout(resolve, 120))
    fireEvent.pointerUp(list, mouse(190))
    frames.flush()

    expect(getScrollLeft()).toBe(0)
  })

  it('encaixa no próximo combo ao arrastar mais da metade', async () => {
    render(<ComboCarousel />)
    const list = screen.getByRole('list', { name: 'Combos e destaques' })
    const { getScrollLeft } = setupCarouselGeometry(list)
    const frames = mockAnimationFrames()

    fireEvent.pointerDown(list, mouse(350))
    fireEvent.pointerMove(list, mouse(0))
    expect(getScrollLeft()).toBe(350)

    await new Promise((resolve) => setTimeout(resolve, 120))
    fireEvent.pointerUp(list, mouse(0))
    frames.flush()

    expect(getScrollLeft()).toBeCloseTo(339.5, 1)
  })

  it('avisa qual combo o usuário quer pedir', async () => {
    const user = userEvent.setup()
    const onOrderCombo = vi.fn()
    render(<ComboCarousel onOrderCombo={onOrderCombo} />)

    await user.click(screen.getByRole('button', { name: 'Pedir combo: Combo Casal' }))

    expect(onOrderCombo).toHaveBeenCalledWith(combos[1])
  })
})
