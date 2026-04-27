type WorkerRequest = {
  id: string
  inputs: string[]
}

export type LocalEmbeddingsResult = {
  model: string
  runtime: 'transformers' | 'fallback'
  device: 'webgpu' | 'wasm' | 'hash'
  embeddings: number[][]
}

type WorkerResponse = WorkerRequest & LocalEmbeddingsResult

let workerPromise: Promise<Worker> | null = null

const getWorker = async () => {
  workerPromise ??= Promise.resolve(
    new Worker(new URL('../workers/embeddings.worker.ts', import.meta.url), {
      type: 'module',
    }),
  )
  return workerPromise
}

export const embedLocally = async (inputs: string[]) => {
  const worker = await getWorker()
  return new Promise<LocalEmbeddingsResult>((resolve) => {
    const id = crypto.randomUUID()
    const listener = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.id !== id) {
        return
      }
      worker.removeEventListener('message', listener)
      resolve({
        model: event.data.model,
        runtime: event.data.runtime,
        device: event.data.device,
        embeddings: event.data.embeddings,
      })
    }
    worker.addEventListener('message', listener)
    worker.postMessage({ id, inputs } satisfies WorkerRequest)
  })
}
