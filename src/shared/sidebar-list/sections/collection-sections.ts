import type { Worktree } from '../../worktree/types'
import {
  buildWorkspaceCollectionTree,
  getWorkspaceCollectionGroupKey,
  resolveWorkspaceCollectionColor,
  type WorkspaceCollection,
  type WorkspaceCollectionTree
} from '../../workspace/collections/workspace-collections'
import type {
  WorktreeOccurrence,
  WorktreeOccurrencePlan
} from '../lineage/worktree-occurrence-plan'
import type { GroupHeaderRow, Row, SectionGroupBy } from '../row-types'

/** Folders nest rows only under Group by Project. */
export function getSectionCollectionTree(
  groupBy: SectionGroupBy,
  collections: readonly WorkspaceCollection[] | undefined
): WorkspaceCollectionTree | undefined {
  return groupBy === 'repo' && collections && collections.length > 0
    ? buildWorkspaceCollectionTree(collections)
    : undefined
}

type AppendRows = (
  groupDepth: number,
  includeOccurrence?: (occurrence: WorktreeOccurrence<Worktree>) => boolean
) => void

/** Lineage children follow their root's folder, so a nested workspace never leaves its parent. */
function rootOf(occurrence: WorktreeOccurrence<Worktree>): WorktreeOccurrence<Worktree> {
  let current = occurrence
  while (current.parent) {
    current = current.parent
  }
  return current
}

/** Emits a project's folders (folders first, then loose rows) in place of its flat worktree rows. */
export function appendCollectionSectionRows(args: {
  result: Row[]
  tree: WorkspaceCollectionTree
  projectId: string
  sectionKey: string
  projectDepth: number
  collapsedGroups: ReadonlySet<string>
  plan: WorktreeOccurrencePlan<Worktree>
  appendRows: AppendRows
}): void {
  const { result, tree, projectId, collapsedGroups } = args
  const roots = tree.childrenOf(projectId, null)
  if (roots.length === 0) {
    args.appendRows(args.projectDepth)
    return
  }
  const folderOf = (occurrence: WorktreeOccurrence<Worktree>): string | null =>
    tree.resolve(projectId, rootOf(occurrence).row.collectionId)
  const directCounts = new Map<string, number>()
  for (const occurrence of args.plan.bySection.get(args.sectionKey) ?? []) {
    const folderId = folderOf(occurrence)
    if (folderId) {
      directCounts.set(folderId, (directCounts.get(folderId) ?? 0) + 1)
    }
  }
  const totals = new Map<string, number>()
  const countSubtree = (collection: WorkspaceCollection): number => {
    let total = directCounts.get(collection.id) ?? 0
    for (const child of tree.childrenOf(projectId, collection.id)) {
      total += countSubtree(child)
    }
    totals.set(collection.id, total)
    return total
  }
  for (const root of roots) {
    countSubtree(root)
  }
  const emit = (collection: WorkspaceCollection, depth: number): void => {
    const key = getWorkspaceCollectionGroupKey(collection.id)
    const header: GroupHeaderRow = {
      type: 'header',
      key,
      label: collection.name,
      count: totals.get(collection.id) ?? 0,
      icon: { kind: 'workspace-collection' },
      projectGroupDepth: depth,
      workspaceCollection: collection,
      workspaceCollectionColor: resolveWorkspaceCollectionColor(tree, collection)
    }
    result.push(header)
    if (collapsedGroups.has(key)) {
      return
    }
    for (const child of tree.childrenOf(projectId, collection.id)) {
      emit(child, depth + 1)
    }
    if ((directCounts.get(collection.id) ?? 0) > 0) {
      // One level past the folder's icon, so its workspaces read as its contents.
      args.appendRows(depth + 1, (occurrence) => folderOf(occurrence) === collection.id)
    }
  }
  for (const root of roots) {
    const start = result.length
    emit(root, args.projectDepth + 1)
    frameTopLevelFolder(result, start, {
      depth: args.projectDepth + 1,
      color: resolveWorkspaceCollectionColor(tree, root)
    })
  }
  args.appendRows(args.projectDepth, (occurrence) => folderOf(occurrence) === null)
}

/** Hands every row of one top-level folder its slice of the folder's frame. */
function frameTopLevelFolder(
  result: Row[],
  start: number,
  frame: { depth: number; color: string }
): void {
  const last = result.length - 1
  for (let index = start; index <= last; index += 1) {
    const row = result[index]
    if (row.type !== 'header' && row.type !== 'item') {
      continue
    }
    result[index] = {
      ...row,
      collectionBlock: { ...frame, opens: index === start, closes: index === last }
    }
  }
}
