import * as z from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { sliceAtCodeUnitLimit } from '../../text/surrogate-safe-text-slice'
import { REPO_COLORS, normalizeRepoBadgeColor } from '../../repository/appearance/repo-badge-color'

/** A user-made folder that groups a project's workspaces in the sidebar; nests via parentId. */
export type WorkspaceCollection = {
  id: string
  /** The project (repo id) whose header the folder sits under. */
  projectId: string
  parentId: string | null
  name: string
  order: number
  /** A palette hex; absent means automatic (root folders cycle the palette, subfolders follow their parent). */
  color?: string | null
}

/** A row's slice of its top-level folder's frame: the header opens it, the last row closes it. */
export type WorkspaceCollectionBlock = {
  depth: number
  color: string
  opens: boolean
  closes: boolean
}

// The repo palette minus its neutral grey, so every folder reads as a distinct band.
const AUTO_COLLECTION_COLORS = REPO_COLORS.slice(1)

/** A folder's explicit color, else its parent's, else the palette slot of its root's position. */
export function resolveWorkspaceCollectionColor(
  tree: WorkspaceCollectionTree,
  collection: WorkspaceCollection
): string {
  const explicit = normalizeRepoBadgeColor(collection.color)
  if (explicit) {
    return explicit
  }
  const parent = collection.parentId ? tree.byId.get(collection.parentId) : undefined
  if (parent) {
    return resolveWorkspaceCollectionColor(tree, parent)
  }
  const index = tree.childrenOf(collection.projectId, null).indexOf(collection)
  return AUTO_COLLECTION_COLORS[Math.max(0, index) % AUTO_COLLECTION_COLORS.length]
}

export const MAX_WORKSPACE_COLLECTION_NAME_LENGTH = 64
const MAX_WORKSPACE_COLLECTIONS = 500
const WORKSPACE_COLLECTION_GROUP_PREFIX = 'workspace-collection:'

/** A lane-scoped key lets the same folder collapse independently in each status lane. */
export function getWorkspaceCollectionGroupKey(collectionId: string, scopeKey?: string): string {
  const key = `${WORKSPACE_COLLECTION_GROUP_PREFIX}${collectionId}`
  return scopeKey ? `${scopeKey}>${key}` : key
}

export function getWorkspaceCollectionIdFromGroupKey(key: string): string | null {
  return key.startsWith(WORKSPACE_COLLECTION_GROUP_PREFIX)
    ? key.slice(WORKSPACE_COLLECTION_GROUP_PREFIX.length)
    : null
}

export function normalizeWorkspaceCollectionName(name: string): string {
  return sliceAtCodeUnitLimit(
    name.trim().replace(/\s+/g, ' '),
    MAX_WORKSPACE_COLLECTION_NAME_LENGTH
  )
}

// Lenient on parentId/order so one odd field never drops a user's folder.
const PersistedWorkspaceCollection = lazyZodSchema(() =>
  z.object({
    id: z.string().min(1),
    projectId: z.string().min(1),
    parentId: z.string().nullish().catch(null),
    name: z.string(),
    order: z.number().catch(0),
    color: z.string().nullish().catch(null)
  })
)

/** Drops malformed entries; a parent that is missing, in another project or part of a cycle becomes root. */
export function normalizeWorkspaceCollections(value: unknown): WorkspaceCollection[] {
  if (!Array.isArray(value)) {
    return []
  }
  const byId = new Map<string, WorkspaceCollection>()
  for (const entry of value) {
    if (byId.size >= MAX_WORKSPACE_COLLECTIONS) {
      break
    }
    const parsed = PersistedWorkspaceCollection.safeParse(entry)
    if (!parsed.success || byId.has(parsed.data.id)) {
      continue
    }
    const { id, projectId, parentId, order } = parsed.data
    const name = normalizeWorkspaceCollectionName(parsed.data.name)
    if (!name) {
      continue
    }
    byId.set(id, {
      id,
      projectId,
      parentId: parentId || null,
      name,
      order: Number.isFinite(order) ? order : 0,
      ...(normalizeRepoBadgeColor(parsed.data.color)
        ? { color: normalizeRepoBadgeColor(parsed.data.color) }
        : {})
    })
  }
  // A parent that is missing or in another project roots only its own child.
  for (const collection of byId.values()) {
    const parent = collection.parentId ? byId.get(collection.parentId) : undefined
    if (collection.parentId && (!parent || parent.projectId !== collection.projectId)) {
      collection.parentId = null
    }
  }
  // Cut each cycle once, at the first folder in list order that closes it.
  for (const collection of byId.values()) {
    const visited = new Set<string>([collection.id])
    let parentId = collection.parentId
    while (parentId) {
      if (visited.has(parentId)) {
        collection.parentId = null
        break
      }
      visited.add(parentId)
      parentId = byId.get(parentId)?.parentId ?? null
    }
  }
  return [...byId.values()]
}

export type WorkspaceCollectionTree = {
  byId: ReadonlyMap<string, WorkspaceCollection>
  /** Children in display order, keyed by parent id; roots of a project under `root:<projectId>`. */
  childrenOf: (projectId: string, parentId: string | null) => readonly WorkspaceCollection[]
  /** The id when it names a folder of this project, else null (deleted or foreign folders fall back to loose). */
  resolve: (projectId: string, collectionId: string | null | undefined) => string | null
  /** Root-first chain of folder ids ending at collectionId. */
  ancestry: (collectionId: string) => string[]
}

const EMPTY_COLLECTIONS: readonly WorkspaceCollection[] = []

function compareCollections(a: WorkspaceCollection, b: WorkspaceCollection): number {
  return a.order - b.order || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
}

export function buildWorkspaceCollectionTree(
  collections: readonly WorkspaceCollection[]
): WorkspaceCollectionTree {
  const byId = new Map<string, WorkspaceCollection>()
  const children = new Map<string, WorkspaceCollection[]>()
  for (const collection of collections) {
    byId.set(collection.id, collection)
  }
  for (const collection of collections) {
    const key =
      collection.parentId && byId.has(collection.parentId)
        ? collection.parentId
        : `root:${collection.projectId}`
    const list = children.get(key)
    if (list) {
      list.push(collection)
    } else {
      children.set(key, [collection])
    }
  }
  for (const list of children.values()) {
    list.sort(compareCollections)
  }
  return {
    byId,
    childrenOf: (projectId, parentId) =>
      children.get(parentId ?? `root:${projectId}`) ?? EMPTY_COLLECTIONS,
    resolve: (projectId, collectionId) => {
      if (!collectionId) {
        return null
      }
      return byId.get(collectionId)?.projectId === projectId ? collectionId : null
    },
    ancestry: (collectionId) => {
      const chain: string[] = []
      const visited = new Set<string>()
      let current = byId.get(collectionId)
      while (current && !visited.has(current.id)) {
        visited.add(current.id)
        chain.unshift(current.id)
        current = current.parentId ? byId.get(current.parentId) : undefined
      }
      return chain
    }
  }
}

/** Folder ids removed with collectionId: itself and every folder nested under it. */
export function getWorkspaceCollectionSubtreeIds(
  collections: readonly WorkspaceCollection[],
  collectionId: string
): Set<string> {
  const ids = new Set<string>([collectionId])
  let grew = true
  while (grew) {
    grew = false
    for (const collection of collections) {
      if (collection.parentId && ids.has(collection.parentId) && !ids.has(collection.id)) {
        ids.add(collection.id)
        grew = true
      }
    }
  }
  return ids
}
