import { Hono } from 'hono'
import {
  embeddingRequestSchema,
  systemStatusSchema,
  workspaceSchema,
} from '../shared/schema'
import { embedWithNim } from './nim'

const now = new Date().toISOString()

const demoWorkspace = workspaceSchema.parse({
  viewport: {
    x: 0,
    y: 0,
    zoom: 1,
  },
  notes: [
    {
      id: 'spec-cluster',
      title: 'Semantic cluster',
      body: 'Pull notes together by meaning, not by color. Average-machine safe, worker-first.',
      kind: 'text',
      accent: 'signal',
      x: 0,
      y: 0,
      width: 280,
      height: 190,
      sourceName: 'seed.txt',
      assetUrl: null,
      tags: ['embeddings', 'layout'],
      updatedAt: now,
    },
    {
      id: 'pdf-brief',
      title: 'PDF brief',
      body: 'Basement polish, Linear speed, Anthropic-grade infra. Treat motion like data.',
      kind: 'pdf',
      accent: 'ember',
      x: 340,
      y: 120,
      width: 320,
      height: 220,
      sourceName: 'brief.pdf',
      assetUrl: null,
      tags: ['pdf', 'brief'],
      updatedAt: now,
    },
    {
      id: 'nim-cloud',
      title: 'NVIDIA NIM',
      body: 'Use cloud embeddings for heavy semantic work and keep interaction local-first.',
      kind: 'image',
      accent: 'glacier',
      x: -320,
      y: 180,
      width: 300,
      height: 210,
      sourceName: 'nim-shot.png',
      assetUrl: null,
      tags: ['nim', 'cloud'],
      updatedAt: now,
    },
  ],
})

const app = new Hono()

app.get('/api/system/status', (context) => {
  return context.json(
    systemStatusSchema.parse({
      mode: process.env.NIM_API_KEY ? 'nim' : 'mock',
      model:
        process.env.NIM_EMBEDDING_MODEL ?? 'nvidia/llama-nemotron-embed-1b-v2',
      machineProfile: 'average',
      electricShapeUrl: process.env.ELECTRIC_SHAPE_URL ?? null,
      cloudAvailable: Boolean(process.env.NIM_API_KEY),
    }),
  )
})

app.get('/api/workspace/demo', (context) => {
  return context.json(demoWorkspace)
})

app.post('/api/ai/embed', async (context) => {
  const payload = await context.req.json()
  const parsed = embeddingRequestSchema.parse(payload)
  const result = await embedWithNim(parsed)
  return context.json(result)
})

export type AppType = typeof app
export { app }
