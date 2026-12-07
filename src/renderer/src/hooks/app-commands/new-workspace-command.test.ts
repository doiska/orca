import { describe, expect, it } from 'vitest'
import type { AppState } from '../../store/types'
import { buildNewWorkspaceShortcutModalData } from './new-workspace-command'

const state = (
  activeView: AppState['activeView']
): Pick<AppState, 'activeView' | 'taskPageData'> => ({
  activeView,
  taskPageData: {}
})

describe('buildNewWorkspaceShortcutModalData', () => {
  it('creates right away from the shortcut', () => {
    expect(buildNewWorkspaceShortcutModalData(state('terminal'))).toEqual({
      telemetrySource: 'shortcut',
      autoCreate: true
    })
  })
})
