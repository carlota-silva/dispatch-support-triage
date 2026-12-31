import { useRef, useState } from 'react'
import type { Ticket } from '../../shared/tickets'

export interface Repro {
  environment: string
  steps: string
  expected: string
  actual: string
}

export function markdown(ticket: Ticket, fields: Repro) {
  const steps = fields.steps.split('\n').map(line => line.trim()).filter(Boolean)
  return [
    '### ' + ticket.id + ' — ' + ticket.subject,
    '**Environment** ' + fields.environment.trim(),
    '**Steps to reproduce**',
    steps.map((step, index) => (index + 1) + '. ' + step).join('\n'),
    '**Expected** ' + fields.expected.trim(),
    '**Actual** ' + fields.actual.trim(),
    '**Correlation ID** `' + ticket.correlationId + '`',
    '```text\n' + ticket.log + '\n```'
  ].join('\n\n')
}

export function ReproBuilder({ ticket }: { ticket: Ticket }) {
  const [fields, setFields] = useState<Repro>({
    environment: ticket.environment, steps: '', expected: '', actual: ticket.description
  })
  const [message, setMessage] = useState('')
  const output = useRef<HTMLTextAreaElement>(null)
  const block = markdown(ticket, fields)
  const complete = Object.values(fields).every((value: string) => value.trim())
  async function copy() {
    try {
      await navigator.clipboard.writeText(block)
      setMessage('Markdown copied.')
    } catch {
      output.current?.focus()
      output.current?.select()
      setMessage('Copy the selected Markdown with Ctrl+C or ⌘C.')
    }
  }
  function field(key: keyof Repro, label: string, rows = 2) {
    return <label>{label}
      <textarea aria-label={label} rows={rows} required value={fields[key]} onChange={event => {
        setMessage('')
        setFields({ ...fields, [key]: event.target.value })
      }}/>
    </label>
  }
  return <details className="border-t border-slate-200 pt-4">
    <summary className="cursor-pointer font-semibold text-emerald-800">Minimal repro builder</summary>
    <div className="mt-4 space-y-3">
      {field('environment', 'Environment')}
      {field('steps', 'Steps • one per line', 3)}
      {field('expected', 'Expected result')}
      {field('actual', 'Actual result')}
      <label>Markdown preview
        <textarea aria-label="Markdown preview" readOnly ref={output} rows={7} className="font-mono text-xs" value={block}/>
      </label>
      <small>Includes the log and correlation ID. Review for personal data before sharing internally.</small>
      <button className="action" disabled={!complete} onClick={copy}>Copy Markdown</button>
      <p role="status">{message}</p>
    </div>
  </details>
}
