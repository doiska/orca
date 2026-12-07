import { useEffect, useRef } from 'react'
import { shouldAllowComposerEnterSubmitTarget } from '@/lib/workspace/creation/new-workspace-enter-guard'
import { isScreenSubmitShortcut } from '@/lib/keyboard/screen-submit-shortcut'
import { addAppKeyListener, removeAppKeyListener } from '@/lib/keyboard/app-keyboard-router'

/** How long a hidden auto-create waits for project, agent and setup facts before showing the composer. */
export const COMPOSER_AUTO_CREATE_READY_TIMEOUT_MS = 4_000

// Let Radix own Escape for the topmost layer. This dialog auto-focuses input, so page-style blur-first handling swallowed its first Escape.
export function useComposerSubmitShortcut({
  active,
  nestedDialogOpen,
  composerRef,
  createDisabled,
  handleCreate
}: {
  active: boolean
  nestedDialogOpen: boolean
  composerRef: React.RefObject<HTMLDivElement | null>
  createDisabled: boolean
  handleCreate: () => Promise<void>
}): void {
  useEffect(() => {
    if (!active || nestedDialogOpen) {
      // Nested dialogs own input; never submit the underlying composer through this capture handler.
      return
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      // Creation uses the screen submit chord, outside configurable app commands.
      if (!isScreenSubmitShortcut(event)) {
        return
      }
      const target = event.target
      if (!(target instanceof HTMLElement)) {
        return
      }
      if (!shouldAllowComposerEnterSubmitTarget(target, composerRef.current)) {
        return
      }
      if (createDisabled || composerRef.current?.hasAttribute('data-sparse-preset-editing')) {
        return
      }
      event.preventDefault()
      void handleCreate()
    }
    addAppKeyListener('keydown', onKeyDown)
    return () => removeAppKeyListener('keydown', onKeyDown)
  }, [active, composerRef, createDisabled, handleCreate, nestedDialogOpen])
}

/**
 * Mod+N creates with the composer's defaults without showing it. The composer
 * appears only when it needs the user: facts never settle, or the submit left
 * it open (a setup choice, an error).
 */
export function useComposerAutoCreate({
  enabled,
  ready,
  handleCreate,
  isStillOpen,
  onReveal
}: {
  enabled: boolean
  ready: boolean
  handleCreate: () => Promise<void>
  isStillOpen: () => boolean
  onReveal: () => void
}): void {
  const startedRef = useRef(false)
  useEffect(() => {
    if (!enabled) {
      return
    }
    const timer = setTimeout(() => {
      if (!startedRef.current) {
        onReveal()
      }
    }, COMPOSER_AUTO_CREATE_READY_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [enabled, onReveal])
  useEffect(() => {
    if (!enabled || !ready || startedRef.current) {
      return
    }
    startedRef.current = true
    void handleCreate().finally(() => {
      // A composer still open after submit has something to show the user.
      if (isStillOpen()) {
        onReveal()
      }
    })
  }, [enabled, ready, handleCreate, isStillOpen, onReveal])
}
