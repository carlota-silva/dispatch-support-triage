import { useEffect, useRef, useState } from 'react'
import type { Ticket } from '../../shared/tickets'
import { Priority } from '../SeverityMatrix'
import { ResponseTimer } from '../ResponseTimer'
import { Composer } from './Composer'
import { ReproBuilder } from './ReproBuilder'
import { StatusForm } from './StatusForm'
import { useTicket } from './useTicket'

function LiveTimer({ ticket }: { ticket: Ticket }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return <ResponseTimer ticket={ticket} now={now}/>
}

const labels = { note: 'Internal note', reply: 'Customer reply', status: 'Status changed' }
function Activity({ ticket }: { ticket: Ticket }) {
  return <section className="space-y-3" aria-live="polite">
    <h3>Activity</h3>
    {!ticket.activity.length && <p className="text-slate-500">No notes or replies yet.</p>}
    {[...ticket.activity].reverse().map((entry, index) =>
      <article key={ticket.activity.length - index} className={'rounded-lg p-3 ' +
        (entry.kind === 'note' ? 'bg-amber-50' : 'bg-slate-50')}>
        <div className="mb-1 flex flex-wrap justify-between gap-1 text-xs">
          <strong>{labels[entry.kind]}</strong>
          <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
        </div>
        <p className="whitespace-pre-wrap">{entry.text}</p>
      </article>)}
  </section>
}

function Evidence({ ticket }: { ticket: Ticket }) {
  return <section className="space-y-4">
    <div>
      <h3>{ticket.customer}</h3>
      <p className="mt-1 leading-relaxed">{ticket.description}</p>
    </div>
    <dl className="space-y-3">
      <div><dt>Environment</dt><dd>{ticket.environment}</dd></div>
      <div><dt>Correlation ID</dt><dd><code>{ticket.correlationId}</code></dd></div>
      <div><dt>Log excerpt</dt><dd>
        <pre className="mt-2 rounded-lg bg-[#172a30] p-4 text-xs leading-5 whitespace-pre-wrap text-emerald-100">{ticket.log}</pre>
      </dd></div>
    </dl>
    <ReproBuilder ticket={ticket}/>
  </section>
}

export function TicketDialog({ id, close, changed }: {
  id: string, close: () => void, changed: (status: Ticket["status"]) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { ticket, busy, error, save, reload } = useTicket(id, changed)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby="ticket-heading"
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            {id}
            {ticket && <>
              <Priority level={ticket.severity}/>{ticket.queue}
              <span className="status" data-status={ticket.status}>{ticket.status}</span>
              <LiveTimer ticket={ticket}/>
            </>}
          </div>
          <h2 id="ticket-heading" className="mt-2 text-xl font-semibold tracking-tight">{ticket?.subject ?? 'Ticket details'}</h2>
        </div>
        <button className="action" disabled={busy} onClick={close}>Close</button>
      </div>
      {error && <div role="alert" className="mt-2 flex flex-wrap items-center gap-3 text-red-800">
        {error}<button className="action" onClick={reload}>Reload ticket</button>
      </div>}
    </header>
    {!ticket && !error && <p className="message" role="status">Loading ticket…</p>}
    {ticket && <div className="grid md:grid-cols-2">
      <div className="min-w-0 space-y-6 p-5">
        <Evidence ticket={ticket}/>
        <Activity ticket={ticket}/>
      </div>
      <fieldset disabled={busy} aria-busy={busy} className="min-w-0 space-y-5 border-slate-200 p-5 md:border-l">
        {ticket.status === 'Resolved' ?
          <section className="rounded-lg bg-emerald-50 p-4">
            <h3>Resolved · Platform follow-up {ticket.followUp?.id}</h3>
            <p className="mt-2">{ticket.followUp?.prevention}</p>
          </section> : <>
            <Composer save={save} customer={ticket.customer}/>
            <hr className="border-slate-200"/>
            <StatusForm key={ticket.status} current={ticket.status} save={save}/>
          </>}
      </fieldset>
    </div>}
  </dialog>
}
