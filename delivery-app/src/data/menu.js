import rawCardapio from '../../../dados/cardapio.json'

const appImage = (file) => `${import.meta.env.BASE_URL}images/${file}`

const CATEGORY_PRESENTATION = {
  promocional: {
    navId: 'ofertas',
    label: 'Ofertas',
    image: appImage('pizza-calabresa.jpg'),
    description: 'Clássicos da casa em tamanho grande por um preço especial.'
  },
  tradizionale: {
    navId: 'tradicionais',
    label: 'Tradicionais',
    image: appImage('pizza-marguerita.jpg'),
    description: 'Sabores de sempre, feitos do jeito que a gente ama.'
  },
  speciale: {
    navId: 'especiais',
    label: 'Especiais',
    image: appImage('pizza-presunto.jpg'),
    description: 'Combinações generosas para sair do óbvio.'
  },
  premium: {
    navId: 'premium',
    label: 'Premium',
    image: appImage('pizza-lombinho.jpg'),
    description: 'Muita camada de sabor para quem quer ir além.'
  }
}

const SWEET_CODES = ['29', '17', '18', '07', '28', '30', '32', '50', '34']

const slugify = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const toAppImage = (path) =>
  typeof path === 'string' && path.startsWith('/fotos/padronizadas/')
    ? appImage(path.split('/').pop())
    : path

const { loja } = rawCardapio
const addressParts = loja.endereco.split(',').map((part) => part.trim())
const instagramHandle = String(loja.instagram || '').replace(/^@+/, '')

export const store = {
  nome: rawCardapio.negocio,
  endereco: loja.endereco,
  enderecoCurto:
    addressParts.length >= 3 ? `${addressParts[1]} • ${addressParts[2]}` : loja.endereco,
  horario: loja.horario,
  diasAbertos: loja.dias_abertos,
  abertura: loja.horario_abertura,
  fechamento: loja.horario_fechamento,
  avaliacao: loja.avaliacao_nota,
  avaliacoes: loja.avaliacao_qtd,
  instagram: loja.instagram,
  instagramUrl: `https://instagram.com/${instagramHandle}`,
  whatsapp: loja.whatsapp,
  whatsappExibicao: loja.whatsapp_exibicao,
  logo: toAppImage(loja.logo)
}

export const borders = rawCardapio.bordas_recheadas
  .filter((borda) => borda.disponivel !== false)
  .map((borda) => ({ nome: borda.nome, preco: Number(borda.preco) }))

export const categories = rawCardapio.categorias.map((category) => {
  const id = slugify(category.nome)
  const presentation = CATEGORY_PRESENTATION[id] || {}

  return {
    id,
    nome: category.nome,
    preco: Number(category.preco),
    itens: category.itens
      .filter((item) => item.disponivel !== false)
      .map((item) => ({
        codigo: item.codigo,
        nome: item.nome,
        descricao: item.descricao,
        imagem: item.foto ? toAppImage(item.foto) : presentation.image
      }))
  }
})

export const flavors = categories.flatMap((category) =>
  category.itens.map((item) => ({
    ...item,
    categoriaId: category.id,
    categoriaNome: category.nome,
    preco: category.preco
  }))
)

export const combos = [
  {
    id: 'pizza-do-dia',
    nome: 'Pizza do Dia',
    descricao: 'Calabresa grande',
    imagem: appImage('pizza-calabresa.jpg'),
    selo: 'Promo do dia',
    precoAtual: categories.find((category) => category.id === 'promocional')?.preco ?? 36,
    fixedFlavorCode: '05'
  },
  {
    id: 'combo-casal',
    nome: 'Combo Casal',
    descricao: '1 pizza grande + refrigerante 2L',
    imagem: appImage('pizza-presunto.jpg'),
    selo: 'Combo',
    precoAnterior: 64.9,
    precoAtual: 54.9,
    pizzas: 1,
    drink: 'Refrigerante 2L'
  },
  {
    id: 'combo-familia',
    nome: 'Combo Família',
    descricao: '2 pizzas grandes + borda Catupiry + refrigerante 2L',
    imagem: appImage('pizza-lombinho.jpg'),
    selo: 'Combo',
    precoAnterior: 156.9,
    precoAtual: 139.9,
    pizzas: 2,
    drink: 'Refrigerante 2L',
    bordaIncluida: 'Catupiry'
  }
]

const sweetPrices = [
  ...new Set(
    flavors.filter((flavor) => SWEET_CODES.includes(flavor.codigo)).map((flavor) => flavor.preco)
  )
].sort((a, b) => a - b)

export const navCategories = [
  ...categories.map((category) => {
    const presentation = CATEGORY_PRESENTATION[category.id]

    return {
      id: presentation.navId,
      label: presentation.label,
      count: category.itens.length,
      priceLabel: `R$ ${category.preco}`,
      image: presentation.image,
      description: presentation.description,
      flavorCodes: category.itens.map((item) => item.codigo)
    }
  }),
  {
    id: 'doces',
    kind: 'filter',
    label: 'Doces',
    count: SWEET_CODES.length,
    priceLabel:
      sweetPrices.length > 1
        ? `R$ ${sweetPrices[0]}–${sweetPrices.at(-1)}`
        : `R$ ${sweetPrices[0] ?? 0}`,
    image: appImage('pizza-chocolate.jpg'),
    description: 'Pizzas doces e sobremesas para fechar bem a noite.',
    flavorCodes: SWEET_CODES
  }
]
