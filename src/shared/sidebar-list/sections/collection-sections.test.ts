import { describe, expect, it } from 'vitest'
import type { Worktree } from '../../worktree/types'
import {
  buildWorkspaceCollectionTree,
  getWorkspaceCollectionGroupKey,
  type WorkspaceCollection
} from '../../workspace/collections/workspace-collections'
import type { WorktreeOccurrence } from '../lineage/worktree-occurrence-plan'
import type { Row } from '../row-types'
import { appendLaneCollectionRows } from './collection-sections'

const LANE = 'status:in-progress'

const COLLECTIONS: WorkspaceCollection[] = [
  { id: 'perf', projectId: 'game', parentId: null, name: 'Perf', order: 0 },
  { id: 'empty', projectId: 'game', parentId: null, name: 'Empty here', order: 1 },
  { id: 'auth', projectId: 'site', parentId: null, name: 'Auth', order: 0 }
]

function occurrence(
  id: string,
  repoId: string,
  collectionId?: string
): WorktreeOccurrence<Worktree> {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the folder layout reads only id, repoId and collectionId.
  const row = { id, repoId, ...(collectionId ? { collectionId } : {}) } as Worktree
  return {
    key: id,
    row,
    sectionKey: LANE,
    placement: 'natural',
    sectionPath: { key: LANE },
    depth: 0,
    childCount: 0,
    isLastChild: true,
    showProjectName: false
  }
}

function layout(occurrences: WorktreeOccurrence<Worktree>[], collapsed: string[] = []): string[] {
  const result: Row[] = []
  const lines: string[] = []
  appendLaneCollectionRows({
    result,
    tree: buildWorkspaceCollectionTree(COLLECTIONS),
    sectionKey: LANE,
    laneDepth: 0,
    collapsedGroups: new Set(collapsed),
    plan: { bySection: new Map([[LANE, occurrences]]), preferredByIdentity: new Map() },
    appendRows: (depth, include) => {
      for (const entry of occurrences.filter((candidate) => include?.(candidate) ?? true)) {
        result.push({
          type: 'header',
          key: `row:${entry.row.id}`,
          label: entry.row.id,
          count: 0,
          icon: { kind: 'project' },
          projectGroupDepth: depth
        })
      }
    }
  })
  for (const row of result) {
    if (row.type === 'header') {
      lines.push(row.workspaceCollection ? `${row.label} (${row.count})` : `  ${row.label}`)
    }
  }
  return lines
}

describe('appendLaneCollectionRows', () => {
  it('gathers a lane by folder across projects, hiding folders empty in this lane', () => {
    expect(
      layout([
        occurrence('cache', 'game', 'perf'),
        occurrence('login', 'site'),
        occurrence('oauth', 'site', 'auth'),
        occurrence('lazy', 'game', 'perf')
      ])
    ).toEqual(['Perf (2)', '  cache', '  lazy', 'Auth (1)', '  oauth', '  login'])
  })

  it('keeps a lane flat when none of its workspaces sit in a folder', () => {
    expect(layout([occurrence('login', 'site'), occurrence('gone', 'site', 'deleted')])).toEqual([
      '  login',
      '  gone'
    ])
  })

  it('collapses a folder in one lane by its lane-scoped key', () => {
    expect(
      layout([occurrence('cache', 'game', 'perf')], [getWorkspaceCollectionGroupKey('perf', LANE)])
    ).toEqual(['Perf (1)'])
    expect(getWorkspaceCollectionGroupKey('perf', LANE)).not.toBe(
      getWorkspaceCollectionGroupKey('perf')
    )
  })
})
