import { ArrowUpRight } from 'lucide-react'
import { deliveryApps } from '../data/menu.js'
import { cn } from '../lib/utils.js'

const buttonClass =
  'group flex min-h-14 items-center gap-3 rounded-2xl bg-white px-3 py-2.5 text-left text-charcoal ring-1 ring-charcoal/10 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(0,0,0,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none'

const accents = {
  ifood: {
    card: 'hover:ring-[#ea1d2c]/50',
    arrow: 'group-hover:bg-[#ea1d2c] group-hover:text-white'
  },
  '99': {
    card: 'hover:ring-[#f2c200]',
    arrow: 'group-hover:bg-[#ffdd00] group-hover:text-charcoal'
  }
}

export default function OrderApps({ layout = 'stack', className }) {
  const compact = layout === 'row'

  return (
    <section
      aria-label="Peça também pelos apps"
      className={cn(
        'relative isolate overflow-hidden rounded-[1.5rem] bg-charcoal p-4 text-white shadow-[0_16px_36px_rgba(17,17,17,0.16)]',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 -z-10 size-32 rounded-full bg-tomato/30 blur-2xl"
      />
      <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/55">
        Peça também pelos apps
      </p>
      <p className="mt-1 font-display text-lg font-bold leading-tight">
        Do seu jeito, no app que preferir.
      </p>
      <div className={cn('relative mt-4 grid gap-2', compact && 'grid-cols-2')}>
        {deliveryApps.map((app) => {
          const accent = accents[app.id]

          return (
            <a
              key={app.id}
              href={app.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Pedir pelo ${app.nome}`}
              className={cn(
                buttonClass,
                accent.card,
                compact && 'min-h-12 gap-2 rounded-xl px-2.5 py-2'
              )}
            >
              <img
                src={app.icon}
                alt=""
                loading="lazy"
                className={cn(
                  'shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-charcoal/10',
                  compact ? 'size-8' : 'size-11'
                )}
              />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'block font-display font-bold leading-none',
                    compact ? 'text-sm' : 'text-lg'
                  )}
                >
                  {app.nome}
                </span>
                {!compact && (
                  <span className="mt-1.5 block text-[0.65rem] font-bold uppercase tracking-[0.12em] text-secondary">
                    Pedir pelo app
                  </span>
                )}
              </span>
              <span
                className={cn(
                  'grid shrink-0 place-items-center rounded-full bg-cream text-charcoal transition-colors',
                  accent.arrow,
                  compact ? 'size-6' : 'size-8'
                )}
              >
                <ArrowUpRight aria-hidden="true" className={compact ? 'size-3.5' : 'size-4'} />
              </span>
            </a>
          )
        })}
      </div>
    </section>
  )
}
