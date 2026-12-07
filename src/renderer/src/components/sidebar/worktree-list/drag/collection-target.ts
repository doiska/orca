import type { WorkspaceCollectionDropTarget } from '../../workspace-collections/workspace-collection-actions'

const DROP_TARGET_SELECTOR = '[data-workspace-collection-drop-target]'
const DROP_ACTIVE_ATTRIBUTE = 'data-collection-drop-active'

/** The folder (or project) header under the pointer, read from attributes SectionHeader writes. */
export function getPointerCollectionDropTarget(args: {
  container: HTMLElement | null
  x: number
  y: number
}): { element: HTMLElement; target: WorkspaceCollectionDropTarget } | null {
  if (!args.container) {
    return null
  }
  const hit = document.elementFromPoint(args.x, args.y)
  const element = hit instanceof Element ? hit.closest<HTMLElement>(DROP_TARGET_SELECTOR) : null
  const projectId = element?.dataset.workspaceCollectionProject
  if (!element || !projectId || !args.container.contains(element)) {
    return null
  }
  return {
    element,
    target: { projectId, collectionId: element.dataset.workspaceCollectionId || null }
  }
}

/** Marks one header as the live drop target; null clears every mark. */
export function setCollectionDropHighlight(
  container: HTMLElement | null,
  element: HTMLElement | null
): void {
  for (const marked of container?.querySelectorAll(`[${DROP_ACTIVE_ATTRIBUTE}]`) ?? []) {
    if (marked !== element) {
      marked.removeAttribute(DROP_ACTIVE_ATTRIBUTE)
    }
  }
  element?.setAttribute(DROP_ACTIVE_ATTRIBUTE, '')
}
