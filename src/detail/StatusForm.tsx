import { useState } from 'react'
import { transitions, type Status } from '../../shared/tickets'
import type { Save } from './useTicket'

export function StatusForm({ current, save }: { current: Status, save: Save }) {
  const [next, setNext] = useState<Status>(current)
  const [prevention, setPrevention] = useState('')
  const resolving = next === 'Resolved'
  return <form className="space-y-3" onSubmit={event => {
    event.preventDefault()
    void save({kind: 'status', status: next, prevention: resolving ? prevention : ''})
  }}>
    <label>Ticket status
      <select aria-label="Ticket status" value={next} onChange={event => setNext(event.target.value as Status)}>
        {[current, ...transitions[current]].map(status => <option key={status}>{status}</option>)}
      </select>
    </label>
    {resolving && <label>Prevent recurrence
      <textarea aria-label="Prevent recurrence" required maxLength={2000} rows={3} value={prevention}
        placeholder="Alert on repeated label failures before the next dispatch window."
        onChange={event => setPrevention(event.target.value)}/>
      <small>Creates a follow-up for the platform team.</small>
    </label>}
    <button className="action" disabled={next === current || (resolving && !prevention.trim())}>
      {resolving ? 'Resolve and file follow-up' : 'Update status'}
    </button>
  </form>
}
