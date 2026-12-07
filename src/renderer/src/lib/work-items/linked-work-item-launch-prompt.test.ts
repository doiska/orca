import { describe, expect, it } from 'vitest'
import { resolveQuickCreateLinkedWorkItemPrompt } from './linked-work-item-context'

const ISSUE = {
  provider: 'github' as const,
  number: 42,
  url: 'https://github.com/acme/game/issues/42',
  title: 'Parry window too short'
}

describe('resolveQuickCreateLinkedWorkItemPrompt with a typed launch prompt', () => {
  it('submits the typed prompt on its own', () => {
    expect(resolveQuickCreateLinkedWorkItemPrompt(null, '', '  widen the parry window ')).toEqual({
      prompt: 'widen the parry window',
      draftPrompt: null
    })
  })

  it('submits linked context after the typed prompt instead of drafting it', () => {
    expect(resolveQuickCreateLinkedWorkItemPrompt(ISSUE, '', 'widen the parry window')).toEqual({
      prompt: `widen the parry window\n\n${ISSUE.url}`,
      draftPrompt: null
    })
  })

  it('keeps drafting linked context when no prompt was typed', () => {
    expect(resolveQuickCreateLinkedWorkItemPrompt(ISSUE, '')).toEqual({
      prompt: '',
      draftPrompt: ISSUE.url
    })
  })
})
