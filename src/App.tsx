import type { AiMode } from '@shared/schema'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { CaptureDock } from '@/components/capture-dock'
import { CommandCenter } from '@/components/command-center'
import { WorkspaceCanvas } from '@/components/workspace-canvas'
import { api } from '@/lib/api'
import { clusterNotes } from '@/lib/cluster'
import { createNoteFromFile, createTextNote } from '@/lib/ingest'
import { embedLocally } from '@/lib/local-ai'
import {
  connectElectricShape,
  deleteNote,
  loadWorkspace,
  saveViewport,
  upsertNote,
} from '@/lib/pglite'
import { useWorkspaceStore } from '@/store/workspace'

const App = () => {
  const hydrate = useWorkspaceStore((state) => state.hydrate)
  const ready = useWorkspaceStore((state) => state.ready)
  const order = useWorkspaceStore((state) => state.order)
  const noteMap = useWorkspaceStore((state) => state.notes)
  const viewport = useWorkspaceStore((state) => state.viewport)
  const activeNoteId = useWorkspaceStore((state) => state.activeNoteId)
  const activeNote = useWorkspaceStore((state) =>
    activeNoteId ? state.notes[activeNoteId] : null,
  )
  const aiMode = useWorkspaceStore((state) => state.aiMode)
  const setAiMode = useWorkspaceStore((state) => state.setAiMode)
  const setCommandOpen = useWorkspaceStore((state) => state.setCommandOpen)
  const addNote = useWorkspaceStore((state) => state.addNote)
  const removeNote = useWorkspaceStore((state) => state.removeNote)
  const positionNotes = useWorkspaceStore((state) => state.positionNotes)
  const [clusterSummary, setClusterSummary] = useState(
    'Hybrid mode will place notes locally and refine when cloud is available.',
  )
  const [isClustering, setIsClustering] = useState(false)
  const [isIngesting, setIsIngesting] = useState(false)
  const notes = useMemo(
    () => order.flatMap((id) => (noteMap[id] ? [noteMap[id]] : [])),
    [noteMap, order],
  )

  const workspaceQuery = useQuery({
    queryKey: ['workspace'],
    queryFn: loadWorkspace,
  })

  const statusQuery = useQuery({
    queryKey: ['system-status'],
    queryFn: api.getSystemStatus,
  })

  useEffect(() => {
    if (workspaceQuery.data) {
      hydrate(workspaceQuery.data)
    }
  }, [hydrate, workspaceQuery.data])

  useEffect(() => {
    void connectElectricShape()
  }, [])

  useEffect(() => {
    if (!ready) {
      return
    }
    const timeout = window.setTimeout(() => {
      void Promise.all(notes.map((note) => upsertNote(note)))
      void saveViewport(viewport)
    }, 180)

    return () => window.clearTimeout(timeout)
  }, [notes, ready, viewport])

  const fallbackSpawnPoint = useMemo(
    () => ({
      x: (180 - viewport.x) / Math.max(viewport.zoom, 0.001),
      y: (180 - viewport.y) / Math.max(viewport.zoom, 0.001),
    }),
    [viewport.x, viewport.y, viewport.zoom],
  )

  const ingestTextNote = (
    title: string,
    body: string,
    point = fallbackSpawnPoint,
  ) => {
    const nextNote = createTextNote({
      title: title.trim() || body.slice(0, 42) || 'Untitled note',
      body,
      x: point.x,
      y: point.y,
    })
    addNote(nextNote)
    void upsertNote(nextNote)
    setClusterSummary(`Captured ${nextNote.title} locally.`)
  }

  const ingestFiles = async (files: File[], point = fallbackSpawnPoint) => {
    if (files.length === 0) {
      return
    }
    setIsIngesting(true)
    try {
      for (const [index, file] of files.entries()) {
        const note = await createNoteFromFile({
          file,
          x: point.x + index * 32,
          y: point.y + index * 24,
        })
        addNote(note)
        void upsertNote(note)
      }
      setClusterSummary(
        `Imported ${files.length} file${files.length > 1 ? 's' : ''} into the workspace.`,
      )
    } finally {
      setIsIngesting(false)
    }
  }

  const applyCluster = async ({
    embeddings,
    label,
  }: {
    embeddings: number[][]
    label: string
  }) => {
    const clustered = await clusterNotes({ notes, embeddings })
    positionNotes(
      clustered.positions.map((position) => ({
        id: position.id,
        x: position.x + window.innerWidth * 0.16,
        y: position.y + window.innerHeight * 0.18,
      })),
    )
    setClusterSummary(label)
  }

  const runClustering = async () => {
    if (notes.length === 0 || isClustering) {
      return
    }
    setIsClustering(true)
    try {
      const inputs = notes.map(
        (note) => `${note.title}\n${note.body}\n${note.tags.join(' ')}`,
      )

      if (aiMode === 'local') {
        const local = await embedLocally(inputs)
        await applyCluster({
          embeddings: local.embeddings,
          label: `Local cluster via ${local.model} on ${local.device}.`,
        })
        return
      }

      if (aiMode === 'cloud') {
        const cloud = await api.embed({ inputs, mode: 'passage' })
        await applyCluster({
          embeddings: cloud.embeddings,
          label: `Cloud cluster via ${cloud.model}.`,
        })
        return
      }

      const local = await embedLocally(inputs)
      await applyCluster({
        embeddings: local.embeddings,
        label: `Hybrid pass 1: ${local.runtime} local embeddings on ${local.device}.`,
      })

      if (statusQuery.data?.cloudAvailable) {
        const cloud = await api.embed({ inputs, mode: 'passage' })
        await applyCluster({
          embeddings: cloud.embeddings,
          label: `Hybrid refined with ${cloud.model}.`,
        })
      }
    } catch (error) {
      setClusterSummary(
        error instanceof Error
          ? error.message
          : 'Clustering failed unexpectedly.',
      )
    } finally {
      setIsClustering(false)
    }
  }

  return (
    <main className="app-shell">
      <CommandCenter />
      <header className="app-header">
        <div className="app-header__copy">
          <span className="eyebrow">Aether</span>
          <h1>Aether</h1>
          <p>
            Local research canvas for text, PDFs, and images. Search locally,
            cluster when needed, and keep the board where you left it.
          </p>
        </div>
        <div className="app-header__actions">
          <button
            type="button"
            className="button"
            onClick={() => setCommandOpen(true)}
          >
            Search notes
          </button>
          <span className="app-header__hint">Cmd/Ctrl+K</span>
        </div>
      </header>
      <div className="app-body">
        <div className="workspace-main">
          {ready ? (
            <WorkspaceCanvas
              onCreateBlankNote={ingestTextNote.bind(null, 'Scratch note', '')}
              onDropFiles={(files, point) => {
                void ingestFiles(files, point)
              }}
              onDropText={(text, point) =>
                ingestTextNote('Dropped text', text, point)
              }
              onDeleteNote={(id) => {
                removeNote(id)
                void deleteNote(id)
              }}
            />
          ) : (
            <section className="loading-state">
              <h2>Booting local workspace…</h2>
              <p>
                Hydrating IndexedDB-backed Postgres and preparing the command
                graph.
              </p>
            </section>
          )}
        </div>
        <aside className="workspace-rail">
          <CaptureDock
            aiMode={aiMode}
            clusterSummary={clusterSummary}
            cloudAvailable={Boolean(statusQuery.data?.cloudAvailable)}
            ingesting={isIngesting}
            clustering={isClustering}
            onAiModeChange={(mode: AiMode) => {
              setAiMode(mode)
              setClusterSummary(
                mode === 'local'
                  ? 'Local embeddings stay on-device.'
                  : mode === 'cloud'
                    ? 'Cloud clustering will use NVIDIA NIM only.'
                    : 'Hybrid mode will place notes locally and refine when cloud is available.',
              )
            }}
            onCreateTextNote={ingestTextNote}
            onFilesSelected={(files) => {
              void ingestFiles(Array.from(files ?? []))
            }}
            onCluster={() => {
              void runClustering()
            }}
          />
          <section className="meta-panel" aria-label="Workspace summary">
            <div className="meta-row">
              <span>Cloud</span>
              <strong>
                {statusQuery.data?.cloudAvailable ? 'NVIDIA NIM' : 'Mock only'}
              </strong>
            </div>
            <div className="meta-row">
              <span>Model</span>
              <strong>
                {statusQuery.data?.model ?? 'nvidia/llama-nemotron-embed-1b-v2'}
              </strong>
            </div>
            <div className="meta-row">
              <span>Mode</span>
              <strong>{aiMode}</strong>
            </div>
            <div className="meta-row">
              <span>Selected</span>
              <strong>{activeNote?.title ?? 'None selected'}</strong>
            </div>
          </section>
        </aside>
      </div>
    </main>
  )
}

export default App
