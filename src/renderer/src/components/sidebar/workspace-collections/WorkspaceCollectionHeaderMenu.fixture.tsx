import { defineFixture } from '../../../component-fixtures/component-fixture'
import { WorkspaceCollectionHeaderMenu } from './WorkspaceCollectionHeaderMenu'

export const colorSubmenu = defineFixture({
  width: 420,
  render: () => (
    <div className="flex h-[360px] justify-start bg-worktree-sidebar p-4 text-foreground">
      <WorkspaceCollectionHeaderMenu
        collection={{
          id: 'combat',
          projectId: 'game-server',
          parentId: null,
          name: 'Combat',
          order: 0,
          color: '#8b5cf6'
        }}
      />
    </div>
  ),
  interact: async (frame) => {
    const nextFrame = (): Promise<number> => new Promise(requestAnimationFrame)
    const trigger = frame.querySelector<HTMLElement>('button')
    trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    await nextFrame()
    const color = Array.from(
      frame.ownerDocument.querySelectorAll<HTMLElement>('[data-slot="dropdown-menu-sub-trigger"]')
    ).find((item) => item.textContent === 'Color')
    color?.focus()
    color?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await nextFrame()
  }
})
