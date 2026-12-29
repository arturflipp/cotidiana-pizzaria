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

  it('mostra os 47 sabores únicos e deixa só Ofertas aberta no início', () => {
    render(<Menu />)

    expect(screen.getByRole('heading', { name: 'Cardápio' })).toBeInTheDocument()
    const cards = [...document.querySelectorAll('#cardapio [data-flavor-code]')]
    expect(cards).toHaveLength(47)
    expect(new Set(cards.map((card) => card.dataset.flavorCode)).size).toBe(47)
    expect(document.getElementById('doces')).toBeNull()

    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    for (const [label, count] of [
      ['Tradicionais', 12],
      ['Especiais', 14],
      ['Premium', 16]
    ]) {
      expect(screen.getByRole('button', { name: `${label}, ${count} sabores` })).toHaveAttribute(
        'aria-expanded',
        'false'
      )
    }
    expect(within(document.getElementById('ofertas-panel')).getAllByRole('listitem')).toHaveLength(5)

    const calabresa = within(document.getElementById('ofertas'))
      .getByText('Calabresa')
      .closest('li')
    expect(normalize(calabresa.textContent)).toContain(
      'Molho, mussarela, calabresa, com ou sem cebola e orégano'
    )
    expect(normalize(calabresa.textContent)).toContain('R$ 36,00')
    expect(within(calabresa).getByRole('img')).toHaveAttribute('src', '/images/pizza-calabresa.jpg')
    expect(within(calabresa).getByRole('button', { name: /pedir inteira/i })).toBeInTheDocument()
    expect(within(calabresa).getByRole('button', { name: /meio a meio/i })).toBeInTheDocument()
  })

  it('abre as categorias escolhidas sem fechar as anteriores', async () => {
    const user = userEvent.setup()
    render(<Menu />)

    expect(document.getElementById('ofertas-panel')).toBeVisible()
    expect(document.getElementById('tradicionais-panel')).not.toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Tradicionais, 12 sabores' }))

    expect(document.getElementById('ofertas-panel')).toBeVisible()
    expect(document.getElementById('tradicionais-panel')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Tradicionais, 12 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(within(document.getElementById('tradicionais-panel')).getAllByRole('listitem')).toHaveLength(
      12
    )

    const nav = screen.getByRole('navigation', { name: 'Categorias do cardápio' })
    await user.click(within(nav).getByRole('button', { name: 'Especiais' }))

    expect(screen.getByRole('button', { name: 'Especiais, 14 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Tradicionais, 12 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start'
    })
  })

  it('usa Doces como filtro dos 9 sabores já existentes sem duplicar o cardápio', async () => {
    const user = userEvent.setup()
    render(<Menu />)
    const nav = screen.getByRole('navigation', { name: 'Categorias do cardápio' })

    await user.click(within(nav).getByRole('button', { name: 'Doces' }))

    expect(within(nav).getByRole('button', { name: 'Doces' })).toHaveAttribute(
      'aria-current',
      'true'
    )
    expect(document.getElementById('ofertas')).toBeNull()
    const filtered = [...document.querySelectorAll('#doces [data-flavor-code]')]
    expect(filtered).toHaveLength(9)
    expect(new Set(filtered.map((card) => card.dataset.flavorCode)).size).toBe(9)
    expect(filtered.map((card) => card.dataset.flavorCode).sort()).toEqual(
      ['07', '17', '18', '28', '29', '30', '32', '34', '50'].sort()
    )

    await user.click(within(nav).getByRole('button', { name: 'Ofertas' }))

    expect(document.getElementById('doces')).toBeNull()
    expect(document.querySelectorAll('#cardapio [data-flavor-code]')).toHaveLength(47)
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
  })

  it('abre a categoria que entra na tela ao rolar sem mexer na rolagem', () => {
    stubScroll(300, 2500, 900)
    render(<Menu />)

    const ofertas = document.getElementById('ofertas')
    const tradicionais = document.getElementById('tradicionais')
    const especiais = document.getElementById('especiais')
    const premium = document.getElementById('premium')
    const tradicionaisButton = screen.getByRole('button', { name: 'Tradicionais, 12 sabores' })

    ofertas.getBoundingClientRect = () => ({ top: -260 })
    tradicionais.getBoundingClientRect = () => ({ top: 110 })
    especiais.getBoundingClientRect = () => ({ top: 520 })
    premium.getBoundingClientRect = () => ({ top: 820 })

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(tradicionaisButton).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('abre as categorias em sequência conforme a descida, mantendo as anteriores', () => {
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

    const sections = Object.fromEntries(
      ['ofertas', 'tradicionais', 'especiais', 'premium'].map((id) => [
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

    scrollToCategory({ ofertas: -500, tradicionais: 100, especiais: 600, premium: 1000 }, 1000)
    expect(screen.getByRole('button', { name: 'Ofertas, 5 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Tradicionais, 12 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Especiais, 14 sabores' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )

    scrollToCategory(
      { ofertas: -1000, tradicionais: -400, especiais: 100, premium: 600 },
      2000
    )
    expect(screen.getByRole('button', { name: 'Especiais, 14 sabores' })).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(screen.getByRole('button', { name: 'Premium, 16 sabores' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )

    scrollToCategory(
      { ofertas: -1500, tradicionais: -900, especiais: -300, premium: 100 },
      3000
    )
    for (const label of [
      'Ofertas, 5 sabores',
      'Tradicionais, 12 sabores',
      'Especiais, 14 sabores',
      'Premium, 16 sabores'
    ]) {
      expect(screen.getByRole('button', { name: label })).toHaveAttribute('aria-expanded', 'true')
    }
    expect(window.scrollBy).not.toHaveBeenCalled()
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })
})
