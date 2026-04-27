type WorkerRequest = {
  id: string
  inputs: string[]
}

type WorkerResponse = WorkerRequest & {
  model: string
  runtime: 'transformers' | 'fallback'
  device: 'webgpu' | 'wasm' | 'hash'
  embeddings: number[][]
}

type Extractor = (
  input: string,
  options: { pooling: 'mean'; normalize: boolean },
) => Promise<unknown>

const hashEmbedding = (input: string) => {
  let seed = 0
  for (const character of input) {
    seed = (seed * 31 + character.charCodeAt(0)) | 0
  }
  return Array.from({ length: 96 }, (_, index) => {
    const value =
      Math.sin(seed * 0.01 + index * 0.13) +
      Math.cos(seed * 0.002 + index * 0.07)
    return Number((value / 2).toFixed(6))
  })
}

const flattenTensor = (result: unknown): number[] => {
  if (
    typeof result === 'object' &&
    result !== null &&
    'data' in result &&
    ArrayBuffer.isView(result.data)
  ) {
    return Array.from(result.data as unknown as ArrayLike<number>)
  }
  if (Array.isArray(result)) {
    return result
      .flat(Infinity)
      .filter((value): value is number => typeof value === 'number')
  }
  return []
}

let extractorPromise: Promise<{
  extractor: Extractor
  model: string
  device: 'webgpu' | 'wasm'
} | null> | null = null

const getExtractor = async () => {
  extractorPromise ??= (async () => {
    try {
      const transformers = await import('@huggingface/transformers')
      transformers.env.allowRemoteModels = true
      transformers.env.useBrowserCache = true
      const device =
        typeof navigator !== 'undefined' && 'gpu' in navigator
          ? 'webgpu'
          : 'wasm'
      const model = 'Xenova/all-MiniLM-L6-v2'
      const extractor = (await transformers.pipeline(
        'feature-extraction',
        model,
        { device },
      )) as Extractor
      return { extractor, model, device }
    } catch {
      return null
    }
  })()
  return extractorPromise
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, inputs } = event.data
  const localModel = await getExtractor()

  if (!localModel) {
    self.postMessage({
      id,
      inputs,
      model: 'hash-fallback',
      runtime: 'fallback',
      device: 'hash',
      embeddings: inputs.map(hashEmbedding),
    } satisfies WorkerResponse)
    return
  }

  try {
    const embeddings = await Promise.all(
      inputs.map(async (input) => {
        const output = await localModel.extractor(input, {
          pooling: 'mean',
          normalize: true,
        })
        const vector = flattenTensor(output)
        return vector.length > 0 ? vector : hashEmbedding(input)
      }),
    )
    self.postMessage({
      id,
      inputs,
      model: localModel.model,
      runtime: 'transformers',
      device: localModel.device,
      embeddings,
    } satisfies WorkerResponse)
  } catch {
    self.postMessage({
      id,
      inputs,
      model: 'hash-fallback',
      runtime: 'fallback',
      device: 'hash',
      embeddings: inputs.map(hashEmbedding),
    } satisfies WorkerResponse)
  }
}
