import {
  embeddingRequestSchema,
  embeddingResponseSchema,
} from '../shared/schema'

const FALLBACK_MODEL =
  process.env.NIM_EMBEDDING_MODEL ?? 'nvidia/llama-nemotron-embed-1b-v2'

const hashString = (input: string) => {
  let hash = 0
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) | 0
  }
  return Math.abs(hash)
}

const mockEmbedding = (input: string) => {
  const seed = hashString(input)
  return Array.from({ length: 64 }, (_, index) => {
    const value =
      Math.sin(seed * 0.013 + index * 0.37) +
      Math.cos(seed * 0.007 + index * 0.11)
    return Number((value / 2).toFixed(6))
  })
}

export const embedWithNim = async (payload: unknown) => {
  const parsed = embeddingRequestSchema.parse(payload)
  const baseUrl =
    process.env.NIM_BASE_URL ?? 'https://integrate.api.nvidia.com/v1'
  const apiKey = process.env.NIM_API_KEY

  if (!apiKey) {
    return embeddingResponseSchema.parse({
      mode: 'mock',
      model: FALLBACK_MODEL,
      embeddings: parsed.inputs.map(mockEmbedding),
    })
  }

  const model = `${FALLBACK_MODEL}-${parsed.mode}`
  const response = await fetch(`${baseUrl}/embeddings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: parsed.inputs,
      model,
      modality: 'text',
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`NIM embeddings failed: ${response.status} ${text}`)
  }

  const data = (await response.json()) as {
    data: Array<{ embedding: number[] }>
    model: string
  }

  return embeddingResponseSchema.parse({
    mode: 'nim',
    model: data.model,
    embeddings: data.data.map((item) => item.embedding),
  })
}
