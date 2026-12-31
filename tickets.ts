export const targets = { P1: 15, P2: 60, P3: 240, P4: 1440 } as const
export type Severity = keyof typeof targets
export const statuses = ['New', 'Investigating', 'Waiting', 'Resolved'] as const
export type Status = typeof statuses[number]
export type Queue = 'Intake' | 'Agent' | 'Shipping' | 'Integrations' | 'Platform'

export interface TicketSummary {
  id: string
  customer: string
  subject: string
  severity: Severity
  status: Status
  queue: Queue
  createdAt: string
  firstResponseAt: string | null
}

export interface Ticket extends TicketSummary {
  followUp?: FollowUp
  description: string
  environment: string
  correlationId: string
  log: string
  activity: {
    kind: 'note' | 'reply' | 'status'
    text: string
    at: string
  }[]
}

export interface FollowUp {
  id: string
  ticketId: string
  prevention: string
  queue: 'Platform'
  createdAt: string
}

export const levels = Object.keys(targets) as Severity[]
export interface TicketPage {
  items: TicketSummary[]
  total: number
  page: number
  limit: number
  customers: string[]
  counts: Record<Severity, number>
}

export const transitions: Record<Status, Status[]> = {
  New: ['Investigating', 'Resolved'],
  Investigating: ['Waiting', 'Resolved'],
  Waiting: ['Investigating', 'Resolved'],
  Resolved: []
}

