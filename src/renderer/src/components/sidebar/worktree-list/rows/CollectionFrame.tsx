import React from 'react'
import { cn } from '@/lib/class-names'
import type { WorkspaceCollectionBlock } from '../../../../../../shared/workspace/collections/workspace-collections'
import type { GroupHeaderRow } from '../../../../../../shared/sidebar-list/row-types'
import { getProjectGroupHeaderPaddingLeft } from './indentation'
import { GROUP_HEADER_ROW_SLOT_GAP } from '../viewport/virtual-rows'

// The frame sits this far left of the folder's icon, so the icon has room inside it.
const FRAME_INSET_LEFT = 6
/** Extra room under a folder's last row so its contents don't touch the frame's bottom edge. */
export const COLLECTION_FRAME_BOTTOM_PADDING = 6
/** Pulls a framed row's card in from the right, so a raised card surface ends inside the frame. */
export const COLLECTION_FRAME_RIGHT_PADDING = 10

/** One row's slice of the frame around a top-level folder; stacked rows draw one continuous box. */
export const CollectionFrame = React.memo(function CollectionFrame({
  block,
  header
}: {
  block: WorkspaceCollectionBlock | undefined
  /** A header row: the frame opens below its top spacer and runs through its unmeasured slot gap. */
  header?: { topSpacing: number }
}): React.JSX.Element | null {
  if (!block) {
    return null
  }
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute right-1 border-x',
        block.opens && 'rounded-t-lg border-t',
        block.closes && 'rounded-b-lg border-b'
      )}
      style={{
        top: block.opens && header ? header.topSpacing : 0,
        bottom: header && !block.closes ? -GROUP_HEADER_ROW_SLOT_GAP : 0,
        left: getProjectGroupHeaderPaddingLeft(block.depth) - FRAME_INSET_LEFT,
        borderColor: `color-mix(in srgb, ${block.color} 30%, var(--worktree-sidebar-border))`,
        backgroundColor: `color-mix(in srgb, ${block.color} 5%, transparent)`
      }}
    />
  )
})

/** A folder's workspace count beside its name, so a collapsed folder still says what it holds. */
export function WorkspaceCollectionCount({
  row
}: {
  row: Pick<GroupHeaderRow, 'workspaceCollection' | 'count'>
}): React.JSX.Element | null {
  return row.workspaceCollection ? (
    <span className="shrink-0 text-[11px] leading-4 font-normal text-muted-foreground tabular-nums">
      {row.count}
    </span>
  ) : null
}
