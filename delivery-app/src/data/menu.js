import rawCardapio from '../../../dados/cardapio.json'

const appImage = (file) => `${import.meta.env.BASE_URL}images/${file}`

const CATEGORY_PRESENTATION = {
  promocional: {
    navId: 'ofertas',
    label: 'Ofertas',
    image: appImage('pizza-calabresa.webp'),
    description: 'Clássicos da casa em tamanho grande por um preço especial.'
  },
  tradizionale: {
    navId: 'tradicionais',
    label: 'Tradicionais',
    image: appImage('pizza-marguerita.webp'),
    description: 'Sabores de sempre, feitos do jeito que a gente ama.'
  },
  speciale: {
    navId: 'especiais',
    label: 'Especiais',
    image: appImage('pizza-presunto.webp'),
    description: 'Combinações generosas para sair do óbvio.'
  },
  premium: {
    navId: 'premium',
    label: 'Premium',
    image: appImage('pizza-lombinho.webp'),
    description: 'Muita camada de sabor para quem quer ir além.'
  },
  doces: {
    navId: 'doces',
    label: 'Doces',
    image: appImage('pizza-chocolate.webp'),
    description: 'Pizzas doces e sobremesas para fechar bem a noite.'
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

export const deliveryApps = [
  {
    id: 'ifood',
    nome: 'iFood',
    url: 'https://www.ifood.com.br/delivery/brasilia-df/cotidiana-pizzaria-delivery-taguatinga/e51c34df-b4fc-4f35-8603-bf1d3bba2095',
    icon: appImage('app-ifood.svg')
  },
  {
    id: '99',
    nome: '99',
    url: 'https://oia.99app.com/dlp9/adKcyJ',
    icon: appImage('app-99.png')
  }
]

export const borders = rawCardapio.bordas_recheadas
  .filter((borda) => borda.disponivel !== false)
  .map((borda) => ({ nome: borda.nome, preco: Number(borda.preco) }))

const mapItems = (category, presentation) =>
  category.itens
    .filter((item) => item.disponivel !== false)
    .map((item) => ({
      codigo: item.codigo,
      nome: item.nome,
      descricao: item.descricao,
      imagem: item.foto ? toAppImage(item.foto) : presentation.image,
      preco: Number(category.preco)
    }))

const rawCategories = rawCardapio.categorias.map((category) => {
  const id = slugify(category.nome)
  const presentation = CATEGORY_PRESENTATION[id] || {}
  return {
    id,
    nome: category.nome,
    preco: Number(category.preco),
    itens: mapItems(category, presentation)
  }
})

const flavorByCode = new Map()
const uniqueFlavors = []
for (const category of rawCategories) {
  for (const item of category.itens) {
    if (flavorByCode.has(item.codigo)) continue
    const isSweet = SWEET_CODES.includes(item.codigo)
    const flavor = {
      ...item,
      categoriaId: isSweet ? 'doces' : category.id,
      categoriaNome: isSweet ? 'Doces' : category.nome
    }
    flavorByCode.set(item.codigo, flavor)
    uniqueFlavors.push(flavor)
  }
}

export const flavors = uniqueFlavors

export const categories = [
  ...rawCategories.map((category) => ({
    id: category.id,
    nome: category.nome,
    preco: category.preco,
    itens: category.itens
      .filter((item) => category.id === 'promocional' || !SWEET_CODES.includes(item.codigo))
      .map((item) => flavorByCode.get(item.codigo))
  })),
  {
    id: 'doces',
    nome: 'Doces',
    preco: null,
    itens: uniqueFlavors.filter((flavor) => flavor.categoriaId === 'doces')
  }
]

export const offers =
  categories.find((category) => category.id === 'promocional')?.itens ?? []

export const combos = [
  {
    id: 'pizza-do-dia',
    nome: 'Pizza do Dia',
    descricao: 'Calabresa grande',
    imagem: appImage('pizza-calabresa.webp'),
    selo: 'Promo do dia',
    precoAtual: categories.find((category) => category.id === 'promocional')?.preco ?? 36,
    fixedFlavorCode: '05'
  },
  {
    id: 'combo-casal',
    nome: 'Combo Casal',
    descricao: '1 pizza grande + refrigerante 2L',
    imagem: appImage('pizza-presunto.webp'),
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
    imagem: appImage('pizza-lombinho.webp'),
    selo: 'Combo',
    precoAnterior: 156.9,
    precoAtual: 139.9,
    pizzas: 2,
    drink: 'Refrigerante 2L',
    bordaIncluida: 'Catupiry'
  }
]

const priceLabelFor = (category) => {
  const prices = [...new Set(category.itens.map((item) => item.preco))].sort((a, b) => a - b)
  if (prices.length > 1) return `R$ ${prices[0]}–${prices.at(-1)}`
  return `R$ ${prices[0] ?? category.preco}`
}

export const navCategories = categories.map((category) => {
  const presentation = CATEGORY_PRESENTATION[category.id]

  return {
    id: presentation.navId,
    label: presentation.label,
    count: category.itens.length,
    priceLabel: priceLabelFor(category),
    image: presentation.image,
    description: presentation.description,
    flavorCodes: category.itens.map((item) => item.codigo)
  }
})
