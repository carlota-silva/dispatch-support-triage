import { useEffect, useState } from 'react'
import type { Status, Ticket } from '../../shared/tickets'

type Change = { kind: 'notes' | 'replies', text: string }
  | { kind: 'status', status: Status, prevention: string }
export type Save = (change: Change) => Promise<boolean>

export function useTicket(id: string, changed: (status: Ticket["status"]) => void) {
  const [ticket, setTicket] = useState<Ticket>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const url = '/api/tickets/' + encodeURIComponent(id)

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    async function read() {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)])
        })
        if (!response.ok) throw new Error()
        const result: Ticket = await response.json()
        if (!controller.signal.aborted) setTicket(result)
      } catch {
        if (!controller.signal.aborted) setError('Couldn’t load this ticket. Check the API connection.')
      }
    }
    void read()
    return () => controller.abort()
  }, [url, attempt])

  const save: Save = async ({ kind, ...body }) => {
    if (busy) return false
    setBusy(true)
    setError('')
    try {
      const response = await fetch(url + '/' + kind, {
        method: kind === 'status' ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000)
      })
      if (!response.ok) {
        const result: { error?: string } = await response.json()
        setError(result.error || 'Change rejected. Check your entry.')
        return false
      }
      const result: Ticket = await response.json()
      setTicket(result)
      if (kind !== "notes") changed(result.status)
      return true
    } catch {
      setError('Couldn’t confirm the change. Reload this ticket and check activity before retrying.')
      return false
    } finally {
      setBusy(false)
    }
  }
  return { ticket, error, busy, save, reload: () => setAttempt(n => n + 1) }
}
