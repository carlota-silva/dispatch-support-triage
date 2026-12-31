import { z } from 'zod'
import data from './tickets.json'
import { statuses, levels, type Ticket, type FollowUp } from '../shared/tickets'

export const severity = z.enum(levels)

const seed = z.object({
  id: z.string(),
  customer: z.string(),
  subject: z.string(),
  severity,
  ageMinutes: z.number().int().positive(),
  environment: z.string(),
  description: z.string(),
  log: z.string(),
  status: z.enum(statuses).default('New'),
  queue: z.enum(['Intake', 'Shipping', 'Integrations', 'Platform', 'Agent']).default('Intake'),
  reply: z.string().optional()
})

export function createStore(now = Date.now()) {
  const tickets = new Map<string, Ticket>()
  const followUps: FollowUp[] = []
  for (const { ageMinutes, reply, log, ...fields } of seed.array().parse(data)) {
    const opened = now - ageMinutes * 60_000
    const createdAt = new Date(opened).toISOString()
    const correlationId = 'req_' + fields.id.slice(2) + '_dispatch'
    const ticket: Ticket = {
      ...fields, createdAt, correlationId, activity: [], firstResponseAt: null,
      log: `${createdAt} ${correlationId} ${log}`
    }
    if (reply) {
      const at = new Date(opened + 10 * 60_000).toISOString()
      ticket.firstResponseAt = at
      ticket.activity.push({ kind: 'reply', text: reply, at })
    }
    tickets.set(ticket.id, ticket)
  }
  return { tickets, followUps }
}
