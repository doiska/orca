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

/** Folders nest rows under Group by Project, and inside each lane of Group by Status. */
export function getSectionCollectionTree(
  groupBy: SectionGroupBy,
  collections: readonly WorkspaceCollection[] | undefined
): WorkspaceCollectionTree | undefined {
  return (groupBy === 'repo' || groupBy === 'workspace-status') &&
    collections &&
    collections.length > 0
    ? buildWorkspaceCollectionTree(collections)
    : undefined
}

type AppendRows = (
  groupDepth: number,
  includeOccurrence?: (occurrence: WorktreeOccurrence<Worktree>) => boolean
) => void

type Occurrence = WorktreeOccurrence<Worktree>

/** Lineage children follow their root's folder, so a nested workspace never leaves its parent. */
function rootOf(occurrence: Occurrence): Occurrence {
  let current = occurrence
  while (current.parent) {
    current = current.parent
  }
  return current
}

type FolderBlocks = {
  result: Row[]
  tree: WorkspaceCollectionTree
  sectionKey: string
  /** Depth of a top-level folder header; loose rows sit one level shallower. */
  depth: number
  collapsedGroups: ReadonlySet<string>
  plan: WorktreeOccurrencePlan<Worktree>
  appendRows: AppendRows
  roots: readonly WorkspaceCollection[]
  folderOf: (occurrence: Occurrence) => string | null
  /** Lanes repeat a folder, so its collapse key is scoped to the lane. */
  keyScope?: string
  /** Lanes show only folders holding a workspace in that lane. */
  hideEmpty: boolean
}

function appendFolderBlocks(args: FolderBlocks): void {
  const { result, tree, collapsedGroups, folderOf } = args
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
    for (const child of tree.childrenOf(collection.projectId, collection.id)) {
      total += countSubtree(child)
    }
    totals.set(collection.id, total)
    return total
  }
  for (const root of args.roots) {
    countSubtree(root)
  }
  const emit = (collection: WorkspaceCollection, depth: number): void => {
    const total = totals.get(collection.id) ?? 0
    if (args.hideEmpty && total === 0) {
      return
    }
    const key = getWorkspaceCollectionGroupKey(collection.id, args.keyScope)
    const header: GroupHeaderRow = {
      type: 'header',
      key,
      label: collection.name,
      count: total,
      icon: { kind: 'workspace-collection' },
      projectGroupDepth: depth,
      workspaceCollection: collection,
      workspaceCollectionColor: resolveWorkspaceCollectionColor(tree, collection)
    }
    result.push(header)
    if (collapsedGroups.has(key)) {
      return
    }
    for (const child of tree.childrenOf(collection.projectId, collection.id)) {
      emit(child, depth + 1)
    }
    if ((directCounts.get(collection.id) ?? 0) > 0) {
      // One level past the folder's icon, so its workspaces read as its contents.
      args.appendRows(depth + 1, (occurrence) => folderOf(occurrence) === collection.id)
    }
  }
  for (const root of args.roots) {
    const start = result.length
    emit(root, args.depth)
    if (result.length > start) {
      frameTopLevelFolder(result, start, {
        depth: args.depth,
        color: resolveWorkspaceCollectionColor(tree, root)
      })
    }
  }
  args.appendRows(args.depth - 1, (occurrence) => folderOf(occurrence) === null)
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
  const { tree, projectId } = args
  const roots = tree.childrenOf(projectId, null)
  if (roots.length === 0) {
    args.appendRows(args.projectDepth)
    return
  }
  appendFolderBlocks({
    ...args,
    depth: args.projectDepth + 1,
    roots,
    folderOf: (occurrence) => tree.resolve(projectId, rootOf(occurrence).row.collectionId),
    hideEmpty: false
  })
}

/**
 * Inside a status lane, a project's folders gather that lane's workspaces.
 * A lane mixes projects, so a workspace resolves by its folder id alone, and
 * only folders holding a workspace in this lane appear.
 */
export function appendLaneCollectionRows(args: {
  result: Row[]
  tree: WorkspaceCollectionTree
  sectionKey: string
  laneDepth: number
  collapsedGroups: ReadonlySet<string>
  plan: WorktreeOccurrencePlan<Worktree>
  appendRows: AppendRows
}): void {
  const { tree } = args
  const folderOf = (occurrence: Occurrence): string | null => {
    const id = rootOf(occurrence).row.collectionId
    return id && tree.byId.has(id) ? id : null
  }
  // Projects in the order their first foldered workspace appears, folders in tree order.
  const projectIds: string[] = []
  for (const occurrence of args.plan.bySection.get(args.sectionKey) ?? []) {
    const folderId = folderOf(occurrence)
    const projectId = folderId ? tree.byId.get(folderId)?.projectId : undefined
    if (projectId && !projectIds.includes(projectId)) {
      projectIds.push(projectId)
    }
  }
  if (projectIds.length === 0) {
    args.appendRows(args.laneDepth)
    return
  }
  appendFolderBlocks({
    ...args,
    depth: args.laneDepth + 1,
    roots: projectIds.flatMap((projectId) => tree.childrenOf(projectId, null)),
    folderOf,
    keyScope: args.sectionKey,
    hideEmpty: true
  })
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
