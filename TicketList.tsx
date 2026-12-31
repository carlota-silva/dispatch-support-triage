import { useEffect, useState } from 'react'
import type { TicketPage } from '../shared/tickets'
import { Icon } from './Icons'
import { Priority } from './SeverityMatrix'
import { formatAge, ResponseTimer } from './ResponseTimer'
import type { Query, Sort } from './queue'

export function TicketList({ data, query, update, open }: {
  open: (id: string) => void
  data: TicketPage
  query: Query
  update: (patch: Partial<Query>) => void
}) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const { page, limit, total } = data
  const pages = Math.ceil(total / limit)
  function heading(key: Sort, label: string) {
    const active = query.sort === key
    const ascending = query.order === 'asc'
    return <th scope="col" aria-sort={active ? ascending ? 'ascending' : 'descending' : undefined}>
      <button className="flex items-center gap-1 py-3 hover:text-emerald-800"
        onClick={() => update({ sort: key, order: active && ascending ? 'desc' : 'asc' })}>
        {label}<Icon name={active ? 'up' : 'sort'} className={'size-3.5 ' +
          (active ? ascending ? 'text-emerald-800' : 'rotate-180 text-emerald-800' : 'text-slate-400')}/>
      </button>
    </th>
  }

  return <>
    <div tabIndex={0} role="region" aria-label="Tickets, scroll horizontally for more columns" className="overflow-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Support tickets and first-response times</caption>
        <thead><tr>
          <th scope="col">Ticket</th>
          {heading('severity', 'Severity')}
          {heading('customer', 'Customer')}
          {heading('status', 'Status')}
          {heading('age', 'Age')}
          <th scope="col">First response</th>
        </tr></thead>
        <tbody>
          {data.items.map(ticket => <tr key={ticket.id}>
            <th scope="row" className="min-w-64 font-semibold">
              <button className="text-left hover:text-emerald-800 hover:underline" aria-haspopup="dialog"
                onClick={() => open(ticket.id)}>{ticket.subject}</button>
              <span className="mt-1 block text-xs font-normal text-slate-500">{ticket.id} · {ticket.queue}</span>
            </th>
            <td><Priority level={ticket.severity}/></td>
            <td>{ticket.customer}</td>
            <td><span className="status" data-status={ticket.status}>{ticket.status}</span></td>
            <td className="text-slate-600">{formatAge(now - Date.parse(ticket.createdAt))}</td>
            <td><ResponseTimer ticket={ticket} now={now}/></td>
          </tr>)}
        </tbody>
      </table>
    </div>
    <nav aria-label="Ticket pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4 text-sm">
      <span role="status">{(page-1)*limit+1}–{Math.min(page*limit,total)} of {total} tickets</span>
      <div className="flex items-center gap-3">
        <button className="action" disabled={page === 1} onClick={() => update({page: page-1})}>Previous</button>
        {page} / {pages}
        <button className="action" disabled={page === pages} onClick={() => update({page: page+1})}>Next</button>
      </div>
    </nav>
  </>
}
