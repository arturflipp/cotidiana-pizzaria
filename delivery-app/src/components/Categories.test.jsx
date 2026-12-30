import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { navCategories } from '../data/menu.js'
import CategoryBar from './CategoryBar.jsx'
import Menu from './Menu.jsx'

const mockMatchMedia = (prefersReducedMotion) => {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: query === '(prefers-reduced-motion: reduce)' ? prefersReducedMotion : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  }))
}

const originalScrollIntoView = Element.prototype.scrollIntoView
const originalScrollBy = window.scrollBy
const extraTargets = []

beforeEach(() => {
  mockMatchMedia(false)
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollBy = vi.fn()
})

afterEach(() => {
  extraTargets.splice(0).forEach((target) => target.remove())
  Element.prototype.scrollIntoView = originalScrollIntoView
  window.scrollBy = originalScrollBy
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const stubScroll = (scrollTop, scrollHeight, innerHeight) => {
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(scrollHeight)
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(innerHeight)
  vi.spyOn(window, 'scrollY', 'get').mockReturnValue(scrollTop)
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback(0)
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
}

describe('CategoryBar', () => {
  it('mostra as cinco categorias e marca a ativa', () => {
    render(
      <CategoryBar
        categories={navCategories}
        activeId="ofertas"
        onSelect={vi.fn()}
        onInView={vi.fn()}
      />
    )

    expect(screen.getByRole('navigation', { name: 'Categorias do cardápio' })).toBeInTheDocument()
    for (const label of ['Ofertas', 'Tradicionais', 'Especiais', 'Premium', 'Doces']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }
    expect(screen.getByRole('button', { name: 'Ofertas' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'Especiais' })).not.toHaveAttribute('aria-current')
  })

  it('avisa qual categoria foi clicada', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<CategoryBar categories={navCategories} activeId="ofertas" onSelect={onSelect} />)

    await user.click(screen.getByRole('button', { name: 'Especiais' }))

    expect(onSelect).toHaveBeenCalledWith('especiais')
  })

  it('avisa a categoria visível ao rolar a página', () => {
    stubScroll(300, 2000, 900)
    const onInView = vi.fn()
    render(<CategoryBar categories={navCategories} activeId="ofertas" onInView={onInView} />)

    const positions = { ofertas: -200, tradicionais: 120, especiais: 400, premium: 700 }
    for (const [id, top] of Object.entries(positions)) {
      const section = document.createElement('section')
      section.id = id
      section.getBoundingClientRect = () => ({ top })
      document.body.appendChild(section)
      extraTargets.push(section)
    }

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(onInView).toHaveBeenCalledWith('tradicionais')
  })

  it('ao chegar ao fim da página, escolhe a primeira categoria abaixo do topo', () => {
    stubScroll(2851, 3690, 844)
    const onInView = vi.fn()
    render(<CategoryBar categories={navCategories} activeId="tradicionais" onInView={onInView} />)

    const positions = { ofertas: -1500, tradicionais: -1000, especiais: 178, premium: 420 }
    for (const [id, top] of Object.entries(positions)) {
      const section = document.createElement('section')
      section.id = id
      section.getBoundingClientRect = () => ({ top })
      document.body.appendChild(section)
      extraTargets.push(section)
    }

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(onInView).toHaveBeenCalledWith('especiais')
    expect(onInView).not.toHaveBeenCalledWith('premium')
  })

  it('mantém a categoria ativa visível na barra horizontal', () => {
    const { rerender } = render(
      <CategoryBar categories={navCategories} activeId="ofertas" onInView={vi.fn()} />
    )
    const list = screen.getByRole('navigation', { name: 'Categorias do cardápio' }).querySelector('ul')
    let scrollLeft = 0
    Object.defineProperty(list, 'clientWidth', { configurable: true, value: 280 })
    Object.defineProperty(list, 'scrollLeft', {
      configurable: true,
      get: () => scrollLeft,
      set: (value) => {
        scrollLeft = value
      }
    })
    list.getBoundingClientRect = () => ({ left: 0, width: 280 })
    const doces = screen.getByRole('button', { name: 'Doces' })
    doces.getBoundingClientRect = () => ({ left: 420, width: 74 })

    rerender(<CategoryBar categories={navCategories} activeId="doces" onInView={vi.fn()} />)

    expect(scrollLeft).toBe(317)
  })
})

describe('acordeões do cardápio', () => {
  const normalize = (value) => value.replace(/\u00a0/g, ' ')

  it('mostra os 47 sabores únicos com todas as categorias abertas no início', () => {
    render(<Menu />)

    expect(screen.getByRole('heading', { name: 'Cardápio' })).toBeInTheDocument()
    const cards = [...document.querySelectorAll('#cardapio [data-flavor-code]')]
    expect(cards).toHaveLength(48)
    expect(new Set(cards.map((card) => card.dataset.flavorCode)).size).toBe(47)
    for (const [id, label, count] of [
      ['ofertas', 'Ofertas', 5],
      ['tradicionais', 'Tradicionais', 9],
      ['especiais', 'Especiais', 11],
      ['premium', 'Premium', 14],
      ['doces', 'Doces', 9]
    ]) {
      expect(screen.getByRole('button', { name: `${label}, ${count} sabores` })).toHaveAttribute(
        'aria-expanded',
        'true'
      )
      expect(document.getElementById(`${id}-panel`)).toBeVisible()
    }
    expect(within(document.getElementById('ofertas-panel')).getAllByRole('listitem')).toHaveLength(5)

    const calabresa = within(document.getElementById('ofertas'))
      .getByText('Calabresa')
      .closest('li')
    expect(normalize(calabresa.textContent)).toContain(
      'Molho, mussarela, calabresa, com ou sem cebola e orégano'
    )
    expect(normalize(calabresa.textContent)).toContain('R$ 36,00')
    expect(within(calabresa).getByRole('img')).toHaveAttribute('src', '/images/pizza-calabresa.webp')
    expect(within(calabresa).getByRole('button', { name: /pedir inteira/i })).toBeInTheDocument()
    expect(within(calabresa).getByRole('button', { name: /meio a meio/i })).toBeInTheDocument()
  })

  it('minimiza e reabre uma categoria só com clique, sem fechar as outras', async () => {
    const user = userEvent.setup()
    render(<Menu />)
    const nav = screen.getByRole('navigation', { name: 'Categorias do cardápio' })

    expect(document.getElementById('ofertas-panel')).toBeVisible()
    expect(document.getElementById('tradicionais-panel')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Tradicionais, 9 sabores' }))

    expect(document.getElementById('ofertas-panel')).toBeVisible()
    expect(document.getElementById('especiais-panel')).toBeVisible()
    expect(document.getElementById('tradicionais-panel')).not.toBeVisible()
    expect(screen.getByRole('button', { name: 'Tradicionais, 9 sabores' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Especiais, 11 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )

    await user.click(within(nav).getByRole('button', { name: 'Tradicionais' }))

    expect(document.getElementById('tradicionais-panel')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Tradicionais, 9 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(within(document.getElementById('tradicionais-panel')).getAllByRole('listitem')).toHaveLength(
      9
    )
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start'
    })
  })

  it('mostra Doces como categoria própria e mantém a oferta doce também em Ofertas', async () => {
    const user = userEvent.setup()
    render(<Menu />)
    const nav = screen.getByRole('navigation', { name: 'Categorias do cardápio' })
    const sweetCodes = ['07', '17', '18', '28', '29', '30', '32', '34', '50']
    const sectionCodes = (sectionId) =>
      [...document.querySelectorAll(`#${sectionId} [data-flavor-code]`)].map(
        (card) => card.dataset.flavorCode
      )

    for (const sectionId of ['tradicionais', 'especiais', 'premium']) {
      expect(sectionCodes(sectionId).some((code) => sweetCodes.includes(code))).toBe(false)
    }
    expect(sectionCodes('ofertas').filter((code) => sweetCodes.includes(code))).toEqual(['29'])

    await user.click(within(nav).getByRole('button', { name: 'Doces' }))

    expect(within(nav).getByRole('button', { name: 'Doces' })).toHaveAttribute(
      'aria-current',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Doces, 9 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(within(document.getElementById('ofertas-panel')).getAllByRole('listitem')).toHaveLength(5)
    const docesItems = [...document.querySelectorAll('#doces [data-flavor-code]')]
    expect(docesItems).toHaveLength(9)
    expect(docesItems.map((card) => card.dataset.flavorCode).sort()).toEqual(sweetCodes)
    expect(document.querySelectorAll('#cardapio [data-flavor-code]')).toHaveLength(48)
    expect(document.querySelectorAll('#cardapio [data-flavor-code="29"]')).toHaveLength(2)
    expect(document.querySelectorAll('#ofertas [data-flavor-code="29"]')).toHaveLength(1)
    expect(document.querySelectorAll('#doces [data-flavor-code="29"]')).toHaveLength(1)
  })

  it('não reabre uma categoria minimizada ao rolar a página', async () => {
    const user = userEvent.setup()
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    stubScroll(300, 2500, 900)
    render(<Menu />)

    const ofertas = document.getElementById('ofertas')
    const tradicionais = document.getElementById('tradicionais')
    const especiais = document.getElementById('especiais')
    const premium = document.getElementById('premium')
    const doces = document.getElementById('doces')
    const tradicionaisButton = screen.getByRole('button', { name: 'Tradicionais, 9 sabores' })

    await user.click(tradicionaisButton)
    expect(tradicionaisButton).toHaveAttribute('aria-expanded', 'false')
    now = 5000

    ofertas.getBoundingClientRect = () => ({ top: -260 })
    tradicionais.getBoundingClientRect = () => ({ top: 110 })
    especiais.getBoundingClientRect = () => ({ top: 520 })
    premium.getBoundingClientRect = () => ({ top: 820 })
    doces.getBoundingClientRect = () => ({ top: 1400 })

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(tradicionaisButton).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById('tradicionais-panel')).not.toBeVisible()
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('mantém as categorias minimizadas fechadas ao rolar em sequência', async () => {
    const user = userEvent.setup()
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    let scrollY = 1000
    let frameCallback = null
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(5000)
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(900)
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY)
    vi.stubGlobal('requestAnimationFrame', (callback) => {
      frameCallback = callback
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
    render(<Menu />)

    await user.click(screen.getByRole('button', { name: 'Tradicionais, 9 sabores' }))
    await user.click(screen.getByRole('button', { name: 'Premium, 14 sabores' }))
    now = 5000

    const sections = Object.fromEntries(
      ['ofertas', 'tradicionais', 'especiais', 'premium', 'doces'].map((id) => [
        id,
        document.getElementById(id)
      ])
    )
    const scrollToCategory = (positions, y) => {
      scrollY = y
      for (const [id, top] of Object.entries(positions)) {
        sections[id].getBoundingClientRect = () => ({ top })
      }
      act(() => {
        window.dispatchEvent(new Event('scroll'))
        frameCallback?.(0)
      })
    }
    const expectStates = () => {
      for (const [label, expanded] of [
        ['Ofertas, 5 sabores', 'true'],
        ['Tradicionais, 9 sabores', 'false'],
        ['Especiais, 11 sabores', 'true'],
        ['Premium, 14 sabores', 'false'],
        ['Doces, 9 sabores', 'true']
      ]) {
        expect(screen.getByRole('button', { name: label })).toHaveAttribute(
          'aria-expanded',
          expanded
        )
      }
    }

    scrollToCategory(
      { ofertas: -500, tradicionais: 100, especiais: 600, premium: 1000, doces: 1400 },
      1000
    )
    expectStates()

    scrollToCategory(
      { ofertas: -1000, tradicionais: -400, especiais: 100, premium: 600, doces: 1000 },
      2000
    )
    expectStates()

    scrollToCategory(
      { ofertas: -1500, tradicionais: -900, especiais: -300, premium: 100, doces: 500 },
      3000
    )
    expectStates()
    expect(window.scrollBy).not.toHaveBeenCalled()
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })
})
