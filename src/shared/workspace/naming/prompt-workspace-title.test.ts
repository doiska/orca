import { describe, expect, it } from 'vitest'
import { getPromptWorkspaceTitle, isReplaceableFirstWorkTitle } from './prompt-workspace-title'

describe('getPromptWorkspaceTitle', () => {
  it('keeps the first three words, capitalized, whatever the language', () => {
    expect(getPromptWorkspaceTitle('corrigir o parry no combate')).toBe('Corrigir o parry')
    expect(getPromptWorkspaceTitle('  fix\nthe\tlogin redirect')).toBe('Fix the login')
  })

  it('drops trailing punctuation and empty prompts', () => {
    expect(getPromptWorkspaceTitle('Why is CI red?')).toBe('Why is CI')
    expect(getPromptWorkspaceTitle('ship it!')).toBe('Ship it')
    expect(getPromptWorkspaceTitle('   ')).toBe('')
  })

  it('strips control and bidi characters like the display-name sanitizer', () => {
    const control = String.fromCharCode(7)
    const bidiOverride = String.fromCharCode(0x202e)
    expect(getPromptWorkspaceTitle(`a${control}b${bidiOverride}c d`)).toBe('A bc d')
  })
})

describe('isReplaceableFirstWorkTitle', () => {
  const isCreature = (title: string) => title === 'Swift Otter'
  const prompt = 'widen the parry window'

  it('replaces missing, creature and untouched provisional titles', () => {
    expect(isReplaceableFirstWorkTitle(undefined, prompt, isCreature)).toBe(true)
    expect(isReplaceableFirstWorkTitle('Swift Otter', prompt, isCreature)).toBe(true)
    expect(isReplaceableFirstWorkTitle('Widen the parry', prompt, isCreature)).toBe(true)
  })

  it('keeps a title the user edited', () => {
    expect(isReplaceableFirstWorkTitle('Parry tuning', prompt, isCreature)).toBe(false)
  })
})
