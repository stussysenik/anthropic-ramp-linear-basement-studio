# Aether Interaction Spec

## Goal

Validate the core research-canvas loop on average machines:

1. A user can create a text note from the capture dock.
2. A user can search and re-focus a persisted note from the command center.
3. A user can import a plain text file and get a new board note.
4. A user can cluster notes in local mode without relying on cloud APIs.
5. A user can rapidly create a scratch note directly on the canvas.

## Acceptance Criteria

### Capture
- Entering a title and body and pressing `Create text note` adds a visible note card.
- The new note becomes the selected note in the inspector.

### Command Search
- Opening the command center exposes a searchable note list from local PGlite data.
- Selecting a search result focuses that note and updates the selected note panel.

### File Import
- Importing a `.txt` file creates a text note using the filename as the note title.

### Local Clustering
- Setting AI mode to `local` and running `Cluster board` completes without cloud access.
- The clustering summary reports a local model/runtime path.

### Rapid Interaction
- Double-clicking open canvas space creates a scratch note immediately.
- These interactions should pass in Playwright without sleeps or manual waits.
