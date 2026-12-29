import { AtSign, Clock, MapPin } from 'lucide-react'
import { store } from '../data/menu.js'

const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.endereco)}`

export default function Footer() {
  return (
    <footer className="mt-14 border-t border-charcoal/10 pb-8 pt-8 text-sm text-secondary sm:mt-20 sm:pb-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div className="space-y-2.5">
          <p className="font-display text-lg font-bold text-charcoal">{store.nome}</p>
          <p className="flex items-start gap-2">
            <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-tomato" />
            <span>{store.horario}</span>
          </p>
          <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
            <address className="flex items-start gap-2 not-italic">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-tomato" />
              <span>{store.endereco}</span>
            </address>
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-full font-semibold text-charcoal underline decoration-tomato decoration-2 underline-offset-4 transition-colors hover:text-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
            >
              Ver no mapa
            </a>
          </div>
        </div>
        <a
          href={store.instagramUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full py-2 font-semibold text-charcoal transition-colors hover:text-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato"
        >
          <AtSign aria-hidden="true" className="size-4 text-tomato" />
          {store.instagram}
        </a>
      </div>
    </footer>
  )
}
