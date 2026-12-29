import { describe, expect, it } from 'vitest'
import { getStoreStatus } from './storeStatus.js'

describe('getStoreStatus', () => {
  it('mostra a loja aberta dentro do horário de terça a domingo', () => {
    expect(getStoreStatus(new Date('2026-12-26T17:30:00-03:00'))).toEqual({
      isOpen: true,
      label: 'Aberto agora',
      detail: 'pedidos até 22h'
    })
    expect(getStoreStatus(new Date('2026-12-26T21:59:00-03:00')).isOpen).toBe(true)
  })

  it('mostra fechada antes da abertura com o aviso para hoje', () => {
    expect(getStoreStatus(new Date('2026-12-26T14:00:00-03:00'))).toEqual({
      isOpen: false,
      label: 'Fechado agora',
      detail: 'abre hoje às 17h'
    })
  })

  it('informa terça quando está fechado na segunda', () => {
    expect(getStoreStatus(new Date('2026-12-28T12:00:00-03:00')).detail).toBe('abre terça às 17h')
  })

  it('informa o próximo dia aberto depois do fechamento de domingo', () => {
    expect(getStoreStatus(new Date('2026-12-27T22:10:00-03:00')).detail).toBe('abre terça às 17h')
  })

  it('fecha exatamente às 22h e aponta domingo no sábado', () => {
    expect(getStoreStatus(new Date('2026-12-26T22:00:00-03:00')).detail).toBe('abre domingo às 17h')
  })
})
