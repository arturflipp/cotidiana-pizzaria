import { store } from '../data/menu.js'

const weekdayNumbers = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6
}

const weekdayNames = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
})

const toMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function getStoreStatus(now = new Date()) {
  const parts = formatter.formatToParts(now)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  const day = weekdayNumbers[values.weekday]
  const minutes = Number(values.hour) * 60 + Number(values.minute)
  const opensAt = toMinutes(store.abertura)
  const closesAt = toMinutes(store.fechamento)
  const isOpenDay = store.diasAbertos.includes(day)

  if (isOpenDay && minutes >= opensAt && minutes < closesAt) {
    return {
      isOpen: true,
      label: 'Aberto agora',
      detail: `pedidos até ${Number(store.fechamento.slice(0, 2))}h`
    }
  }

  if (isOpenDay && minutes < opensAt) {
    return {
      isOpen: false,
      label: 'Fechado agora',
      detail: `abre hoje às ${Number(store.abertura.slice(0, 2))}h`
    }
  }

  let nextDay = (day + 1) % 7
  while (!store.diasAbertos.includes(nextDay)) {
    nextDay = (nextDay + 1) % 7
  }

  return {
    isOpen: false,
    label: 'Fechado agora',
    detail: `abre ${weekdayNames[nextDay]} às ${Number(store.abertura.slice(0, 2))}h`
  }
}
