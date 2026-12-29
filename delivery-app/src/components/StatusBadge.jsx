import { cn } from '../lib/utils.js'

export default function StatusBadge({ status }) {
  return (
    <div
      role="status"
      className={cn(
        'inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold leading-none sm:text-sm',
        status.isOpen ? 'bg-basil-soft text-basil-deep' : 'bg-charcoal/10 text-charcoal'
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-2 shrink-0 rounded-full', status.isOpen ? 'bg-basil' : 'bg-secondary')}
      />
      <span>{`${status.label} • ${status.detail}`}</span>
    </div>
  )
}
