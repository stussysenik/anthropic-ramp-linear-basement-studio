import type { AiMode } from '@shared/schema'
import { useState } from 'react'

type CaptureDockProps = {
  aiMode: AiMode
  clusterSummary: string
  cloudAvailable: boolean
  ingesting: boolean
  clustering: boolean
  onAiModeChange: (mode: AiMode) => void
  onCreateTextNote: (title: string, body: string) => void
  onFilesSelected: (files: FileList | null) => void
  onCluster: () => void
}

const MODES: AiMode[] = ['local', 'hybrid', 'cloud']

export const CaptureDock = ({
  aiMode,
  clusterSummary,
  cloudAvailable,
  ingesting,
  clustering,
  onAiModeChange,
  onCreateTextNote,
  onFilesSelected,
  onCluster,
}: CaptureDockProps) => {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  return (
    <aside className="capture-dock" data-testid="capture-dock">
      <div className="capture-dock__header">
        <span className="eyebrow">Capture</span>
        <strong>Local-first intake</strong>
      </div>
      <label className="capture-field">
        <span>Title</span>
        <input
          aria-label="Capture title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Untitled fragment"
        />
      </label>
      <label className="capture-field">
        <span>Quick note</span>
        <textarea
          aria-label="Capture body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Paste research, drop a quote, or capture a hypothesis."
        />
      </label>
      <div className="capture-actions">
        <button
          type="button"
          className="button button--secondary"
          onClick={() => {
            onCreateTextNote(title, body)
            setTitle('')
            setBody('')
          }}
          disabled={!title.trim() && !body.trim()}
        >
          Create text note
        </button>
        <label className="button capture-file">
          Import files
          <input
            aria-label="Import files input"
            type="file"
            accept=".txt,.md,.pdf,image/*"
            multiple
            onChange={(event) => onFilesSelected(event.target.files)}
          />
        </label>
      </div>
      <div className="mode-switcher">
        {MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className={`mode-pill ${aiMode === mode ? 'is-active' : ''}`}
            onClick={() => onAiModeChange(mode)}
            disabled={mode === 'cloud' && !cloudAvailable}
          >
            {mode}
          </button>
        ))}
      </div>
      <div className="capture-footer">
        <button
          type="button"
          className="button"
          onClick={onCluster}
          disabled={clustering}
        >
          {clustering ? 'Clustering…' : 'Cluster board'}
        </button>
        <span data-testid="cluster-summary">
          {ingesting ? 'Importing assets…' : clusterSummary}
        </span>
      </div>
    </aside>
  )
}
