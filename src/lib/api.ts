import {
  type EmbeddingRequest,
  embeddingRequestSchema,
  embeddingResponseSchema,
  systemStatusSchema,
} from '@shared/schema'

export const api = {
  async getSystemStatus() {
    const response = await fetch('/api/system/status')
    const payload = await response.json()
    return systemStatusSchema.parse(payload)
  },
  async embed(payload: EmbeddingRequest) {
    const request = embeddingRequestSchema.parse(payload)
    const response = await fetch('/api/ai/embed', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    })
    const body = await response.json()
    return embeddingResponseSchema.parse(body)
  },
}
