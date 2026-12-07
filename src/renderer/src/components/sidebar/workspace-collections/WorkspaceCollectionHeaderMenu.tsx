import React from 'react'
import { Ellipsis, FolderClosed, FolderPen, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { WorkspaceCollection } from '../../../../../shared/workspace/collections/workspace-collections'
import {
  handleRepoHeaderActionPointerDown,
  stopRepoHeaderKeyboardToggle,
  stopRepoHeaderMenuEvent
} from '../worktree-list/rows/header-event-guards'
import { openWorkspaceCollectionDialog } from './WorkspaceCollectionDialogHost'
import { deleteWorkspaceCollection } from './workspace-collection-actions'
import { WorkspaceCollectionColorMenu } from './WorkspaceCollectionColorMenu'

export function WorkspaceCollectionHeaderMenu({
  collection
}: {
  collection: WorkspaceCollection | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!collection) {
    return null
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost-muted"
          size="icon-xs"
          data-repo-header-action=""
          aria-label={t('sidebar.workspaceCollection.actions', 'Folder actions for {{name}}', {
            name: collection.name
          })}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={stopRepoHeaderKeyboardToggle}
          onPointerDown={handleRepoHeaderActionPointerDown}
        >
          <Ellipsis className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side="bottom"
        sideOffset={6}
        // Why: Radix portals keep React bubbling through the header; block menu events from toggling it.
        onPointerDown={stopRepoHeaderMenuEvent}
        onMouseDown={stopRepoHeaderMenuEvent}
        onPointerUp={stopRepoHeaderMenuEvent}
        onMouseUp={stopRepoHeaderMenuEvent}
        onClick={stopRepoHeaderMenuEvent}
        onKeyDown={stopRepoHeaderMenuEvent}
      >
        <DropdownMenuItem
          onSelect={() =>
            openWorkspaceCollectionDialog({
              kind: 'create',
              projectId: collection.projectId,
              parentId: collection.id
            })
          }
        >
          <FolderClosed className="size-3.5" />
          {t('sidebar.workspaceCollection.newSubfolder', 'New Subfolder…')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            openWorkspaceCollectionDialog({
              kind: 'rename',
              collectionId: collection.id,
              currentName: collection.name
            })
          }
        >
          <FolderPen className="size-3.5" />
          {t('sidebar.workspaceCollection.rename', 'Rename…')}
        </DropdownMenuItem>
        <WorkspaceCollectionColorMenu collection={collection} />
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => deleteWorkspaceCollection(collection.id)}
        >
          <Trash2 className="size-3.5" />
          {t('sidebar.workspaceCollection.delete', 'Delete Folder')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
