import { levels, targets, type Severity, type TicketPage } from '../shared/tickets'
import { Icon } from './Icons'

const labels = { P1: 'Critical', P2: 'High', P3: 'Medium', P4: 'Low' }

export function Priority({ level }: { level: Severity }) {
  const strength = 4 - levels.indexOf(level)
  return <span className="priority" data-level={level}>
    <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15">
      {[1, 2, 3, 4].map(n => <rect key={n} x={4*n-4} y={15-3*n} rx=".7" width="3"
        height={n*3} fill="currentColor" opacity={n <= strength ? 1 : .22} />)}
    </svg>
    {level}
  </span>
}

export function SeverityMatrix({ counts, selected, select }: {
  counts: TicketPage['counts'] | undefined
  selected: string
  select: (level: string) => void
}) {
  return <section aria-label="Queue totals and first-response targets" className="grid grid-cols-2 gap-3 md:grid-cols-4">
    {levels.map(level => {
      const minutes = targets[level]
      return <button key={level} aria-pressed={selected === level}
        onClick={() => select(selected === level ? '' : level)}
        className="panel flex flex-wrap items-center justify-between gap-2 px-4 py-4 text-left hover:border-emerald-700 aria-pressed:border-emerald-700 aria-pressed:ring-1 aria-pressed:ring-emerald-700">
        <span className="flex flex-col gap-3">
          <span className="flex items-center gap-2 text-sm font-semibold"><Priority level={level}/>{labels[level]}</span>
          <span className="flex items-center gap-1.5 text-xs text-slate-600"><Icon name="clock"/>
            {minutes < 60 ? minutes + ' min' : minutes / 60 + ' hr'} target
          </span>
        </span>
        <span className="text-[30px] font-semibold tracking-tight">{counts?.[level] ?? '–'}<span className="sr-only"> tickets</span></span>
      </button>
    })}
  </section>
}
