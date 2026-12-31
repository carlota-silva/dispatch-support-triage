import { afterEach, expect, it, vi } from 'vitest'
import { createApp } from '../server/app'
import { createStore } from '../server/store'

const start = Date.UTC(2026, 6, 8, 10)
const ticket = '/api/tickets/T-1042'
const bulk = '/api/triage/bulk'

function setup() {
  const store = createStore(start)
  const app = createApp(store)
  function write(path: string, data: unknown) {
    return app.request(path, {
      method: path.endsWith('/status') ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
  }
  return { app, store, write }
}

afterEach(() => { vi.useRealTimers() })

it('filters before pagination and keeps log data out of summaries', async () => {
  const { app } = setup()
  const path = '/api/tickets?severity=P1&status=New&sort=age&order=desc&limit=1'
  const first = await app.request(path)
  const second = await app.request(path + '&page=2')
  expect(await first.json()).toMatchObject({ total: 2, items: [{ id: 'T-1043' }] })
  const body: unknown = await second.json()
  expect(body).toMatchObject({ total: 2, items: [{ id: 'T-1042' }] })
  expect(body).not.toHaveProperty('items.0.log')
})

it('counts only the first public reply toward the response target', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(start)
  const { write, app } = setup()
  const note = await write(ticket + '/notes', { text: 'Batch 842 returned 503.' })
  expect(await note.json()).toMatchObject({ firstResponseAt: null })
  const first = await write(ticket + '/replies', { text: 'I’m checking the carrier record.' })
  expect(first.status).toBe(201)
  vi.advanceTimersByTime(60000)
  await write(ticket + '/replies', { text: 'We found the existing label.' })
  expect(await (await app.request(ticket)).json()).toMatchObject({
    firstResponseAt: new Date(start).toISOString()
  })
})

it('rejects blank prevention, then files one linked follow-up even on retry', async () => {
  const { write, app } = setup()
  const path = ticket + '/status'
  expect((await write(path, { status: 'Investigating' })).status).toBe(200)
  expect((await write(path, { status: 'Resolved', prevention: '  ' })).status).toBe(422)
  expect(await (await app.request('/api/follow-ups')).json()).toEqual([])
  const body = { status: 'Resolved', prevention: 'Alert on repeated carrier failures.' }
  const result = await write(path, body)
  expect(await result.json()).toMatchObject({ status: 'Resolved', followUp: { id: 'PLAT-1' } })
  expect((await write(path, body)).status).toBe(409)
  expect(await (await app.request('/api/follow-ups')).json()).toMatchObject([
    { id: 'PLAT-1', queue: 'Platform', ticketId: 'T-1042', prevention: body.prevention }
  ])
})

it('previews a pricing escalation by default without changing the store', async () => {
  const { write, store } = setup()
  const original = structuredClone(store)
  const result = await write(bulk, { ticketIds: ['T-1057'] })
  expect(await result.json()).toMatchObject({
    dryRun: true, applied: 0, changes: [{
      before: { queue: 'Intake', severity: 'P3' }, after: { queue: 'Agent', severity: 'P2' }
    }]
  })
  expect(store).toEqual(original)
})

it('rejects ambiguous bulk writes instead of widening their scope', async () => {
  const { write, store } = setup()
  const original = structuredClone(store)
  for (const body of [{ dryRun: 'false' }, { dryRun: false, ticketIds: [] },
    { dryRun: false, ticketId: 'T-1042' }]) {
    expect((await write(bulk, body)).status).toBe(400)
  }
  expect(store).toEqual(original)
})

it('deduplicates IDs, skips active work and never repeats a routing note', async () => {
  const { write, store } = setup()
  const body = { dryRun: false, ticketIds: ['T-1042', 'T-1042', 'T-1049', 'missing'] }
  const active = structuredClone(store.tickets.get('T-1049'))
  expect(await (await write(bulk, body)).json()).toMatchObject({ scanned: 3, applied: 1 })
  expect(await (await write(bulk, body)).json()).toMatchObject({ applied: 0 })
  expect(store.tickets.get('T-1049')).toEqual(active)
  expect(store.tickets.get('T-1042')).toMatchObject({
    queue: 'Shipping', severity: 'P1', firstResponseAt: null, activity: [{ kind: 'note' }]
  })
})
