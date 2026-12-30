import { formatBRL } from '../lib/format.js'

export default function FlavorCard({ flavor, onAddWhole, onStartHalf }) {
  return (
    <li
      data-flavor-code={flavor.codigo}
      className="group relative hover:z-10 flex min-w-0 flex-col rounded-[1.5rem] bg-cheese p-3 text-center shadow-[0_8px_24px_rgba(17,17,17,0.06)] ring-1 ring-charcoal/10 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(17,17,17,0.12)] motion-reduce:transform-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:rounded-[1.75rem] sm:p-5"
    >
      <article className="flex h-full min-w-0 flex-col items-center">
        <img
          src={flavor.imagem}
          alt={`Foto ilustrativa de pizza ${flavor.nome}`}
          width="512"
          height="512"
          loading="lazy"
          decoding="async"
          className="aspect-square w-full max-w-[10.5rem] -translate-y-2 scale-[1.2] object-contain drop-shadow-[0_12px_14px_rgba(17,17,17,0.16)] transition duration-500 ease-out group-hover:scale-[1.28] group-hover:rotate-[5deg] group-hover:drop-shadow-[0_22px_24px_rgba(17,17,17,0.22)] motion-reduce:transform-none motion-reduce:transition-none motion-reduce:group-hover:scale-[1.2] motion-reduce:group-hover:rotate-0 sm:max-w-[12.5rem]"
        />
        <h4 className="mt-4 break-words text-balance font-display text-base font-extrabold leading-tight tracking-[-0.02em] text-tomato-deep sm:text-xl">
          {flavor.nome}
        </h4>
        <p className="mt-2 break-words text-[0.8125rem] leading-relaxed text-secondary sm:text-sm">
          {flavor.descricao}
        </p>
        <p className="mt-auto pt-3 font-display text-base font-bold tracking-[-0.02em] text-charcoal sm:text-lg">
          {formatBRL(flavor.preco)}
        </p>
        <div className="mt-3 grid w-full gap-2">
          <button
            type="button"
            aria-label={`Pedir inteira: ${flavor.nome}`}
            onClick={() => onAddWhole?.(flavor)}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-tomato px-2.5 py-2 text-xs font-bold text-white shadow-[0_8px_20px_rgba(225,29,20,0.2)] transition-colors hover:bg-tomato-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none sm:text-sm"
          >
            Pedir inteira
          </button>
          <button
            type="button"
            aria-label={`Meio a meio: ${flavor.nome}`}
            onClick={() => onStartHalf?.(flavor)}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-transparent px-2.5 py-2 text-xs font-bold text-tomato-deep ring-1 ring-tomato transition-colors hover:bg-tomato/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none sm:text-sm"
          >
            Meio a meio
          </button>
        </div>
      </article>
    </li>
  )
}
