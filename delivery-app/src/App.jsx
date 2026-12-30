import { useCallback, useState } from 'react'
import CartBar from './components/CartBar.jsx'
import ComboBuilder from './components/ComboBuilder.jsx'
import ComboCarousel from './components/ComboCarousel.jsx'
import Footer from './components/Footer.jsx'
import HalfBuilder from './components/HalfBuilder.jsx'
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import Menu from './components/Menu.jsx'
import OrderDrawer from './components/OrderDrawer.jsx'
import { flavors } from './data/menu.js'
import {
  cartCount,
  createCartItem,
  createComboCartItem,
  itemLabel
} from './lib/order.js'
import { cn } from './lib/utils.js'

const defaultCustomer = {
  nome: '',
  tipoEntrega: 'entrega',
  endereco: '',
  pagamento: 'Pix',
  obsGeral: ''
}

export default function App() {
  const [cart, setCart] = useState([])
  const [halfFlavor, setHalfFlavor] = useState(null)
  const [comboToBuild, setComboToBuild] = useState(null)
  const [orderOpen, setOrderOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [customer, setCustomer] = useState(defaultCustomer)

  const addCartItem = useCallback((item) => {
    setCart((previous) => [...previous, item])
    setAnnouncement(`${itemLabel(item)} adicionado ao pedido.`)
  }, [])

  const handleAddWhole = useCallback(
    (flavor) => {
      addCartItem(createCartItem({ first: flavor }))
    },
    [addCartItem]
  )

  const handleStartHalf = useCallback((flavor) => {
    setHalfFlavor(flavor)
  }, [])

  const handleConfirmHalf = useCallback(
    ({ first, second }, options) => {
      addCartItem(createCartItem({ first, second }))
      setHalfFlavor(null)
      if (options?.checkout) setOrderOpen(true)
    },
    [addCartItem]
  )

  const handleCloseHalf = useCallback(() => setHalfFlavor(null), [])

  const handleOrderCombo = useCallback(
    (combo) => {
      if (combo.fixedFlavorCode) {
        const flavor = flavors.find((item) => item.codigo === combo.fixedFlavorCode)
        if (flavor) addCartItem(createCartItem({ first: flavor }))
        return
      }
      setComboToBuild(combo)
    },
    [addCartItem]
  )

  const handleCloseCombo = useCallback(() => setComboToBuild(null), [])

  const handleConfirmCombo = useCallback(
    (pizzas) => {
      if (!comboToBuild) return
      addCartItem(createComboCartItem({ combo: comboToBuild, pizzas }))
      setComboToBuild(null)
    },
    [addCartItem, comboToBuild]
  )

  const handleOpenOrder = useCallback(() => setOrderOpen(true), [])
  const handleCloseOrder = useCallback(() => setOrderOpen(false), [])
  const handleUpdateCustomer = useCallback((patch) => {
    setCustomer((previous) => ({ ...previous, ...patch }))
  }, [])

  const handleChangeQty = useCallback((id, delta) => {
    setCart((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
      )
    )
  }, [])

  const handleRemoveItem = useCallback((id) => {
    setCart((previous) => previous.filter((item) => item.id !== id))
  }, [])

  const handleUpdateItem = useCallback((id, patch) => {
    setCart((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )
  }, [])

  const hasItems = cartCount(cart) > 0

  return (
    <div id="top" className={cn('min-h-screen bg-cream', hasItems && 'pb-24 sm:pb-28')}>
      <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <Header />
        <main>
          <Hero onAddWhole={handleAddWhole} />
          <ComboCarousel onOrderCombo={handleOrderCombo} />
          <Menu onAddWhole={handleAddWhole} onStartHalf={handleStartHalf} />
        </main>
        <Footer />
      </div>

      {hasItems && <CartBar cart={cart} onOpen={handleOpenOrder} />}

      {halfFlavor && (
        <HalfBuilder
          firstFlavor={halfFlavor}
          onClose={handleCloseHalf}
          onConfirm={handleConfirmHalf}
        />
      )}

      {comboToBuild && (
        <ComboBuilder
          combo={comboToBuild}
          onClose={handleCloseCombo}
          onConfirm={handleConfirmCombo}
        />
      )}

      {orderOpen && (
        <OrderDrawer
          cart={cart}
          customer={customer}
          onUpdateCustomer={handleUpdateCustomer}
          onClose={handleCloseOrder}
          onChangeQty={handleChangeQty}
          onRemove={handleRemoveItem}
          onUpdateItem={handleUpdateItem}
        />
      )}

      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  )
}
