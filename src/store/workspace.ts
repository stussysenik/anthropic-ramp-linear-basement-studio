import type { AiMode, NoteRecord, WorkspaceRecord } from '@shared/schema'
import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

export type CanvasNote = NoteRecord & {
  selected?: boolean
}

type Presence = {
  x: number
  y: number
  targetX: number
  targetY: number
}

type WorkspaceState = {
  ready: boolean
  notes: Record<string, CanvasNote>
  order: string[]
  viewport: WorkspaceRecord['viewport']
  activeNoteId: string | null
  aiMode: AiMode
  commandOpen: boolean
  draggingId: string | null
  presence: Presence
  hydrate: (workspace: WorkspaceRecord) => void
  setCommandOpen: (open: boolean) => void
  setAiMode: (mode: AiMode) => void
  focusNote: (id: string | null) => void
  addNote: (note: CanvasNote) => void
  removeNote: (id: string) => void
  moveNote: (id: string, x: number, y: number) => void
  positionNotes: (
    positions: Array<{ id: string; x: number; y: number }>,
  ) => void
  updateNoteBody: (
    id: string,
    patch: Pick<CanvasNote, 'title' | 'body'>,
  ) => void
  setViewport: (viewport: Partial<WorkspaceRecord['viewport']>) => void
  setDragging: (id: string | null) => void
  setPresenceTarget: (point: Pick<Presence, 'targetX' | 'targetY'>) => void
  tickPresence: (next: Pick<Presence, 'x' | 'y'>) => void
}

const toRecord = (notes: NoteRecord[]) =>
  Object.fromEntries(notes.map((note) => [note.id, note])) as Record<
    string,
    CanvasNote
  >

export const useWorkspaceStore = create<WorkspaceState>()(
  subscribeWithSelector((set) => ({
    ready: false,
    notes: {},
    order: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    activeNoteId: null,
    aiMode: 'hybrid',
    commandOpen: false,
    draggingId: null,
    presence: {
      x: 120,
      y: 120,
      targetX: 120,
      targetY: 120,
    },
    hydrate: (workspace) =>
      set((state) => ({
        ready: true,
        notes: toRecord(workspace.notes),
        order: workspace.notes.map((note) => note.id),
        viewport: workspace.viewport,
        activeNoteId: state.activeNoteId ?? workspace.notes[0]?.id ?? null,
      })),
    setCommandOpen: (commandOpen) => set({ commandOpen }),
    setAiMode: (aiMode) => set({ aiMode }),
    focusNote: (activeNoteId) => set({ activeNoteId }),
    addNote: (note) =>
      set((state) => ({
        notes: {
          ...state.notes,
          [note.id]: note,
        },
        order: [note.id, ...state.order.filter((id) => id !== note.id)],
        activeNoteId: note.id,
      })),
    removeNote: (id) =>
      set((state) => {
        const nextNotes = { ...state.notes }
        delete nextNotes[id]
        const nextOrder = state.order.filter((entry) => entry !== id)
        return {
          notes: nextNotes,
          order: nextOrder,
          activeNoteId:
            state.activeNoteId === id
              ? (nextOrder[0] ?? null)
              : state.activeNoteId,
        }
      }),
    moveNote: (id, x, y) =>
      set((state) => ({
        notes: {
          ...state.notes,
          [id]: {
            ...state.notes[id],
            x,
            y,
            updatedAt: new Date().toISOString(),
          },
        },
      })),
    positionNotes: (positions) =>
      set((state) => {
        const nextNotes = { ...state.notes }
        for (const position of positions) {
          const note = nextNotes[position.id]
          if (!note) {
            continue
          }
          nextNotes[position.id] = {
            ...note,
            x: position.x,
            y: position.y,
            updatedAt: new Date().toISOString(),
          }
        }
        return { notes: nextNotes }
      }),
    updateNoteBody: (id, patch) =>
      set((state) => ({
        notes: {
          ...state.notes,
          [id]: {
            ...state.notes[id],
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        },
      })),
    setViewport: (viewport) =>
      set((state) => ({
        viewport: {
          ...state.viewport,
          ...viewport,
        },
      })),
    setDragging: (draggingId) => set({ draggingId }),
    setPresenceTarget: ({ targetX, targetY }) =>
      set((state) => ({
        presence: {
          ...state.presence,
          targetX,
          targetY,
        },
      })),
    tickPresence: ({ x, y }) =>
      set((state) => ({
        presence: {
          ...state.presence,
          x,
          y,
        },
      })),
  })),
)
