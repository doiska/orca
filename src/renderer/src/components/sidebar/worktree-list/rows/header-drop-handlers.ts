import type React from 'react'
import type { WorkspaceStatus } from '../../../../../../shared/worktree/types'
import type { SectionHeaderRowContext } from './section-header-row-context'
import type {
  GroupHeaderRow,
  WorktreeGroupBy
} from '../../../../../../shared/sidebar-list/row-types'
import { isGitRepoKind } from '../../../../../../shared/repository/repo-kind'

type HeaderDropHandlers = Pick<
  React.HTMLAttributes<HTMLDivElement>,
  'onDragOver' | 'onDragLeave' | 'onDrop'
>

/** Pinned takes pin drops; a status lane takes status drops; other headers take none. */
export function getSectionHeaderDropHandlers(
  ctx: SectionHeaderRowContext,
  isPinnedHeader: boolean,
  headerWorkspaceStatus: WorkspaceStatus | null
): HeaderDropHandlers {
  if (isPinnedHeader) {
    return { onDragOver: ctx.onWorkspacePinDragOver, onDragLeave: ctx.onWorkspacePinDragLeave }
  }
  if (headerWorkspaceStatus) {
    return {
      onDragOver: (event) => ctx.onWorkspaceStatusDragOver(event, headerWorkspaceStatus),
      onDragLeave: ctx.onWorkspaceStatusDragLeave,
      onDrop: (event) => ctx.onWorkspaceStatusDrop(event, headerWorkspaceStatus)
    }
  }
  return {}
}

/** Folder headers take a worktree into that folder; a project header takes it out of any folder. */
export function getCollectionDropTargetAttributes(
  row: Pick<GroupHeaderRow, 'repo' | 'workspaceCollection'>,
  groupBy: WorktreeGroupBy
): Record<`data-${string}`, string> {
  if (groupBy !== 'repo') {
    return {}
  }
  if (row.workspaceCollection) {
    return {
      'data-workspace-collection-drop-target': '',
      'data-workspace-collection-project': row.workspaceCollection.projectId,
      'data-workspace-collection-id': row.workspaceCollection.id
    }
  }
  return row.repo && isGitRepoKind(row.repo)
    ? {
        'data-workspace-collection-drop-target': '',
        'data-workspace-collection-project': row.repo.id
      }
    : {}
}

export const COLLECTION_DROP_ACTIVE_CLASS =
  'data-[collection-drop-active]:rounded-md data-[collection-drop-active]:bg-worktree-sidebar-accent data-[collection-drop-active]:ring-1 data-[collection-drop-active]:ring-worktree-sidebar-ring/40'

export function getSectionHeaderDropProps(
  ctx: SectionHeaderRowContext,
  row: Pick<GroupHeaderRow, 'repo' | 'workspaceCollection'>,
  isPinnedHeader: boolean,
  headerWorkspaceStatus: WorkspaceStatus | null
): HeaderDropHandlers & Record<`data-${string}`, string> {
  return {
    ...getSectionHeaderDropHandlers(ctx, isPinnedHeader, headerWorkspaceStatus),
    ...getCollectionDropTargetAttributes(row, ctx.groupBy)
  }
}

// Lucide sets fill="none" on the svg itself, so the tint targets the svg directly.
const COLLECTION_ICON_CLASS = 'contents [&>svg]:fill-current [&>svg]:[fill-opacity:0.3]'

/** Folder icons take their folder's color; every other header icon keeps its tone. */
export function getCollectionIconProps(row: Pick<GroupHeaderRow, 'workspaceCollectionColor'>): {
  className: string
  style?: React.CSSProperties
} {
  const color = row.workspaceCollectionColor
  return color ? { className: COLLECTION_ICON_CLASS, style: { color } } : { className: 'contents' }
}

/** Folders take a lighter weight than project headers so the project stays the strongest line. */
export function getHeaderTitleTone(isPinnedHeader: boolean, isCollection: boolean): string {
  if (isPinnedHeader) {
    return 'font-medium text-muted-foreground'
  }
  return isCollection ? 'font-medium' : 'font-semibold'
}
