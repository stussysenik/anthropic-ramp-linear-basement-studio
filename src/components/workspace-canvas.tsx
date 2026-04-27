import { useLayoutEffect, useRef } from 'react'
import type { CanvasNote } from '@/store/workspace'
import { useWorkspaceStore } from '@/store/workspace'

type WorldPoint = {
  x: number
  y: number
}

type WorkspaceCanvasProps = {
  onCreateBlankNote: (point: WorldPoint) => void
  onDropFiles: (files: File[], point: WorldPoint) => void
  onDropText: (text: string, point: WorldPoint) => void
  onDeleteNote: (id: string) => void
}

type NoteCardProps = {
  note: CanvasNote
}

const accentClass = (accent: string) => {
  switch (accent) {
    case 'signal':
      return 'note-card--signal'
    case 'ember':
      return 'note-card--ember'
    default:
      return 'note-card--glacier'
  }
}

const runViewTransition = (callback: () => void) => {
  const startViewTransition = document.startViewTransition?.bind(document)
  if (!startViewTransition) {
    callback()
    return
  }
  void startViewTransition(callback)
}

const toWorldPoint = (
  clientX: number,
  clientY: number,
  element: HTMLElement,
  viewport: { x: number; y: number; zoom: number },
) => {
  const rect = element.getBoundingClientRect()
  return {
    x: (clientX - rect.left - viewport.x) / viewport.zoom,
    y: (clientY - rect.top - viewport.y) / viewport.zoom,
  }
}

const NoteCard = ({ note }: NoteCardProps) => {
  const ref = useRef<HTMLButtonElement>(null)
  const focusNote = useWorkspaceStore((state) => state.focusNote)
  const activeNoteId = useWorkspaceStore((state) => state.activeNoteId)
  const moveNote = useWorkspaceStore((state) => state.moveNote)
  const setDragging = useWorkspaceStore((state) => state.setDragging)

  useLayoutEffect(() => {
    if (ref.current) {
      ref.current.style.transform = `translate3d(${note.x}px, ${note.y}px, 0)`
    }
    return useWorkspaceStore.subscribe(
      (state) => state.notes[note.id],
      (next) => {
        if (!next || !ref.current) {
          return
        }
        ref.current.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`
      },
    )
  }, [note.id, note.x, note.y])

  return (
    <button
      ref={ref}
      type="button"
      className={`note-card ${accentClass(note.accent)} ${activeNoteId === note.id ? 'is-active' : ''}`}
      style={{
        width: note.width,
        height: note.height,
        viewTransitionName: `note-${note.id}`,
      }}
      onClick={() => runViewTransition(() => focusNote(note.id))}
      onPointerDown={(event) => {
        event.preventDefault()
        const layer = ref.current?.closest('.canvas-layer')
        if (!(layer instanceof HTMLElement)) {
          return
        }
        const viewport = useWorkspaceStore.getState().viewport
        const origin = toWorldPoint(
          event.clientX,
          event.clientY,
          layer,
          viewport,
        )
        const originX = origin.x - note.x
        const originY = origin.y - note.y
        setDragging(note.id)
        const move = (pointerEvent: PointerEvent) => {
          const nextViewport = useWorkspaceStore.getState().viewport
          const nextPoint = toWorldPoint(
            pointerEvent.clientX,
            pointerEvent.clientY,
            layer,
            nextViewport,
          )
          moveNote(note.id, nextPoint.x - originX, nextPoint.y - originY)
        }
        const up = () => {
          setDragging(null)
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up, { once: true })
      }}
    >
      <div className="note-card__header">
        <span className="note-card__kind">{note.kind}</span>
        {note.sourceName ? (
          <span className="note-card__source">{note.sourceName}</span>
        ) : null}
      </div>
      <strong>{note.title}</strong>
      <p>{note.body}</p>
      {note.tags.length > 0 ? (
        <div className="tag-row">
          {note.tags.map((tag) => (
            <span key={tag} className="tag-pill">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </button>
  )
}

export const WorkspaceCanvas = ({
  onCreateBlankNote,
  onDropFiles,
  onDropText,
  onDeleteNote,
}: WorkspaceCanvasProps) => {
  const layerRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const order = useWorkspaceStore((state) => state.order)
  const notes = useWorkspaceStore((state) => state.notes)
  const activeNoteId = useWorkspaceStore((state) => state.activeNoteId)
  const activeNote = activeNoteId ? notes[activeNoteId] : null
  const updateNoteBody = useWorkspaceStore((state) => state.updateNoteBody)
  const setViewport = useWorkspaceStore((state) => state.setViewport)

  useLayoutEffect(() => {
    const applyViewport = (next: { x: number; y: number; zoom: number }) => {
      if (!worldRef.current) {
        return
      }
      worldRef.current.style.transform = `translate3d(${next.x}px, ${next.y}px, 0) scale(${next.zoom})`
    }

    applyViewport(useWorkspaceStore.getState().viewport)
    return useWorkspaceStore.subscribe((state) => state.viewport, applyViewport)
  }, [])

  return (
    <section className="workspace-shell">
      <div
        ref={layerRef}
        className="canvas-layer"
        role="application"
        aria-label="Spatial research canvas"
        data-testid="canvas-layer"
        onDoubleClick={(event) => {
          if (!(event.currentTarget instanceof HTMLElement)) {
            return
          }
          const viewport = useWorkspaceStore.getState().viewport
          onCreateBlankNote(
            toWorldPoint(
              event.clientX,
              event.clientY,
              event.currentTarget,
              viewport,
            ),
          )
        }}
        onPointerDown={(event) => {
          const target = event.target
          if (target instanceof Element && target.closest('.note-card')) {
            return
          }
          const originViewport = useWorkspaceStore.getState().viewport
          const originX = event.clientX - originViewport.x
          const originY = event.clientY - originViewport.y
          const move = (pointerEvent: PointerEvent) => {
            setViewport({
              x: pointerEvent.clientX - originX,
              y: pointerEvent.clientY - originY,
            })
          }
          const up = () => {
            window.removeEventListener('pointermove', move)
            window.removeEventListener('pointerup', up)
          }
          window.addEventListener('pointermove', move)
          window.addEventListener('pointerup', up, { once: true })
        }}
        onWheel={(event) => {
          event.preventDefault()
          const element = event.currentTarget
          const viewport = useWorkspaceStore.getState().viewport
          const nextZoom = Math.min(
            1.8,
            Math.max(0.55, viewport.zoom - event.deltaY * 0.001),
          )
          const worldPoint = toWorldPoint(
            event.clientX,
            event.clientY,
            element,
            viewport,
          )
          const rect = element.getBoundingClientRect()
          setViewport({
            zoom: nextZoom,
            x: event.clientX - rect.left - worldPoint.x * nextZoom,
            y: event.clientY - rect.top - worldPoint.y * nextZoom,
          })
        }}
        onDragOver={(event) => {
          event.preventDefault()
        }}
        onDrop={(event) => {
          event.preventDefault()
          const viewport = useWorkspaceStore.getState().viewport
          const point = toWorldPoint(
            event.clientX,
            event.clientY,
            event.currentTarget,
            viewport,
          )
          const files = Array.from(event.dataTransfer.files)
          if (files.length > 0) {
            onDropFiles(files, point)
            return
          }
          const text = event.dataTransfer.getData('text/plain')
          if (text.trim()) {
            onDropText(text, point)
          }
        }}
      >
        <div ref={worldRef} className="canvas-world" data-testid="canvas-world">
          {order.map((id) => {
            const note = notes[id]
            return note ? <NoteCard key={id} note={note} /> : null
          })}
        </div>
      </div>
      {activeNote ? (
        <aside
          className="note-editor"
          style={{ viewTransitionName: `note-${activeNote.id}` }}
        >
          <div className="note-editor__meta">
            <span>{activeNote.kind}</span>
            <span>{activeNote.sourceName ?? 'Scratch note'}</span>
          </div>
          <input
            aria-label="Selected note title"
            data-testid="selected-note-title"
            className="note-editor__title"
            value={activeNote.title}
            onChange={(event) =>
              updateNoteBody(activeNote.id, {
                title: event.target.value,
                body: activeNote.body,
              })
            }
          />
          {activeNote.assetUrl && activeNote.kind === 'image' ? (
            <img
              className="note-preview"
              src={activeNote.assetUrl}
              alt={activeNote.title}
            />
          ) : null}
          {activeNote.assetUrl && activeNote.kind === 'pdf' ? (
            <iframe
              className="note-preview note-preview--pdf"
              src={activeNote.assetUrl}
              title={activeNote.title}
            />
          ) : null}
          <textarea
            aria-label="Selected note body"
            data-testid="selected-note-body"
            className="note-editor__body"
            value={activeNote.body}
            onChange={(event) =>
              updateNoteBody(activeNote.id, {
                title: activeNote.title,
                body: event.target.value,
              })
            }
          />
          {activeNote.tags.length > 0 ? (
            <div className="tag-row">
              {activeNote.tags.map((tag) => (
                <span key={tag} className="tag-pill">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          <div className="note-editor__actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => onDeleteNote(activeNote.id)}
            >
              Delete note
            </button>
          </div>
        </aside>
      ) : null}
    </section>
  )
}
