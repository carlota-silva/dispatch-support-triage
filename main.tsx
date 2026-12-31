import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { initial, useQueue, type Query } from './queue'
import { Brand, Icon } from './Icons'
import { Filters } from './Filters'
import { SeverityMatrix } from './SeverityMatrix'
import { TicketList } from './TicketList'
import { TicketDialog } from './detail/TicketDialog'
import './styles.css'

function Dashboard() {
  const [selected, select] = useState<string>()
  const [query, setQuery] = useState(initial)
  const { data, state, refresh } = useQueue(query)
  const update = (patch: Partial<Query>) => setQuery(previous => ({ ...previous, page: 1, ...patch }))
  const reset = () => update({ status: '', severity: '', customer: '', age: '' })
  const total = data && Object.values(data.counts).reduce((a,b) => a+b, 0)
  return <>
    <header className="border-b border-[#dde4e2] bg-white">
      <div className="wrap flex h-16 items-center gap-5">
        <Brand/>
        <span className="hidden border-l border-slate-200 pl-5 text-sm text-slate-600 sm:block">Support workspace</span>
        <span className="ml-auto flex items-center gap-2 text-sm text-slate-600">
          <span className="size-2 rounded-full bg-emerald-600" />Local
        </span>
        <span aria-label="Carlota Silva" className="grid size-8 place-items-center rounded-full bg-[#dcefec] text-xs font-bold text-emerald-900">CS</span>
      </div>
    </header>
    <main className="wrap py-8">
      <div className="mb-5 flex items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">Ticket queue
            {total !== undefined && <span className="rounded-lg bg-[#dfeae6] px-2.5 py-1 text-sm font-semibold tracking-normal text-[#21584d]">{total}</span>}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">First-response targets by severity</p>
        </div>
        <button className="action" disabled={state === 'loading'} onClick={refresh}>
          <Icon name="refresh" className={state === 'loading' ? 'animate-spin' : ''}/>Refresh
        </button>
      </div>
      <SeverityMatrix counts={data?.counts} selected={query.severity} select={severity => update({severity})}/>
      <section aria-label="Queue results" className="panel mt-6">
        <Filters query={query} customers={data?.customers ?? []} update={update} reset={reset}/>
        {state === 'error' ? <div className="message" role="alert">
          <strong>Couldn’t load tickets</strong>
          <p>Check that the local API is running. Your filters are saved.</p>
          <button className="action" onClick={refresh}>Try again</button>
        </div> : state === 'loading' || !data ? <div className="message" role="status">Loading tickets…</div>
          : data.items.length ? <TicketList open={select} data={data} query={query} update={update}/>
          : <div className="message" role="status">
            <Icon name="inbox" className="size-9 text-emerald-800"/>
            <strong>{total ? 'No matching tickets' : 'Your queue is clear'}</strong>
            {total ? <button className="action" onClick={reset}>Show all tickets</button>
              : <p>Refresh to check for new requests.</p>}
          </div>}
      </section>
    </main>
    {selected && <TicketDialog id={selected} close={() => select(undefined)}
      changed={status => { if (query.status && status !== query.status && data?.items.length === 1 && query.page > 1) update({page: query.page-1})
        else refresh() }}/>}
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><Dashboard/></StrictMode>)
