import { serve } from '@hono/node-server'
import { createApp } from './app'

serve({ fetch: createApp().fetch, hostname: '127.0.0.1', port: 3000 }, () => {
  console.log('Triage API listening at http://127.0.0.1:3000/api')
})
