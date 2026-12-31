import { useEffect, useState } from 'react'
import type { TicketPage } from '../shared/tickets'

export type Sort = 'age' | 'severity' | 'customer' | 'status'
export interface Query {
  severity: string
  customer: string
  status: string
  age: string
  sort: Sort
  order: 'asc' | 'desc'
  page: number
}
export const initial: Query = {
  severity: '', customer: '', status: '', age: '', sort: 'age', order: 'asc', page: 1
}

function endpoint({ age, page, ...fields }: Query) {
  const params = new URLSearchParams({ page: String(page) })
  for (const [key, value] of Object.entries(fields)) {
    if (value) params.set(key, value)
  }
  const [min, max] = age.split('-')
  if (min) params.set('minAge', min)
  if (max) params.set('maxAge', max)
  return '/api/tickets?' + params
}

export function useQueue(query: Query) {
  const [data, setData] = useState<TicketPage>()
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [revision, setRevision] = useState(0)
  const url = endpoint(query)
  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort('timeout'), 10000)
    setState('loading')
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) throw new Error()
        const result: TicketPage = await response.json()
        if (controller.signal.aborted) return
        setData(result)
        setState('ready')
      } catch {
        if (controller.signal.reason !== 'cleanup') setState('error')
      } finally {
        clearTimeout(timeout)
      }
    }
    void load()
    return () => {
      controller.abort('cleanup')
      clearTimeout(timeout)
    }
  }, [url, revision])
  return { data, state, refresh: () => setRevision(n => n + 1) }
}
