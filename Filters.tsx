import { levels, statuses } from '../shared/tickets'
import { Icon } from './Icons'
import type { Query } from './queue'

const ages = { '0-60': 'Under 1h', '60-240': '1–4h', '240-1440': '4–24h', '1440-': '24h or more' }
const names = { severity: 'Severity', status: 'Status', customer: 'Customer', age: 'Age' }

export function Filters({ query, customers, update, reset }: {
  query: Query
  customers: string[]
  update: (patch: Partial<Query>) => void
  reset: () => void
}) {
  const options = { severity: levels, status: statuses, customer: customers, age: Object.keys(ages) }
  return <div role="group" aria-label="Filter tickets" className="flex flex-wrap items-center gap-2 p-4">
    <span className="mr-2 hidden items-center gap-2 text-sm font-medium sm:flex"><Icon name="filter"/> Filters</span>
    {(['severity','status','customer','age'] as const).map(key =>
      <label key={key} className="relative flex-1 sm:flex-none">
        <span className="sr-only">{names[key]}</span>
        <select value={query[key]} className={query[key] ? 'active' : ''}
          onChange={event => {
            const value = event.target.value
            if (key === 'age' && !value) update({ age: '', severity: '' })
            else update({ [key]: value })
          }}>
          <option value="">{names[key]}</option>
          {options[key].map(value =>
            <option key={value} value={value}>{key === 'age' ? ages[value as keyof typeof ages] : value}</option>
          )}
        </select>
        <Icon name="down" className="pointer-events-none absolute top-2.5 right-2.5"/>
      </label>
    )}
    <button className="ml-auto px-2 py-2 text-sm font-semibold text-emerald-800 hover:underline disabled:text-slate-400"
      disabled={!query.severity && !query.status && !query.customer && !query.age} onClick={reset}>Clear filters</button>
  </div>
}
