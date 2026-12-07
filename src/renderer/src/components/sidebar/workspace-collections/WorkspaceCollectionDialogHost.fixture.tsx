import { defineFixture } from '../../../component-fixtures/component-fixture'
import {
  WorkspaceCollectionDialogHost,
  openWorkspaceCollectionDialog
} from './WorkspaceCollectionDialogHost'

export const newSubfolder = defineFixture({
  width: 480,
  setup: () =>
    openWorkspaceCollectionDialog({ kind: 'create', projectId: 'game-server', parentId: 'era-2' }),
  render: () => (
    <div className="h-[260px]">
      <WorkspaceCollectionDialogHost />
    </div>
  )
})
