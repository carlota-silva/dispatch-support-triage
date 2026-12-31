import { targets, type TicketSummary } from '../shared/tickets'
import { Icon } from './Icons'

export function formatAge(ms: number) {
  const minutes = Math.max(0, Math.floor(ms / 60000))
  if (minutes < 1) return '<1m'
  if (minutes < 60) return minutes + 'm'
  return Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm'
}

function duration(ms: number) {
  const seconds = Math.ceil(Math.abs(ms) / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':')
}

export function ResponseTimer({ ticket, now }: { ticket: TicketSummary, now: number }) {
  const opened = Date.parse(ticket.createdAt)
  const replied = ticket.firstResponseAt !== null
  const elapsed = (ticket.firstResponseAt ? Date.parse(ticket.firstResponseAt) : now) - opened
  const remaining = targets[ticket.severity] * 60000 - elapsed
  const late = remaining < 0
  return <span className={'flex items-center gap-1.5 tabular-nums ' +
    (late ? 'font-semibold text-red-700' : replied ? 'text-emerald-800' : 'text-slate-700')}>
    <Icon name={replied ? 'check' : 'clock'}/>
    {replied ? (late ? 'Late reply · ' : 'Met · ') + formatAge(elapsed)
      : duration(remaining) + (late ? ' over' : ' left')}
  </span>
}
