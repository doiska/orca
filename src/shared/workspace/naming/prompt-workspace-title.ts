const PROMPT_TITLE_WORDS = 3
const PROMPT_TITLE_MAX_LENGTH = 48

/**
 * Provisional workspace title from the first words of a launch prompt. The
 * first-work rename recomputes it from the same prompt to tell an untouched
 * provisional title from one the user edited.
 */
export function getPromptWorkspaceTitle(prompt: string): string {
  const words = prompt
    // Same characters the create-time display-name sanitizer drops.
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\p{Bidi_Control}/gu, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, PROMPT_TITLE_WORDS)
    .join(' ')
    .slice(0, PROMPT_TITLE_MAX_LENGTH)
    .replace(/[\s.,;:!?]+$/u, '')
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : ''
}

/** The first-work rename replaces only titles nobody chose: none, a creature name, or the prompt's provisional title. */
export function isReplaceableFirstWorkTitle(
  currentTitle: string | undefined,
  firstPrompt: string,
  isCreatureName: (title: string) => boolean
): boolean {
  return (
    !currentTitle ||
    isCreatureName(currentTitle) ||
    currentTitle === getPromptWorkspaceTitle(firstPrompt)
  )
}
