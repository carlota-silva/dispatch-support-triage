import { useRef, useState } from 'react'
import type { Save } from './useTicket'

const replies = [
  ['First contact', 'Thanks for reporting this. I’m checking the request history now. I’ll share an update here, even if the investigation is still open.'],
  ['Request an example', 'Could you share one affected order number and the approximate time it happened, including your time zone? Please leave out names, addresses and payment details.'],
  ['Label purchase', 'Please hold off on buying the label again while I check whether the carrier created it. That will help avoid a second charge.'],
  ['Agent reply', 'Could you send the exact question and the answer the assistant gave? Please remove personal details. I’ll compare the answer with your store settings.'],
  ['Verify recovery', 'Could you try the same steps once and let me know what you see? If the issue returns, please include the time so I can trace that attempt.']
] as const

export function Composer({ save, customer }: { save: Save, customer: string }) {
  const [mode, setMode] = useState<'notes' | 'replies'>('replies')
  const [drafts, setDrafts] = useState({ notes: '', replies: '' })
  const editor = useRef<HTMLTextAreaElement>(null)
  const note = mode === 'notes'
  const text = drafts[mode]
  const edit = (value: string) => setDrafts(old => ({ ...old, [mode]: value }))
  function insert(value: string) {
    if (!value) return
    const start = editor.current?.selectionStart ?? text.length
    const end = editor.current?.selectionEnd ?? text.length
    const snippet = (text ? '' : 'Hi ' + customer + ' team,\n\n') + value
    edit(text.slice(0, start) + snippet + text.slice(end))
    requestAnimationFrame(() => {
      editor.current?.focus()
      editor.current?.setSelectionRange(start + snippet.length, start + snippet.length)
    })
  }
  return <form className="space-y-3" onSubmit={async event => {
    event.preventDefault()
    if (text.trim() && await save({ kind: mode, text })) edit('')
  }}>
    <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
      {(['replies', 'notes'] as const).map(kind =>
        <button key={kind} type="button" aria-pressed={kind === mode} onClick={() => setMode(kind)}
          className="flex-1 rounded-md py-2 font-semibold aria-pressed:bg-white aria-pressed:shadow-sm">
          {kind === 'notes' ? 'Internal note' : 'Customer reply'}
        </button>)}
    </div>
    {!note && <select aria-label="Insert saved reply" value="" onChange={event => insert(event.target.value)}>
      <option value="">Insert saved reply…</option>
      {replies.map(([label, body]) => <option key={label} value={body}>{label}</option>)}
    </select>}
    <textarea ref={editor} key={mode} rows={5} maxLength={5000} required
      aria-label={note ? 'Private note' : 'Reply text'} value={text} onChange={e => edit(e.target.value)}
      placeholder={note ? 'Observed 503 on batch 842. Next step is to check the carrier response.' : 'Write a reply or insert a saved response…'}/>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <small>{note ? 'Visible to support only' : 'Local record only. No email sent.'}</small>
      <button className="primary" disabled={!text.trim() || text.length > 5000}>{note ? 'Add note' : 'Log reply'}</button>
    </div>
  </form>
}
