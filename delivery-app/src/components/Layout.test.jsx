import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import Hero from './Hero.jsx'
import StatusBadge from './StatusBadge.jsx'
import { deliveryApps, offers, store } from '../data/menu.js'

const normalize = (value) => value.replace(/\u00a0/g, ' ')

describe('StatusBadge', () => {
  it('mostra o status aberto com o detalhe', () => {
    render(
      <StatusBadge
        status={{ isOpen: true, label: 'Aberto agora', detail: 'pedidos até 22h' }}
      />
    )
    expect(screen.getByRole('status')).toHaveTextContent('Aberto agora • pedidos até 22h')
  })

  it('mostra o status fechado com o próximo horário', () => {
    render(
      <StatusBadge
        status={{ isOpen: false, label: 'Fechado agora', detail: 'abre hoje às 17h' }}
      />
    )
    expect(screen.getByRole('status')).toHaveTextContent('Fechado agora • abre hoje às 17h')
  })
})

describe('Header', () => {
  it('mostra a marca e o endereço curto sem avaliação', () => {
    render(<Header />)
    expect(screen.getByRole('img', { name: 'Cotidiana Pizzaria Delivery' })).toHaveAttribute(
      'src',
      '/images/logo-cotidiana.svg'
    )
    expect(screen.getByText(store.enderecoCurto)).toBeInTheDocument()
    expect(screen.queryByText(/avaliações/i)).not.toBeInTheDocument()
  })
})

describe('Hero', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('apresenta o título, a oferta com nome e os atalhos para combos e cardápio', () => {
    render(<Hero />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Pizza boa, quentinha, sem complicação.' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Foto ilustrativa de pizza Calabresa' })
    ).toHaveAttribute('src', '/images/pizza-calabresa.webp')
    expect(screen.getByText('Calabresa')).toBeInTheDocument()
    expect(normalize(document.body.textContent)).toContain('R$ 36,00')
    expect(screen.getByRole('link', { name: 'Montar meu pedido' })).toHaveAttribute(
      'href',
      '#cardapio'
    )
    expect(screen.getByRole('link', { name: 'Ver combos' })).toHaveAttribute('href', '#combos')
  })

  it('alterna as ofertas a cada 5s e só adiciona ao pedido pelo botão', () => {
    const onAddWhole = vi.fn()
    const setIntervalSpy = vi.spyOn(window, 'setInterval')
    render(<Hero onAddWhole={onAddWhole} />)

    const advance = setIntervalSpy.mock.calls.find(([, delay]) => delay === 5000)?.[0]
    expect(advance).toBeTypeOf('function')

    act(() => {
      advance()
    })

    expect(
      screen.getByRole('img', { name: 'Foto ilustrativa de pizza Marguerita' })
    ).toBeInTheDocument()
    expect(screen.getByText('Marguerita')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('img', { name: 'Foto ilustrativa de pizza Marguerita' }))
    expect(onAddWhole).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Marguerita ao pedido' }))
    expect(onAddWhole).toHaveBeenCalledWith(offers[1])
  })
})

describe('Footer', () => {
  it('traz horário, mapa incorporado e Instagram sem aviso de combos ilustrativos', () => {
    render(<Footer />)
    expect(screen.getByText(store.horario)).toBeInTheDocument()
    expect(
      screen.getByTitle('Localização da Cotidiana Pizzaria Delivery no Google Maps')
    ).toHaveAttribute(
      'src',
      `https://www.google.com/maps?q=${encodeURIComponent(
        `${store.nome}, ${store.endereco}`
      )}&output=embed`
    )
    expect(screen.queryByRole('link', { name: /ver no mapa/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /@cotidianapizzariadelivery/i })).toHaveAttribute(
      'href',
      'https://instagram.com/cotidianapizzariadelivery'
    )
    expect(screen.getByText('Peça também pelos apps')).toBeInTheDocument()
    for (const app of deliveryApps) {
      const link = screen.getByRole('link', { name: `Pedir pelo ${app.nome}` })
      expect(link).toHaveAttribute('href', app.url)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noreferrer')
      expect(link.querySelector('img')).toHaveAttribute('src', app.icon)
    }
    expect(screen.queryByText(/exemplos de prévia/i)).not.toBeInTheDocument()
  })
})
