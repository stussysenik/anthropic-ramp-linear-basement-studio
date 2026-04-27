import type { NoteRecord } from '@shared/schema'
import { nanoid } from 'nanoid'

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'into',
  'your',
  'have',
  'will',
  'been',
  'where',
  'when',
  'what',
  'while',
  'then',
  'than',
  'their',
  'about',
])

const accentFor = (value: string) => {
  const hash = Array.from(value).reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0,
  )
  return ['signal', 'ember', 'glacier'][hash % 3] ?? 'signal'
}

const extractTags = (value: string) => {
  const counts = new Map<string, number>()
  for (const token of value.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []) {
    if (STOP_WORDS.has(token)) {
      continue
    }
    counts.set(token, (counts.get(token) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 4)
    .map(([token]) => token)
}

const trimBody = (value: string, limit = 420) =>
  value.replace(/\s+/g, ' ').trim().slice(0, limit)

const readAsText = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

const extractPdfText = async (file: File) => {
  try {
    const pdfjs = await import('pdfjs-dist')
    const buffer = await file.arrayBuffer()
    const document = await pdfjs.getDocument({ data: buffer }).promise
    const pageCount = Math.min(document.numPages, 3)
    const chunks: string[] = []
    for (let pageIndex = 1; pageIndex <= pageCount; pageIndex += 1) {
      const page = await document.getPage(pageIndex)
      const content = await page.getTextContent()
      const text = content.items
        .map((item) =>
          typeof item === 'object' && 'str' in item ? String(item.str) : '',
        )
        .join(' ')
      chunks.push(text)
    }
    return trimBody(chunks.join(' '))
  } catch {
    return ''
  }
}

const createNote = ({
  title,
  body,
  kind,
  x,
  y,
  sourceName,
  assetUrl,
}: {
  title: string
  body: string
  kind: NoteRecord['kind']
  x: number
  y: number
  sourceName: string | null
  assetUrl: string | null
}): NoteRecord => {
  const dimensions =
    kind === 'pdf'
      ? { width: 420, height: 300 }
      : kind === 'image'
        ? { width: 360, height: 280 }
        : { width: 300, height: 220 }

  const normalizedBody = trimBody(body || title)

  return {
    id: nanoid(),
    title: title.trim() || 'Untitled note',
    body: normalizedBody,
    kind,
    accent: accentFor(title + normalizedBody),
    x,
    y,
    width: dimensions.width,
    height: dimensions.height,
    sourceName,
    assetUrl,
    tags: extractTags(`${title} ${normalizedBody} ${sourceName ?? ''}`),
    updatedAt: new Date().toISOString(),
  }
}

export const createTextNote = ({
  title,
  body,
  x,
  y,
}: {
  title: string
  body: string
  x: number
  y: number
}) =>
  createNote({
    title,
    body,
    kind: 'text',
    x,
    y,
    sourceName: null,
    assetUrl: null,
  })

export const createNoteFromFile = async ({
  file,
  x,
  y,
}: {
  file: File
  x: number
  y: number
}) => {
  if (file.type.startsWith('image/')) {
    const assetUrl = await readAsDataUrl(file)
    return createNote({
      title: file.name.replace(/\.[^.]+$/, ''),
      body: `Image asset imported from ${file.name}.`,
      kind: 'image',
      x,
      y,
      sourceName: file.name,
      assetUrl,
    })
  }

  if (file.type === 'application/pdf') {
    const [assetUrl, pdfText] = await Promise.all([
      readAsDataUrl(file),
      extractPdfText(file),
    ])
    return createNote({
      title: file.name.replace(/\.pdf$/i, ''),
      body: pdfText || `PDF imported from ${file.name}.`,
      kind: 'pdf',
      x,
      y,
      sourceName: file.name,
      assetUrl,
    })
  }

  const text = await readAsText(file)
  return createNote({
    title: file.name.replace(/\.[^.]+$/, ''),
    body: text,
    kind: 'text',
    x,
    y,
    sourceName: file.name,
    assetUrl: null,
  })
}
