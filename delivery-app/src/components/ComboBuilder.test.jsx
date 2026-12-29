import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { combos } from '../data/menu.js'
import ComboBuilder from './ComboBuilder.jsx'

const codeOf = (flavor) => flavor.codigo
const normalize = (value) => value.replace(/\u00a0/g, ' ')

describe('ComboBuilder', () => {
  it('monta o Combo Casal inteiro e entrega a pizza escolhida', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ComboBuilder combo={combos[1]} onClose={vi.fn()} onConfirm={onConfirm} />)

    const dialog = screen.getByRole('dialog', { name: 'Combo Casal' })
    expect(within(dialog).getByText(/Refrigerante 2L incluso/i)).toBeInTheDocument()
    expect(normalize(dialog.textContent)).toContain('R$ 54,90')
    expect(within(dialog).getByRole('button', { name: 'Escolha os sabores' })).toBeDisabled()

    await user.click(within(dialog).getByRole('button', { name: 'Calabresa' }))
    expect(within(dialog).getByRole('button', { name: 'Calabresa' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    const [pizzas] = onConfirm.mock.calls[0]
    expect(pizzas).toHaveLength(1)
    expect(codeOf(pizzas[0].first)).toBe('05')
    expect(pizzas[0].second).toBeNull()
  })

  it('monta o Combo Casal meio a meio com busca de sabor', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ComboBuilder combo={combos[1]} onClose={vi.fn()} onConfirm={onConfirm} />)

    const dialog = screen.getByRole('dialog', { name: 'Combo Casal' })
    await user.click(within(dialog).getByRole('radio', { name: 'Meio a meio' }))
    expect(within(dialog).getByRole('button', { name: 'Escolha os sabores' })).toBeDisabled()

    await user.click(within(dialog).getByRole('button', { name: 'Calabresa' }))
    expect(within(dialog).getByRole('button', { name: 'Escolha a outra metade' })).toBeDisabled()

    await user.type(within(dialog).getByLabelText('Buscar sabor'), 'palmito')
    expect(within(dialog).queryByRole('button', { name: 'Calabresa' })).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Palmito' }))
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    const [pizzas] = onConfirm.mock.calls[0]
    expect(pizzas).toHaveLength(1)
    expect(codeOf(pizzas[0].first)).toBe('05')
    expect(codeOf(pizzas[0].second)).toBe('15')
  })

  it('descarta a segunda metade ao voltar para inteira', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ComboBuilder combo={combos[1]} onClose={vi.fn()} onConfirm={onConfirm} />)

    const dialog = screen.getByRole('dialog', { name: 'Combo Casal' })
    await user.click(within(dialog).getByRole('radio', { name: 'Meio a meio' }))
    await user.click(within(dialog).getByRole('button', { name: 'Calabresa' }))
    await user.click(within(dialog).getByRole('button', { name: 'Mussarela' }))
    await user.click(within(dialog).getByRole('radio', { name: 'Inteira' }))
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    const [pizzas] = onConfirm.mock.calls[0]
    expect(codeOf(pizzas[0].first)).toBe('05')
    expect(pizzas[0].second).toBeNull()
  })

  it('registra uma observação para cada pizza do combo', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ComboBuilder combo={combos[2]} onClose={vi.fn()} onConfirm={onConfirm} />)

    const dialog = screen.getByRole('dialog', { name: 'Combo Família' })
    await user.click(within(dialog).getByRole('button', { name: 'Calabresa' }))
    await user.type(within(dialog).getByLabelText('Observação da Pizza 1'), 'Sem cebola')
    await user.click(within(dialog).getByRole('button', { name: 'Escolher Pizza 2' }))
    await user.click(within(dialog).getByRole('button', { name: 'Mussarela' }))
    await user.type(within(dialog).getByLabelText('Observação da Pizza 2'), 'Bem assada')
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    const [pizzas] = onConfirm.mock.calls[0]
    expect(pizzas[0].obs).toBe('Sem cebola')
    expect(pizzas[1].obs).toBe('Bem assada')
  })

  it('monta o Combo Família com duas pizzas e só libera quando as duas estão completas', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ComboBuilder combo={combos[2]} onClose={vi.fn()} onConfirm={onConfirm} />)

    const dialog = screen.getByRole('dialog', { name: 'Combo Família' })
    expect(within(dialog).getByText(/Borda Catupiry inclusa/i)).toBeInTheDocument()
    expect(within(dialog).getByText(/Refrigerante 2L incluso/i)).toBeInTheDocument()
    expect(within(dialog).getByRole('tab', { name: 'Pizza 1' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(within(dialog).getByRole('button', { name: 'Escolha os sabores' })).toBeDisabled()

    await user.click(within(dialog).getByRole('button', { name: 'Calabresa' }))
    const nextPizza = within(dialog).getByRole('button', { name: 'Escolher Pizza 2' })
    expect(nextPizza).toBeEnabled()
    await user.click(nextPizza)

    expect(within(dialog).getByRole('tab', { name: 'Pizza 2' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(within(dialog).getByRole('button', { name: 'Escolha os sabores' })).toBeDisabled()
    await user.click(within(dialog).getByRole('radio', { name: 'Meio a meio' }))
    await user.click(within(dialog).getByRole('button', { name: 'Mussarela' }))
    await user.click(within(dialog).getByRole('button', { name: 'Palmito' }))
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar combo ao pedido' }))

    const [pizzas] = onConfirm.mock.calls[0]
    expect(pizzas).toHaveLength(2)
    expect(codeOf(pizzas[0].first)).toBe('05')
    expect(pizzas[0].second).toBeNull()
    expect(codeOf(pizzas[1].first)).toBe('01')
    expect(codeOf(pizzas[1].second)).toBe('15')
  })
})
