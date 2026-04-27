import { z } from 'zod'

export const pointSchema = z.object({
  x: z.number(),
  y: z.number(),
})

export const aiModeSchema = z.enum(['local', 'cloud', 'hybrid'])

export const noteSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  kind: z.enum(['pdf', 'image', 'text']),
  accent: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  sourceName: z.string().nullable().default(null),
  assetUrl: z.string().nullable().default(null),
  tags: z.array(z.string()).default([]),
  updatedAt: z.string(),
})

export const workspaceSchema = z.object({
  notes: z.array(noteSchema),
  viewport: pointSchema.extend({
    zoom: z.number(),
  }),
})

export const systemStatusSchema = z.object({
  mode: z.enum(['mock', 'nim']),
  model: z.string(),
  machineProfile: z.enum(['average', 'high']),
  electricShapeUrl: z.string().nullable(),
  cloudAvailable: z.boolean(),
})

export const embeddingRequestSchema = z.object({
  inputs: z.array(z.string()).min(1),
  mode: z.enum(['query', 'passage']).default('passage'),
})

export const embeddingResponseSchema = z.object({
  mode: z.enum(['mock', 'nim']),
  model: z.string(),
  embeddings: z.array(z.array(z.number())),
})

export type AiMode = z.infer<typeof aiModeSchema>
export type NoteRecord = z.infer<typeof noteSchema>
export type WorkspaceRecord = z.infer<typeof workspaceSchema>
export type EmbeddingRequest = z.infer<typeof embeddingRequestSchema>
export type EmbeddingResponse = z.infer<typeof embeddingResponseSchema>
export type SystemStatus = z.infer<typeof systemStatusSchema>
