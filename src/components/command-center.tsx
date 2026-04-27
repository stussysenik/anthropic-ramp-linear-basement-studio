import { Dialog } from '@base-ui/react/dialog'
import type { NoteRecord } from '@shared/schema'
import { startTransition, useDeferredValue, useEffect, useState } from 'react'
import { searchNotes } from '@/lib/pglite'
import { useWorkspaceStore } from '@/store/workspace'

export const CommandCenter = () => {
  const open = useWorkspaceStore((state) => state.commandOpen)
  const setCommandOpen = useWorkspaceStore((state) => state.setCommandOpen)
  const focusNote = useWorkspaceStore((state) => state.focusNote)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [results, setResults] = useState<NoteRecord[]>([])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen(!open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, setCommandOpen])

  useEffect(() => {
    if (!open) {
      setQuery('')
      return
    }

    let cancelled = false
    const run = async () => {
      const nextResults = await searchNotes(deferredQuery)
      if (cancelled) {
        return
      }
      startTransition(() => {
        setResults(nextResults)
      })
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [deferredQuery, open])

  return (
    <Dialog.Root modal="trap-focus" open={open} onOpenChange={setCommandOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="command-backdrop" />
        <Dialog.Viewport className="command-viewport">
          <Dialog.Popup
            className="command-surface"
            aria-describedby={undefined}
            data-testid="command-center"
          >
            <div className="command-header">
              <div>
                <Dialog.Title>Search notes</Dialog.Title>
                <Dialog.Description>
                  Search persisted notes in local storage and jump instantly.
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label="Close command center"
                className="button button--quiet"
              >
                Close
              </Dialog.Close>
            </div>
            <label className="sr-only" htmlFor="command-center-search">
              Command center
            </label>
            <input
              id="command-center-search"
              className="command-input"
              role="combobox"
              aria-label="Command center search"
              aria-controls="command-results"
              aria-expanded={open}
              placeholder="Find notes, research, PDFs..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="command-list" id="command-results" role="listbox">
              {results.length === 0 ? (
                <p className="command-empty">No local matches.</p>
              ) : null}
              {results.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  className="command-item"
                  role="option"
                  onClick={() => {
                    focusNote(note.id)
                    setCommandOpen(false)
                  }}
                >
                  <div>
                    <strong>{note.title}</strong>
                    <p>{note.body}</p>
                  </div>
                  <span>{note.kind}</span>
                </button>
              ))}
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
