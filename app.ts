import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { z } from 'zod'
import { statuses, transitions, type Ticket } from '../shared/tickets'
import { filters, listTickets } from './list'
import { bulkTriage, triageRequest } from './triage'
import { createStore } from './store'

const message = z.object({ text: z.string().trim().min(1).max(5000) }).strict()
const change = z.object({
  status: z.enum(statuses),
  prevention: z.string().trim().max(2000).optional()
}).strict()

export function createApp(store = createStore()) {
  const app = new Hono<{ Variables: { ticket: Ticket } }>().basePath('/api')
  app.use('*', logger())
  app.get('/health', c => c.json({ ok: true, tickets: store.tickets.size }))
  app.get('/follow-ups', c => c.json(store.followUps))
  app.post('/triage/bulk', async c => {
    const body = triageRequest.safeParse(await c.req.json<unknown>().catch(() => null))
    if (!body.success) {
      return c.json({ error: 'Use a JSON object with optional dryRun (boolean) and ticketIds (1–500 IDs).' }, 400)
    }
    return c.json(bulkTriage(store.tickets, body.data))
  })

  app.get('/tickets', c => {
    const query = filters.safeParse(c.req.query())
    if (!query.success) return c.json({ error: 'Invalid ticket filters or pagination.' }, 400)
    return c.json(listTickets([...store.tickets.values()], query.data))
  })

  app.use('/tickets/:id/*', async (c, next) => {
    const ticket = store.tickets.get(c.req.param('id'))
    if (!ticket) return c.json({ error: 'Ticket not found.' }, 404)
    c.set('ticket', ticket)
    await next()
  })
  app.get('/tickets/:id', c => c.json(c.get('ticket')))

  for (const kind of ['note', 'reply'] as const) {
    const route = kind === 'note' ? '/tickets/:id/notes' : '/tickets/:id/replies'
    app.post(route, async c => {
      const body = message.safeParse(await c.req.json<unknown>().catch(() => null))
      if (!body.success) return c.json({ error: 'Enter 1–5000 characters.' }, 400)
      const ticket = c.get('ticket')
      if (ticket.status === 'Resolved') return c.json({ error: 'Ticket already resolved.' }, 409)
      const at = new Date().toISOString()
      if (kind === 'reply') ticket.firstResponseAt ??= at
      ticket.activity.push({ kind, at, text: body.data.text })
      return c.json(ticket, 201)
    })
  }

  app.patch('/tickets/:id/status', async c => {
    const body = change.safeParse(await c.req.json<unknown>().catch(() => null))
    if (!body.success) return c.json({ error: 'Invalid status or prevention text.' }, 400)
    const { status, prevention } = body.data
    const ticket = c.get('ticket')
    if (!transitions[ticket.status].includes(status)) {
      return c.json({ error: 'Transition unavailable. Refresh the ticket.' }, 409)
    }
    const at = new Date().toISOString()
    if (status === 'Resolved') {
      if (!prevention) return c.json({ error: 'Describe how to prevent recurrence.' }, 422)
      const followUp = {
        id: 'PLAT-' + (store.followUps.length + 1), ticketId: ticket.id,
        prevention, queue: 'Platform' as const, createdAt: at
      }
      store.followUps.push(followUp)
      ticket.followUp = followUp
    }
    ticket.activity.push({ kind: 'status', at, text: ticket.status + ' → ' + status })
    ticket.status = status
    return c.json(ticket)
  })
  app.notFound(c => c.json({ error: 'Route not found.' }, 404))
  app.onError((error, c) => {
    console.error(c.req.method, c.req.path, error)
    return c.json({ error: 'Unexpected server error.' }, 500)
  })
  return app
}
