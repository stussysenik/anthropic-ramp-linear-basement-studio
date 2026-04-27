import type { NoteRecord } from '@shared/schema'

type ClusterRequest = {
  notes: NoteRecord[]
  embeddings: number[][]
}

type ClusterResponse = {
  positions: Array<{ id: string; x: number; y: number }>
}

const magnitude = (vector: number[]) =>
  Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0))

const cosine = (left: number[], right: number[]) => {
  const dot = left.reduce(
    (sum, value, index) => sum + value * (right[index] ?? 0),
    0,
  )
  const denom = magnitude(left) * magnitude(right) || 1
  return dot / denom
}

self.onmessage = (event: MessageEvent<ClusterRequest>) => {
  const { notes, embeddings } = event.data
  const positions = notes.map((note, index) => {
    const row = embeddings[index] ?? []
    const influence = embeddings.reduce((sum, candidate, candidateIndex) => {
      if (candidateIndex === index) {
        return sum
      }
      return sum + cosine(row, candidate)
    }, 0)
    const angle = (index / Math.max(notes.length, 1)) * Math.PI * 2
    const radius = 180 + influence * 90
    return {
      id: note.id,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius * 0.65,
    }
  })

  self.postMessage({ positions } satisfies ClusterResponse)
}
