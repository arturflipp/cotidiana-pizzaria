import { AtSign, Clock, MapPin } from 'lucide-react'
import { store } from '../data/menu.js'
import OrderApps from './OrderApps.jsx'

const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
  `${store.nome}, ${store.endereco}`
)}&output=embed`

export default function Footer() {
  return (
    <footer className="mt-14 border-t border-charcoal/10 pb-8 pt-8 text-sm text-secondary sm:mt-20 sm:pb-10">
      <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-[minmax(0,1fr)_19rem] sm:items-start">
        <OrderApps className="w-full sm:col-start-2 sm:row-start-2" />
        <div className="space-y-2.5 sm:col-start-1 sm:row-start-1">
          <p className="font-display text-lg font-bold text-charcoal">{store.nome}</p>
          <p className="flex items-start gap-2">
            <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-tomato" />
            <span>{store.horario}</span>
          </p>
          <address className="flex items-start gap-2 not-italic">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-tomato" />
            <span>{store.endereco}</span>
          </address>
        </div>
        <div className="h-48 w-full max-w-md overflow-hidden rounded-2xl bg-cream shadow-[0_12px_30px_rgba(17,17,17,0.08)] ring-1 ring-charcoal/10 sm:col-start-1 sm:row-start-2 sm:h-52 lg:h-56">
          <iframe
            title="Localização da Cotidiana Pizzaria Delivery no Google Maps"
            src={mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
        <a
          href={store.instagramUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full py-2 font-semibold text-charcoal transition-colors hover:text-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato sm:col-start-2 sm:row-start-1 sm:justify-self-end"
        >
          <AtSign aria-hidden="true" className="size-4 text-tomato" />
          {store.instagram}
        </a>
      </div>
    </footer>
  )
}
