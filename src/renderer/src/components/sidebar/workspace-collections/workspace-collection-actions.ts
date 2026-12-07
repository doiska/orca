import { useAppStore } from '@/store'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import type { Worktree } from '../../../../../shared/worktree/types'
import {
  getWorkspaceCollectionGroupKey,
  getWorkspaceCollectionSubtreeIds,
  normalizeWorkspaceCollectionName
} from '../../../../../shared/workspace/collections/workspace-collections'

export function createWorkspaceCollection(args: {
  projectId: string
  parentId: string | null
  name: string
}): string | null {
  const name = normalizeWorkspaceCollectionName(args.name)
  if (!name) {
    return null
  }
  const { workspaceCollections, setWorkspaceCollections, collapsedGroups, setCollapsedGroups } =
    useAppStore.getState()
  const siblings = workspaceCollections.filter(
    (collection) => collection.projectId === args.projectId && collection.parentId === args.parentId
  )
  const id = createNonSecureContextUuid()
  setWorkspaceCollections([
    ...workspaceCollections,
    {
      id,
      projectId: args.projectId,
      parentId: args.parentId,
      name,
      order: siblings.reduce((max, collection) => Math.max(max, collection.order), -1) + 1
    }
  ])
  // A new subfolder should be visible: open its parent if it was collapsed.
  if (args.parentId && collapsedGroups.has(getWorkspaceCollectionGroupKey(args.parentId))) {
    const next = new Set(collapsedGroups)
    next.delete(getWorkspaceCollectionGroupKey(args.parentId))
    setCollapsedGroups(next)
  }
  return id
}

export function renameWorkspaceCollection(collectionId: string, name: string): void {
  const normalized = normalizeWorkspaceCollectionName(name)
  if (!normalized) {
    return
  }
  const { workspaceCollections, setWorkspaceCollections } = useAppStore.getState()
  setWorkspaceCollections(
    workspaceCollections.map((collection) =>
      collection.id === collectionId ? { ...collection, name: normalized } : collection
    )
  )
}

/** Removes the folder and its subfolders; their workspaces fall back to the project's loose rows. */
export function deleteWorkspaceCollection(collectionId: string): void {
  const { workspaceCollections, setWorkspaceCollections } = useAppStore.getState()
  const removed = getWorkspaceCollectionSubtreeIds(workspaceCollections, collectionId)
  setWorkspaceCollections(workspaceCollections.filter((collection) => !removed.has(collection.id)))
}

export function moveWorktreesToCollection(
  worktrees: readonly Pick<Worktree, 'id' | 'hostId' | 'collectionId'>[],
  collectionId: string | null
): void {
  const { updateWorktreeMeta } = useAppStore.getState()
  for (const worktree of worktrees) {
    if ((worktree.collectionId ?? null) === collectionId) {
      continue
    }
    void updateWorktreeMeta(
      worktree.id,
      { collectionId },
      { executionHostId: worktree.hostId ?? 'local' }
    )
  }
}

/** A drop target is one project's folder, or the project itself (collectionId null) for "out of any folder". */
export type WorkspaceCollectionDropTarget = { projectId: string; collectionId: string | null }

function findDroppableWorktrees(
  ids: readonly string[],
  target: WorkspaceCollectionDropTarget
): Worktree[] | null {
  const projectWorktrees = selectWorktreesByRepo(useAppStore.getState())[target.projectId] ?? []
  const found = ids.map((id) => projectWorktrees.find((worktree) => worktree.id === id))
  // Folders belong to one project: a drag that mixes projects never lands in one.
  return found.length > 0 && found.every((worktree) => worktree !== undefined) ? found : null
}

export function canDropWorktreesIntoCollection(
  ids: readonly string[],
  target: WorkspaceCollectionDropTarget
): boolean {
  return findDroppableWorktrees(ids, target) !== null
}

export function dropWorktreesIntoCollection(
  ids: readonly string[],
  target: WorkspaceCollectionDropTarget
): boolean {
  const worktrees = findDroppableWorktrees(ids, target)
  if (!worktrees) {
    return false
  }
  moveWorktreesToCollection(worktrees, target.collectionId)
  return true
}

/** null returns the folder to its automatic color. */
export function setWorkspaceCollectionColor(collectionId: string, color: string | null): void {
  const { workspaceCollections, setWorkspaceCollections } = useAppStore.getState()
  setWorkspaceCollections(
    workspaceCollections.map((collection) =>
      collection.id === collectionId ? { ...collection, color } : collection
    )
  )
}
