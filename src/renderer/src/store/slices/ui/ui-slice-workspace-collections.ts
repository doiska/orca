import type { UISlice, UISliceSet } from './ui-slice-contract'
import { normalizeWorkspaceCollections } from '../../../../../shared/workspace/collections/workspace-collections'

export function createWorkspaceCollectionActions(
  set: UISliceSet
): Pick<UISlice, 'workspaceCollections' | 'setWorkspaceCollections'> {
  return {
    workspaceCollections: [],
    setWorkspaceCollections: (collections) => {
      const normalized = normalizeWorkspaceCollections(collections)
      window.api.ui.set({ workspaceCollections: normalized }).catch(console.error)
      set({ workspaceCollections: normalized })
    }
  }
}
