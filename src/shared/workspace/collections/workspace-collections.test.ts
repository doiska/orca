import { describe, expect, it } from 'vitest'
import {
  buildWorkspaceCollectionTree,
  normalizeWorkspaceCollections,
  resolveWorkspaceCollectionColor
} from './workspace-collections'

describe('normalizeWorkspaceCollections', () => {
  it('roots only the folder whose own parent is missing, foreign or closes a cycle', () => {
    const normalized = normalizeWorkspaceCollections([
      { id: 'a', projectId: 'p1', parentId: 'b', name: 'A', order: 0 },
      { id: 'b', projectId: 'p1', parentId: 'a', name: 'B', order: 1 },
      { id: 'c', projectId: 'p1', parentId: 'gone', name: 'C', order: 2 },
      { id: 'd', projectId: 'p2', parentId: 'c', name: 'D', order: 0 },
      { id: 'e', projectId: 'p1', parentId: 'c', name: 'E', order: 0 },
      { id: 'e', projectId: 'p1', parentId: null, name: 'Duplicate', order: 0 },
      { id: 'f', projectId: 'p1', parentId: null, name: '   ', order: 0 },
      'garbage'
    ])
    expect(normalized).toEqual([
      { id: 'a', projectId: 'p1', parentId: null, name: 'A', order: 0 },
      { id: 'b', projectId: 'p1', parentId: 'a', name: 'B', order: 1 },
      { id: 'c', projectId: 'p1', parentId: null, name: 'C', order: 2 },
      { id: 'd', projectId: 'p2', parentId: null, name: 'D', order: 0 },
      { id: 'e', projectId: 'p1', parentId: 'c', name: 'E', order: 0 }
    ])
  })
})

describe('workspace collection colors', () => {
  it('keeps a valid color, drops an invalid one and resolves automatic colors per root', () => {
    const collections = normalizeWorkspaceCollections([
      { id: 'a', projectId: 'p', parentId: null, name: 'A', order: 0, color: '#8B5CF6' },
      { id: 'b', projectId: 'p', parentId: null, name: 'B', order: 1, color: 'not-a-color' },
      { id: 'c', projectId: 'p', parentId: 'a', name: 'C', order: 0 }
    ])
    expect(collections.map((collection) => collection.color)).toEqual([
      '#8b5cf6',
      undefined,
      undefined
    ])
    const tree = buildWorkspaceCollectionTree(collections)
    const colorOf = (id: string): string | undefined => {
      const collection = tree.byId.get(id)
      return collection ? resolveWorkspaceCollectionColor(tree, collection) : undefined
    }
    // A subfolder follows its parent; an automatic root takes its position's palette slot.
    expect(colorOf('c')).toBe('#8b5cf6')
    expect(colorOf('b')).not.toBe(colorOf('a'))
  })
})
