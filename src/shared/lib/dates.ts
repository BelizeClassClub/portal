// Date-only values (YYYY-MM-DD) are compared as local calendar days, never as UTC instants.

export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function todayDateOnly(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function daysUntil(value: string): number {
  const ms = parseDateOnly(value).getTime() - todayDateOnly().getTime()
  return Math.round(ms / 86_400_000)
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(value: string | null | undefined): string {
  return value ? dateFormatter.format(parseDateOnly(value)) : '-'
}

export function formatDateTime(value: string): string {
  return dateTimeFormatter.format(new Date(value))
}
