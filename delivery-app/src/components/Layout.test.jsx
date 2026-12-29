import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import Hero from './Hero.jsx'
import StatusBadge from './StatusBadge.jsx'
import { store } from '../data/menu.js'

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
  it('mostra a marca, o endereço curto e a avaliação', () => {
    render(<Header />)
    expect(screen.getByRole('img', { name: 'Cotidiana Pizzaria Delivery' })).toHaveAttribute(
      'src',
      '/images/logo-cotidiana.svg'
    )
    expect(screen.getByText(store.enderecoCurto)).toBeInTheDocument()
    expect(screen.getByText('5,0 (9 avaliações)')).toBeInTheDocument()
  })
})

describe('Hero', () => {
  it('apresenta o título, a foto e os atalhos para combos e cardápio', () => {
    render(<Hero />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Pizza boa, quentinha, sem complicação.' })
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /pizza marguerita/i })).toHaveAttribute(
      'src',
      '/images/pizza-marguerita.jpg'
    )
    expect(screen.getByRole('link', { name: 'Montar meu pedido' })).toHaveAttribute(
      'href',
      '#cardapio'
    )
    expect(screen.getByRole('link', { name: 'Ver combos' })).toHaveAttribute('href', '#combos')
    expect(normalize(document.body.textContent)).toContain('Pizza do Dia • R$ 36,00')
  })
})

describe('Footer', () => {
  it('traz horário, mapa e Instagram sem aviso de combos ilustrativos', () => {
    render(<Footer />)
    expect(screen.getByText(store.horario)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ver no mapa/i })).toHaveAttribute(
      'href',
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.endereco)}`
    )
    expect(screen.getByRole('link', { name: /@cotidianapizzariadelivery/i })).toHaveAttribute(
      'href',
      'https://instagram.com/cotidianapizzariadelivery'
    )
    expect(screen.queryByText(/exemplos de prévia/i)).not.toBeInTheDocument()
  })
})
