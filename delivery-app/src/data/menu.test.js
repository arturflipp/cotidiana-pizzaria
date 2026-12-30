import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import rawCardapio from '../../../dados/cardapio.json'
import { borders, categories, combos, flavors, navCategories, store } from './menu.js'
import { formatBRL } from '../lib/format.js'

const imagesDir = resolve(process.cwd(), 'public/images')
const normalize = (value) => value.replace(/\u00a0/g, ' ')

describe('dados do cardápio', () => {
  it('preserva os 47 sabores, os preços atuais e separa os doces em sua própria categoria', () => {
    expect(flavors).toHaveLength(47)
    expect(categories.map((category) => [category.id, category.preco, category.itens.length])).toEqual([
      ['promocional', 36, 5],
      ['tradizionale', 50, 9],
      ['speciale', 60, 11],
      ['premium', 70, 14],
      ['doces', null, 9]
    ])
    expect(borders.map((borda) => [borda.nome, borda.preco])).toEqual([
      ['Catupiry', 16],
      ['Cheddar', 18],
      ['Chocolate', 22],
      ['Brigadeiro', 22]
    ])
  })

  it('define as categorias da barra fixa com contagens e faixas de preço', () => {
    expect(
      navCategories.map((category) => [category.id, category.label, category.count, category.priceLabel])
    ).toEqual([
      ['ofertas', 'Ofertas', 5, 'R$ 36'],
      ['tradicionais', 'Tradicionais', 9, 'R$ 50'],
      ['especiais', 'Especiais', 11, 'R$ 60'],
      ['premium', 'Premium', 14, 'R$ 70'],
      ['doces', 'Doces', 9, 'R$ 36–70']
    ])
    expect(navCategories.find((category) => category.id === 'ofertas').flavorCodes).toEqual([
      '05',
      '03',
      '06',
      '16',
      '29'
    ])
    expect(navCategories.find((category) => category.id === 'doces').flavorCodes).toEqual([
      '29',
      '17',
      '18',
      '07',
      '28',
      '30',
      '32',
      '50',
      '34'
    ])
  })

  it('lê sabores, preços, bordas, endereço e WhatsApp diretamente de dados/cardapio.json', () => {
    expect(store.nome).toBe(rawCardapio.negocio)
    expect(store.endereco).toBe(rawCardapio.loja.endereco)
    expect(store.whatsapp).toBe(rawCardapio.loja.whatsapp)
    expect(store.whatsappExibicao).toBe(rawCardapio.loja.whatsapp_exibicao)
    expect(store.horario).toBe(rawCardapio.loja.horario)
    expect(store.instagram).toBe(rawCardapio.loja.instagram)
    const flavorsByCode = new Map(flavors.map((flavor) => [flavor.codigo, flavor]))
    const rawFlavors = rawCardapio.categorias.flatMap((category) =>
      category.itens.map((item) => [item.codigo, item.nome, category.preco, item.descricao])
    )
    expect(flavorsByCode.size).toBe(47)
    for (const [codigo, nome, preco, descricao] of rawFlavors) {
      expect(flavorsByCode.get(codigo)).toMatchObject({ codigo, nome, preco, descricao })
    }
    expect(borders.map((borda) => [borda.nome, borda.preco])).toEqual(
      rawCardapio.bordas_recheadas
        .filter((borda) => borda.disponivel !== false)
        .map((borda) => [borda.nome, borda.preco])
    )
  })

  it('reúne os 9 doces em Doces sem duplicar sabores e mantém a oferta doce em Ofertas', () => {
    const doces = navCategories.find((category) => category.id === 'doces')
    const ofertas = navCategories.find((category) => category.id === 'ofertas')
    const outrosDoces = navCategories
      .filter((category) => !['doces', 'ofertas'].includes(category.id))
      .flatMap((category) => category.flavorCodes)
    const allCategoryCodes = navCategories.flatMap((category) => category.flavorCodes)
    const uniqueCodes = new Set(flavors.map((flavor) => flavor.codigo))
    const repeatedCodes = allCategoryCodes.filter(
      (code, index) => allCategoryCodes.indexOf(code) !== index
    )

    expect(uniqueCodes.size).toBe(47)
    expect(flavors).toHaveLength(47)
    expect(doces.kind).toBeUndefined()
    expect(doces.count).toBe(9)
    expect(doces.flavorCodes).toEqual(['29', '17', '18', '07', '28', '30', '32', '50', '34'])
    expect(ofertas.count).toBe(5)
    expect(ofertas.flavorCodes).toEqual(['05', '03', '06', '16', '29'])
    expect(outrosDoces.some((code) => doces.flavorCodes.includes(code))).toBe(false)
    expect(repeatedCodes).toEqual(['29'])
    expect(new Set(allCategoryCodes).size).toBe(47)
    expect(flavors.find((flavor) => flavor.codigo === '29')).toMatchObject({
      categoriaNome: 'Doces',
      preco: 36
    })
    expect(flavors.find((flavor) => flavor.codigo === '34')).toMatchObject({
      categoriaNome: 'Doces',
      preco: 70
    })
  })

  it('traz três combos oficiais com suas regras de pedido', () => {
    expect(combos).toHaveLength(3)
    expect(combos.map((combo) => [combo.id, combo.nome])).toEqual([
      ['pizza-do-dia', 'Pizza do Dia'],
      ['combo-casal', 'Combo Casal'],
      ['combo-familia', 'Combo Família']
    ])
    expect(combos.every((combo) => !('illustrative' in combo))).toBe(true)
    expect(combos[0]).toMatchObject({
      precoAtual: 36,
      fixedFlavorCode: '05',
      selo: 'Promo do dia'
    })
    expect(combos[0].precoAnterior).toBeUndefined()
    expect(combos[1]).toMatchObject({
      precoAnterior: 64.9,
      precoAtual: 54.9,
      selo: 'Combo',
      pizzas: 1,
      drink: 'Refrigerante 2L'
    })
    expect(combos[2]).toMatchObject({
      precoAnterior: 156.9,
      precoAtual: 139.9,
      selo: 'Combo',
      pizzas: 2,
      drink: 'Refrigerante 2L',
      bordaIncluida: 'Catupiry'
    })
  })

  it('aponta todas as imagens para arquivos existentes em public/images', () => {
    const paths = [
      store.logo,
      ...flavors.map((flavor) => flavor.imagem),
      ...combos.map((combo) => combo.imagem),
      ...navCategories.map((category) => category.image)
    ]
    expect(paths.every((path) => path.startsWith('/images/'))).toBe(true)
    expect(flavors.every((flavor) => flavor.imagem.endsWith('.webp'))).toBe(true)
    expect(new Set(flavors.map((flavor) => flavor.imagem)).size).toBe(47)
    for (const path of paths) {
      expect(existsSync(join(imagesDir, path.replace('/images/', ''))), path).toBe(true)
    }
  })

  it('formata valores em reais', () => {
    expect(normalize(formatBRL(36))).toBe('R$ 36,00')
    expect(normalize(formatBRL(54.9))).toBe('R$ 54,90')
  })
})
