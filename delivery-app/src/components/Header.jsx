import { MapPin, Star } from 'lucide-react'
import { store } from '../data/menu.js'
import { getStoreStatus } from '../lib/storeStatus.js'
import StatusBadge from './StatusBadge.jsx'

export default function Header() {
  const status = getStoreStatus()

  return (
    <header className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <a
        href="#top"
        className="w-fit rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato"
      >
        <img src={store.logo} alt={store.nome} className="h-16 w-auto sm:h-20" />
      </a>
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <StatusBadge status={status} />
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-4 text-tomato" />
            {store.enderecoCurto}
          </span>
          <span
            aria-hidden="true"
            className="hidden size-1 rounded-full bg-secondary/50 sm:inline-block"
          />
          <span className="inline-flex items-center gap-1.5">
            <Star aria-hidden="true" className="size-4 fill-fire text-fire" />
            {store.avaliacao} ({store.avaliacoes} avaliações)
          </span>
        </p>
      </div>
    </header>
  )
}
