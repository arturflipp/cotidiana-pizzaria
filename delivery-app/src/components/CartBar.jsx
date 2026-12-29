import { ShoppingBag } from 'lucide-react'
import { formatBRL } from '../lib/format.js'
import { cartCount, cartTotal } from '../lib/order.js'

export default function CartBar({ cart, onOpen }) {
  const count = cartCount(cart)
  if (count === 0) return null

  const total = cartTotal(cart)
  const itemLabel = count === 1 ? '1 item' : `${count} itens`

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-5">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Ver pedido: ${itemLabel}, total ${formatBRL(total)}`}
        className="mx-auto flex min-h-16 w-full max-w-[1056px] items-center justify-between gap-3 rounded-[1.5rem] bg-charcoal px-4 py-3 text-left text-white shadow-[0_18px_44px_rgba(17,17,17,0.3)] ring-1 ring-white/10 transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none sm:gap-6 sm:rounded-full sm:px-6"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tomato text-white">
            <ShoppingBag aria-hidden="true" className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-medium text-white/70">Seu pedido</span>
            <span className="block truncate font-display text-base font-bold leading-tight sm:text-lg">
              {itemLabel} • {formatBRL(total)}
            </span>
          </span>
        </span>
        <span className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-cheese px-4 py-2 text-xs font-bold text-charcoal sm:text-sm">
          Ver pedido
        </span>
      </button>
    </div>
  )
}
