import { z } from 'zod'
import { statuses, type TicketPage, type Ticket, type TicketSummary } from '../shared/tickets'
import { severity } from './store'

export const filters = z.object({
  severity: severity.optional(),
  status: z.enum(statuses).optional(),
  customer: z.string().trim().optional(),
  minAge: z.coerce.number().nonnegative().optional(),
  maxAge: z.coerce.number().nonnegative().optional(),
  sort: z.enum(['age', 'customer', 'severity', 'status']).default('age'),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
}).strict()

function summary(t: Ticket): TicketSummary {
  const { id, customer, subject, severity, status, queue, createdAt, firstResponseAt } = t
  return { id, customer, subject, severity, status, queue, createdAt, firstResponseAt }
}

export function listTickets(all: Ticket[], q: z.infer<typeof filters>, now = Date.now()): TicketPage {
  const counts = { P1: 0, P2: 0, P3: 0, P4: 0 }
  for (const ticket of all) counts[ticket.severity]++
  const matches = all.filter(t => {
    const age = (now - Date.parse(t.createdAt)) / 60_000
    return (!q.severity || t.severity === q.severity)
      && (!q.status || t.status === q.status)
      && (!q.customer || t.customer.toLowerCase().includes(q.customer.toLowerCase()))
      && (q.minAge === undefined || age >= q.minAge)
      && (q.maxAge === undefined || age < q.maxAge)
  })
  matches.sort((a, b) => {
    const diff = q.sort === 'age'
      ? b.createdAt.localeCompare(a.createdAt)
      : a[q.sort].localeCompare(b[q.sort])
    return (q.order === 'desc' ? -diff : diff) || a.id.localeCompare(b.id)
  })
  const start = (q.page - 1) * q.limit
  return {
    counts, items: matches.slice(start, start + q.limit).map(summary),
    total: matches.length, page: q.page, limit: q.limit,
    customers: [...new Set(all.map(t => t.customer))].sort()
  }
}
