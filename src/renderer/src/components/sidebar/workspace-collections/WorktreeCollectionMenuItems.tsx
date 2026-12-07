import React, { useMemo } from 'react'
import { Folder, FolderClosed, FolderInput, FolderMinus } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import type { Worktree } from '../../../../../shared/worktree/types'
import {
  buildWorkspaceCollectionTree,
  type WorkspaceCollection
} from '../../../../../shared/workspace/collections/workspace-collections'
import { openWorkspaceCollectionDialog } from './WorkspaceCollectionDialogHost'
import { moveWorktreesToCollection } from './workspace-collection-actions'

const NO_FOLDER_VALUE = ''
const FOLDER_INDENT_PX = 12

type FolderOption = { collection: WorkspaceCollection; depth: number }

function flattenProjectFolders(
  collections: readonly WorkspaceCollection[],
  projectId: string
): FolderOption[] {
  const tree = buildWorkspaceCollectionTree(collections)
  const options: FolderOption[] = []
  const walk = (parentId: string | null, depth: number): void => {
    for (const collection of tree.childrenOf(projectId, parentId)) {
      options.push({ collection, depth })
      walk(collection.id, depth + 1)
    }
  }
  walk(null, 0)
  return options
}

/** Folders are per project, so the submenu shows only when every target shares one project. */
export function WorktreeCollectionMenuItems({
  worktrees,
  disabled
}: {
  worktrees: readonly Worktree[]
  disabled: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const collections = useAppStore((s) => s.workspaceCollections)
  const projectId = worktrees[0]?.repoId
  const sharedProject =
    projectId !== undefined && worktrees.every((worktree) => worktree.repoId === projectId)
  const options = useMemo(
    () => (sharedProject && projectId ? flattenProjectFolders(collections, projectId) : []),
    [collections, projectId, sharedProject]
  )
  if (!sharedProject || !projectId) {
    return null
  }
  const firstFolder = worktrees[0]?.collectionId ?? NO_FOLDER_VALUE
  const currentValue = worktrees.every(
    (worktree) => (worktree.collectionId ?? NO_FOLDER_VALUE) === firstFolder
  )
    ? firstFolder
    : undefined
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={disabled}>
        <FolderInput className="size-3.5" />
        {t('sidebar.workspaceCollection.moveTo', 'Move to Folder')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-44">
        {options.length > 0 ? (
          <>
            <DropdownMenuRadioGroup value={currentValue}>
              {options.map(({ collection, depth }) => (
                <DropdownMenuRadioItem
                  key={collection.id}
                  value={collection.id}
                  onSelect={() => moveWorktreesToCollection(worktrees, collection.id)}
                >
                  <span
                    className="flex min-w-0 items-center gap-2"
                    style={{ paddingLeft: depth * FOLDER_INDENT_PX }}
                  >
                    <Folder className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{collection.name}</span>
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={currentValue === NO_FOLDER_VALUE}
              onSelect={() => moveWorktreesToCollection(worktrees, null)}
            >
              <FolderMinus className="size-3.5" />
              {t('sidebar.workspaceCollection.removeFromFolder', 'Remove from Folder')}
            </DropdownMenuItem>
          </>
        ) : null}
        <DropdownMenuItem
          onSelect={() =>
            openWorkspaceCollectionDialog({
              kind: 'create',
              projectId,
              parentId: null,
              moveWorktrees: worktrees
            })
          }
        >
          <FolderClosed className="size-3.5" />
          {t('sidebar.workspaceCollection.newFolderWithSelection', 'New Folder…')}
        </DropdownMenuItem>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
