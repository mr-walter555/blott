import { useNotesStore } from '../store/notesStore'
import { useUIStore } from '../store/uiStore'
import { useWorkspaceStore } from '../store/workspaceStore'

// Creates a note "here": inside the workspace currently shown in the note-list
// column, or with no workspace in the library views. Used by every New note
// entry point (sidebar, Ctrl+N, command palette, note-list) so they all agree.
export async function createNoteHere(overrides = {}) {
  const { activeWorkspaceId } = useUIStore.getState()
  // A deleted workspace can leave a stale id behind — don't file notes there.
  const workspaceId = activeWorkspaceId && useWorkspaceStore.getState().workspaces[activeWorkspaceId]
    ? activeWorkspaceId
    : null
  const { createNote, setSelectedNote } = useNotesStore.getState()
  const note = await createNote({ workspaceId, ...overrides })
  setSelectedNote(note.id)
  return note
}
