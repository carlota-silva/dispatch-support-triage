import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { createStore } from '../server/store'
import { bulkTriage } from '../server/triage'
import { ResponseTimer } from '../src/ResponseTimer'
import { markdown } from '../src/detail/ReproBuilder'

const now = Date.UTC(2026, 6, 8, 10)
const example = () => createStore(now).tickets.get('T-1042')!

it('retains a higher severity and leaves unmatched reports for review', () => {
  const urgent = { ...example(), subject: 'CSV export fails', description: 'All exports fail.' }
  const unknown = { ...example(), id: 'T-2000', subject: 'Missing image', description: 'Blank thumbnail.' }
  const result = bulkTriage(new Map([[urgent.id, urgent], [unknown.id, unknown]]), { dryRun: false })
  expect(result.applied).toBe(1)
  expect(urgent).toMatchObject({ severity: 'P1', queue: 'Platform' })
  expect(unknown).toMatchObject({ queue: 'Intake', activity: [] })
})

it('distinguishes the exact deadline, a breach and a reply before the deadline', () => {
  const ticket = example()
  const due = Date.parse(ticket.createdAt) + 15 * 60_000
  const render = (time: number) => renderToStaticMarkup(<ResponseTimer ticket={ticket} now={time}/>)
  expect(render(due)).toContain('00:00:00 left')
  expect(render(due + 1000)).toContain('00:00:01 over')
  ticket.firstResponseAt = new Date(due - 60000).toISOString()
  expect(render(due + 3600000)).toContain('Met · 14m')
})

it('numbers nonblank repro steps and preserves trace evidence', () => {
  const ticket = example()
  const block = markdown(ticket, {
    environment: 'UPS test store', steps: ' Select one order\n\nBuy a label ',
    expected: 'One label', actual: 'HTTP 503'
  })
  expect(block).toContain('1. Select one order\n2. Buy a label')
  expect(block).toContain('**Actual** HTTP 503')
  expect(block).toContain(ticket.correlationId)
  expect(block).toContain(ticket.log)
})
