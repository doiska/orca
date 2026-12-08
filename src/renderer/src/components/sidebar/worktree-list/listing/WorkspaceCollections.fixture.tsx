// Group by Project with user-made folders: Era 2 > Combat nests under Era 2, Era 1 is collapsed.
import { useRef } from 'react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { stubBots } from '../../../../component-fixtures/fixture-bots'
import type { AppState } from '@/store/types'
import type { VirtualizedScrollAnchor } from '@/lib/list-interaction/virtualized-scrolling/useVirtualizedScrollAnchor'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { WorkspaceCollection } from '../../../../../../shared/workspace/collections/workspace-collections'
import { getWorkspaceCollectionGroupKey } from '../../../../../../shared/workspace/collections/workspace-collections'
import { ConfirmationDialogProvider } from '../../../dismiss/confirmation/confirmation-dialog'
import SidebarHeader from '../../chrome/SidebarHeader'
import WorktreeList from './WorktreeList'

const REPO: Repo = {
  id: 'game-server',
  path: '/work/game-server',
  displayName: 'game-server',
  badgeColor: '#3b82f6',
  addedAt: 0
}

const workspace = (
  id: string,
  displayName: string,
  minutesAgo: number,
  collectionId?: string,
  workspaceStatus?: Worktree['workspaceStatus']
): Worktree => ({
  id: `${REPO.id}::/work/${id}`,
  repoId: REPO.id,
  path: `/work/${id}`,
  head: 'abc123',
  branch: `refs/heads/${id}`,
  isBare: false,
  isMainWorktree: false,
  displayName,
  comment: '',
  linkedIssue: null,
  linkedPR: null,
  linkedLinearIssue: null,
  isArchived: false,
  isUnread: false,
  isPinned: false,
  sortOrder: 0,
  lastActivityAt: Date.now() - minutesAgo * 60_000,
  ...(collectionId ? { collectionId } : {}),
  ...(workspaceStatus ? { workspaceStatus } : {})
})

const COLLECTIONS: WorkspaceCollection[] = [
  { id: 'era-1', projectId: REPO.id, parentId: null, name: 'Era 1', order: 0 },
  { id: 'era-2', projectId: REPO.id, parentId: null, name: 'Era 2', order: 1 },
  { id: 'combat', projectId: REPO.id, parentId: 'era-2', name: 'Combat', order: 0 },
  { id: 'inventory', projectId: REPO.id, parentId: 'era-2', name: 'Inventory', order: 1 }
]

const WORKSPACES = [
  workspace('legacy-login', 'Legacy login', 900, 'era-1'),
  workspace('hit-detection', 'Hit detection', 3, 'combat'),
  workspace('parry-window', 'Parry window', 8, 'combat'),
  workspace('stagger', 'Stagger tuning', 30, 'combat', 'completed'),
  workspace('stack-split', 'Stack split', 12, 'inventory'),
  workspace('era-2-balance', 'Balance pass', 45, 'era-2', 'completed'),
  workspace('ci-cache', 'CI cache', 5)
]

function Sidebar(): React.JSX.Element {
  const scrollOffsetRef = useRef(0)
  const scrollAnchorRef = useRef<VirtualizedScrollAnchor>(null)
  return (
    <ConfirmationDialogProvider>
      <div
        data-sidebar-window=""
        className="flex flex-col overflow-hidden bg-worktree-sidebar text-worktree-sidebar-foreground"
        style={{ height: 640 }}
      >
        <SidebarHeader collapsible onWorkspaceBoardMenuOpenChange={() => {}} />
        <div className="flex min-h-0 flex-1 flex-col">
          <WorktreeList scrollOffsetRef={scrollOffsetRef} scrollAnchorRef={scrollAnchorRef} />
        </div>
      </div>
    </ConfirmationDialogProvider>
  )
}

const store = (view: Partial<AppState>): Partial<AppState> => ({
  repos: [REPO],
  worktreesByRepo: { [REPO.id]: WORKSPACES },
  workspaceCollections: COLLECTIONS,
  groupBy: 'repo',
  sortBy: 'recent',
  ...view
})

export const nestedFolders = defineFixture({
  width: 320,
  setup: () => stubBots([]),
  store: store({ collapsedGroups: new Set([getWorkspaceCollectionGroupKey('era-1')]) }),
  render: () => <Sidebar />
})

// The raised card styles draw their own surface, which must stay inside the folder frame.
export const nestedFoldersCardsV1 = defineFixture({
  ...nestedFolders,
  store: store({
    worktreeCardsIntroChoice: 'v1',
    activeWorktreeId: 'game-server::/work/hit-detection'
  })
})

export const nestedFoldersCardsV2 = defineFixture({
  ...nestedFolders,
  store: store({
    worktreeCardsIntroChoice: 'v2',
    activeWorktreeId: 'game-server::/work/legacy-login'
  })
})

// Each status lane gathers its own workspaces by folder; folders empty in a lane stay out of it.
export const statusGroupingWithFolders = defineFixture({
  width: 320,
  setup: () => stubBots([]),
  store: store({ groupBy: 'workspace-status' }),
  render: () => <Sidebar />
})

// Holds a pointer drag over a folder header without dropping, to show its drop highlight.
async function dragRowOntoHeader(frame: HTMLElement, rowText: string, headerText: string) {
  const frameDocument = frame.ownerDocument
  const nextFrame = (): Promise<number> => new Promise(requestAnimationFrame)
  const view = frameDocument.defaultView ?? window
  await nextFrame()
  const row = Array.from(
    frameDocument.querySelectorAll<HTMLElement>('[data-worktree-host-identity]')
  ).find((element) => element.textContent?.includes(rowText))
  const header = Array.from(
    frameDocument.querySelectorAll<HTMLElement>('[data-workspace-collection-drop-target]')
  ).find((element) => element.textContent?.includes(headerText))
  if (!row || !header) {
    return
  }
  const from = row.getBoundingClientRect()
  const to = header.getBoundingClientRect()
  const point = (x: number, y: number) => ({
    bubbles: true,
    pointerId: 1,
    pointerType: 'mouse',
    clientX: x,
    clientY: y,
    button: 0
  })
  frameDocument
    .elementFromPoint(from.left + 40, from.top + 10)
    ?.dispatchEvent(new PointerEvent('pointerdown', point(from.left + 40, from.top + 10)))
  for (let step = 1; step <= 8; step += 1) {
    const y = from.top + 10 + ((to.top + to.height / 2 - from.top - 10) * step) / 8
    view.dispatchEvent(new PointerEvent('pointermove', point(to.left + 60, y)))
    await nextFrame()
  }
  await new Promise((resolve) => setTimeout(resolve, 250))
  view.dispatchEvent(new PointerEvent('pointermove', point(to.left + 61, to.top + to.height / 2)))
  await nextFrame()
  await nextFrame()
}

export const dragOverFolder = defineFixture({
  ...nestedFolders,
  store: store({}),
  interact: (frame) => dragRowOntoHeader(frame, 'Hit detection', 'Era 1')
})
