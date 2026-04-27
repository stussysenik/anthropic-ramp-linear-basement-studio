import type { NoteRecord } from '@shared/schema'

type ClusterRequest = {
  notes: NoteRecord[]
  embeddings: number[][]
}

type ClusterResponse = {
  positions: Array<{ id: string; x: number; y: number }>
}

let workerPromise: Promise<Worker> | null = null

const getWorker = async () => {
  workerPromise ??= Promise.resolve(
    new Worker(new URL('../workers/cluster.worker.ts', import.meta.url), {
      type: 'module',
    }),
  )
  return workerPromise
}

export const clusterNotes = async (request: ClusterRequest) => {
  const worker = await getWorker()
  return new Promise<ClusterResponse>((resolve) => {
    const listener = (event: MessageEvent<ClusterResponse>) => {
      worker.removeEventListener('message', listener)
      resolve(event.data)
    }
    worker.addEventListener('message', listener)
    worker.postMessage(request)
  })
}
