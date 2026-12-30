import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { offers } from '../data/menu.js'
import Hero from './Hero.jsx'

describe('Hero', () => {
  it('permite navegar entre as pizzas em destaque pelas setas e pelas bolinhas', async () => {
    const user = userEvent.setup()
    render(<Hero />)

    expect(screen.getByText(offers[0].nome)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Próxima pizza' }))
    expect(screen.getByText(offers[1].nome)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Pizza anterior' }))
    expect(screen.getByText(offers[0].nome)).toBeInTheDocument()

    const targetIndex = offers.length - 1
    const targetDot = screen.getByRole('button', { name: `Ver pizza ${offers[targetIndex].nome}` })
    await user.click(targetDot)
    expect(screen.getByText(offers[targetIndex].nome)).toBeInTheDocument()
    expect(targetDot).toHaveAttribute('aria-current', 'true')
  })
})
