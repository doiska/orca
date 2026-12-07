import React, { useSyncExternalStore } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { ProjectGroupNameDialog } from '../worktree-list/rows/ProjectGroupNameDialog'
import type { Worktree } from '../../../../../shared/worktree/types'
import {
  createWorkspaceCollection,
  moveWorktreesToCollection,
  renameWorkspaceCollection
} from './workspace-collection-actions'

export type WorkspaceCollectionDialogRequest =
  | {
      kind: 'create'
      projectId: string
      parentId: string | null
      /** Workspaces to move into the new folder once it exists. */
      moveWorktrees?: readonly Pick<Worktree, 'id' | 'hostId' | 'collectionId'>[]
    }
  | { kind: 'rename'; collectionId: string; currentName: string }

// Menus close before their dialog opens, so the request lives outside any menu.
let current: WorkspaceCollectionDialogRequest | null = null
const listeners = new Set<() => void>()

function setRequest(next: WorkspaceCollectionDialogRequest | null): void {
  current = next
  for (const listener of listeners) {
    listener()
  }
}

export function openWorkspaceCollectionDialog(request: WorkspaceCollectionDialogRequest): void {
  setRequest(request)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const readRequest = (): WorkspaceCollectionDialogRequest | null => current

export function WorkspaceCollectionDialogHost(): React.JSX.Element | null {
  const t = useTranslate()
  const request = useSyncExternalStore(subscribe, readRequest, readRequest)
  if (!request) {
    return null
  }
  const isCreate = request.kind === 'create'
  return (
    <ProjectGroupNameDialog
      open
      title={
        isCreate
          ? request.parentId
            ? t('sidebar.workspaceCollection.newSubfolderTitle', 'New Subfolder')
            : t('sidebar.workspaceCollection.newFolderTitle', 'New Folder')
          : t('sidebar.workspaceCollection.renameTitle', 'Rename Folder')
      }
      description={t(
        'sidebar.workspaceCollection.description',
        "Folders group this project's workspaces in the sidebar. Nothing on disk changes."
      )}
      fieldLabel={t('sidebar.workspaceCollection.nameLabel', 'Folder Name')}
      initialName={isCreate ? '' : request.currentName}
      confirmLabel={
        isCreate
          ? t('sidebar.workspaceCollection.create', 'Create')
          : t('sidebar.workspaceCollection.save', 'Save')
      }
      onOpenChange={(open) => {
        if (!open) {
          setRequest(null)
        }
      }}
      onSubmit={(name) => {
        if (request.kind === 'rename') {
          renameWorkspaceCollection(request.collectionId, name)
          return
        }
        const id = createWorkspaceCollection({
          projectId: request.projectId,
          parentId: request.parentId,
          name
        })
        if (id && request.moveWorktrees?.length) {
          moveWorktreesToCollection(request.moveWorktrees, id)
        }
      }}
    />
  )
}
