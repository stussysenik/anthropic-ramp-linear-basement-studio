import { PGlite } from '@electric-sql/pglite'
import {
  electricSync,
  type SyncNamespaceObj,
  type SyncShapeToTableResult,
} from '@electric-sql/pglite-sync'
import type { NoteRecord, WorkspaceRecord } from '@shared/schema'

const STORAGE_KEY = 'idb://aether-workspace'

const seedNotes: NoteRecord[] = [
  {
    id: 'spec-cluster',
    title: 'Semantic cluster',
    body: 'Pull notes together by meaning, not by color. Average-machine safe, worker-first.',
    kind: 'text',
    accent: 'signal',
    x: -200,
    y: -40,
    width: 280,
    height: 190,
    sourceName: 'seed.txt',
    assetUrl: null,
    tags: ['embeddings', 'layout', 'worker'],
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'pdf-brief',
    title: 'PDF brief',
    body: 'Basement polish, Linear speed, Anthropic-grade infra. Treat motion like data.',
    kind: 'pdf',
    accent: 'ember',
    x: 220,
    y: 120,
    width: 320,
    height: 220,
    sourceName: 'brief.pdf',
    assetUrl: null,
    tags: ['pdf', 'product', 'brief'],
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'nim-cloud',
    title: 'NVIDIA NIM',
    body: 'Use cloud embeddings for heavy semantic work and keep interaction local-first.',
    kind: 'image',
    accent: 'glacier',
    x: 80,
    y: -220,
    width: 300,
    height: 210,
    sourceName: 'nim-shot.png',
    assetUrl: null,
    tags: ['nim', 'cloud', 'semantic'],
    updatedAt: new Date().toISOString(),
  },
]

type ElectricDb = PGlite & {
  electric: SyncNamespaceObj
}

type NoteRow = {
  id: string
  title: string
  body: string
  kind: NoteRecord['kind']
  accent: string
  x: number
  y: number
  width: number
  height: number
  source_name: string | null
  asset_url: string | null
  tags_json: string | null
  updated_at: string
}

let dbPromise: Promise<ElectricDb> | null = null

const getDb = () => {
  dbPromise ??= PGlite.create(STORAGE_KEY, {
    extensions: {
      electric: electricSync(),
    },
  }) as Promise<ElectricDb>
  return dbPromise
}

const noteToRowValues = (note: NoteRecord) => [
  note.id,
  note.title,
  note.body,
  note.kind,
  note.accent,
  note.x,
  note.y,
  note.width,
  note.height,
  note.sourceName,
  note.assetUrl,
  JSON.stringify(note.tags),
  note.updatedAt,
]

const rowToNote = (row: NoteRow): NoteRecord => ({
  id: row.id,
  title: row.title,
  body: row.body,
  kind: row.kind,
  accent: row.accent,
  x: row.x,
  y: row.y,
  width: row.width,
  height: row.height,
  sourceName: row.source_name,
  assetUrl: row.asset_url,
  tags: row.tags_json ? (JSON.parse(row.tags_json) as string[]) : [],
  updatedAt: row.updated_at,
})

const seedWorkspace = async (db: ElectricDb) => {
  for (const note of seedNotes) {
    await db.query(
      `INSERT INTO notes (
        id, title, body, kind, accent, x, y, width, height, source_name, asset_url, tags_json, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      noteToRowValues(note),
    )
  }
}

const ensureSchema = async () => {
  const db = await getDb()
  await db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      kind TEXT NOT NULL,
      accent TEXT NOT NULL,
      x DOUBLE PRECISION NOT NULL,
      y DOUBLE PRECISION NOT NULL,
      width DOUBLE PRECISION NOT NULL,
      height DOUBLE PRECISION NOT NULL,
      source_name TEXT,
      asset_url TEXT,
      tags_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    ALTER TABLE notes ADD COLUMN IF NOT EXISTS source_name TEXT;
    ALTER TABLE notes ADD COLUMN IF NOT EXISTS asset_url TEXT;
    ALTER TABLE notes ADD COLUMN IF NOT EXISTS tags_json TEXT NOT NULL DEFAULT '[]';

    CREATE TABLE IF NOT EXISTS workspace_state (
      id INTEGER PRIMARY KEY,
      x DOUBLE PRECISION NOT NULL,
      y DOUBLE PRECISION NOT NULL,
      zoom DOUBLE PRECISION NOT NULL
    );
  `)

  const countResult = await db.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM notes',
  )
  if (Number(countResult.rows[0]?.count ?? '0') === 0) {
    await seedWorkspace(db)
  }

  const viewportResult = await db.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM workspace_state',
  )
  if (Number(viewportResult.rows[0]?.count ?? '0') === 0) {
    await db.query(
      'INSERT INTO workspace_state (id, x, y, zoom) VALUES (1, 0, 0, 1)',
    )
  }

  return db
}

export const loadWorkspace = async (): Promise<WorkspaceRecord> => {
  const db = await ensureSchema()
  const notesResult = await db.query<NoteRow>(
    'SELECT * FROM notes ORDER BY updated_at DESC',
  )

  const viewportResult = await db.query<{ x: number; y: number; zoom: number }>(
    'SELECT x, y, zoom FROM workspace_state WHERE id = 1',
  )

  return {
    notes: notesResult.rows.map(rowToNote),
    viewport: viewportResult.rows[0] ?? { x: 0, y: 0, zoom: 1 },
  }
}

export const searchNotes = async (query: string): Promise<NoteRecord[]> => {
  const db = await ensureSchema()
  const term = query.trim().toLowerCase()
  const sql = term
    ? `SELECT * FROM notes
       WHERE LOWER(
         title || ' ' || body || ' ' || COALESCE(source_name, '') || ' ' || COALESCE(tags_json, '')
       ) LIKE $1
       ORDER BY updated_at DESC
       LIMIT 12`
    : 'SELECT * FROM notes ORDER BY updated_at DESC LIMIT 12'
  const values = term ? [`%${term}%`] : []
  const result = await db.query<NoteRow>(sql, values)
  return result.rows.map(rowToNote)
}

export const upsertNote = async (note: NoteRecord) => {
  const db = await ensureSchema()
  await db.query(
    `INSERT INTO notes (
      id, title, body, kind, accent, x, y, width, height, source_name, asset_url, tags_json, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     ON CONFLICT (id) DO UPDATE SET
       title = EXCLUDED.title,
       body = EXCLUDED.body,
       kind = EXCLUDED.kind,
       accent = EXCLUDED.accent,
       x = EXCLUDED.x,
       y = EXCLUDED.y,
       width = EXCLUDED.width,
       height = EXCLUDED.height,
       source_name = EXCLUDED.source_name,
       asset_url = EXCLUDED.asset_url,
       tags_json = EXCLUDED.tags_json,
       updated_at = EXCLUDED.updated_at`,
    noteToRowValues(note),
  )
}

export const deleteNote = async (id: string) => {
  const db = await ensureSchema()
  await db.query('DELETE FROM notes WHERE id = $1', [id])
}

export const saveViewport = async (viewport: WorkspaceRecord['viewport']) => {
  const db = await ensureSchema()
  await db.query(
    'UPDATE workspace_state SET x = $1, y = $2, zoom = $3 WHERE id = 1',
    [viewport.x, viewport.y, viewport.zoom],
  )
}

export const connectElectricShape =
  async (): Promise<SyncShapeToTableResult | null> => {
    const shapeUrl = import.meta.env.VITE_ELECTRIC_SHAPE_URL as
      | string
      | undefined
    if (!shapeUrl) {
      return null
    }

    const db = await ensureSchema()
    return db.electric.syncShapeToTable({
      shape: { url: shapeUrl },
      shapeKey: 'notes',
      table: 'notes',
      primaryKey: ['id'],
      onError: (error: unknown) => {
        console.error('Electric sync error', error)
      },
    })
  }
