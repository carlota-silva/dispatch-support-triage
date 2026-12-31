import { z } from 'zod'
import { levels, type Queue, type Severity, type Ticket } from '../shared/tickets'

export const triageRequest = z.object({
  dryRun: z.boolean().default(true),
  ticketIds: z.array(z.string().trim().min(1).max(64)).min(1).max(500).optional()
}).strict()

type Assignment = { severity: Severity, queue: Exclude<Queue, 'Intake'> }
type Rule = Assignment & { pattern: RegExp, reason: string }

// Prefer explicit impact over broad product terms. Only the first match owns the ticket.
const rules: Rule[] = [
  { severity: 'P1', queue: 'Shipping', pattern: /\b(all|every) label purchases? fail(s|ed)?\b/i,
    reason: 'Label purchases blocked across dispatch' },
  { severity: 'P1', queue: 'Agent', pattern: /confirms? refunds? without issuing|refund confirmations?.*none of the payments/i,
    reason: 'Refund confirmed without a corresponding payment' },
  { severity: 'P1', queue: 'Shipping', pattern: /no delivery options|nobody .* can check out/i,
    reason: 'Checkout blocked by missing delivery rates' },
  { severity: 'P2', queue: 'Agent', pattern: /quotes? full price|wrong price|incorrect discount/i,
    reason: 'Agent gives incorrect pricing to shoppers' },
  { severity: 'P2', queue: 'Integrations', pattern: /order imports? stop|disappear after sync|tracking emails? sent twice/i,
    reason: 'Order or notification sync failure' },
  { severity: 'P2', queue: 'Shipping', pattern: /customs .*missing|customs values are blank|label pdf clipped|returns portal rejects/i,
    reason: 'Shipping or returns workflow impaired' },
  { severity: 'P3', queue: 'Platform', pattern: /csv export|malformed csv/i,
    reason: 'Export formatting issue' },
  { severity: 'P3', queue: 'Agent', pattern: /pickup hours off|archived size chart|outdated answer/i,
    reason: 'Incorrect information in an agent answer' },
  { severity: 'P4', queue: 'Shipping', pattern: /packing slips?|barcode layout/i,
    reason: 'Shipping document customization' },
  { severity: 'P4', queue: 'Agent', pattern: /greeting|welcome message|include .*guide|hide discontinued/i,
    reason: 'Agent configuration request' }
]

function propose(ticket: Ticket) {
  const text = ticket.subject + ' ' + ticket.description
  const rule = rules.find(candidate => candidate.pattern.test(text))
  if (!rule) return

  // Intake may already carry a human escalation. Automation can raise urgency only.
  const preserve = levels.indexOf(ticket.severity) < levels.indexOf(rule.severity)
  const after: Assignment = {
    severity: preserve ? ticket.severity : rule.severity,
    queue: rule.queue
  }
  return {
    id: ticket.id,
    before: { severity: ticket.severity, queue: ticket.queue },
    after,
    reason: rule.reason + (preserve ? ' (higher priority retained)' : '')
  }
}

export function bulkTriage(tickets: Map<string, Ticket>, request: z.infer<typeof triageRequest>) {
  const { dryRun, ticketIds } = request
  const ids = new Set(ticketIds ?? tickets.keys())
  const changes: NonNullable<ReturnType<typeof propose>>[] = []
  const skipped: { id: string, reason: string }[] = []

  for (const id of ids) {
    const ticket = tickets.get(id)
    if (!ticket) {
      skipped.push({ id, reason: 'Ticket not found' })
      continue
    }
    if (ticket.status !== 'New' || ticket.queue !== 'Intake' || ticket.firstResponseAt) {
      skipped.push({ id, reason: 'Outside unanswered New intake' })
      continue
    }
    const change = propose(ticket)
    if (!change) {
      skipped.push({ id, reason: 'No matching rule. Review manually.' })
      continue
    }
    changes.push(change)
    if (dryRun) continue

    const { before, after, reason } = change
    Object.assign(ticket, after)
    ticket.activity.push({
      kind: 'note', at: new Date().toISOString(),
      text: `Bulk triage • ${before.severity} / ${before.queue} → ${after.severity} / ${after.queue}. ${reason}.`
    })
  }
  return {
    dryRun, scanned: ids.size, matched: changes.length,
    applied: dryRun ? 0 : changes.length, changes, skipped
  }
}
