import { app } from './app'

const port = 8787

console.log(`Aether API listening on http://127.0.0.1:${port}`)

Bun.serve({
  port,
  fetch: app.fetch,
})
