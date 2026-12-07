import React from 'react'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import type { NewWorkspaceComposerCardProps } from './new-workspace-composer-card-props'

type NewWorkspaceComposerPromptSectionProps = Pick<
  NewWorkspaceComposerCardProps,
  'agentPrompt' | 'onAgentPromptChange' | 'quickAgent' | 'createDisabled' | 'onCreate'
>

/**
 * The agent's first instruction. Enter creates the workspace and submits it;
 * a blank name takes the prompt's first words until the agent's work names it.
 */
export function NewWorkspaceComposerPromptSection({
  agentPrompt,
  onAgentPromptChange,
  quickAgent,
  createDisabled,
  onCreate
}: NewWorkspaceComposerPromptSectionProps): React.JSX.Element | null {
  const t = useTranslate()
  const inputId = React.useId()
  if (!quickAgent || !onAgentPromptChange) {
    return null
  }
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={inputId} className="text-xs font-medium text-muted-foreground">
        {t('components.newWorkspace.prompt.label', 'Prompt')}{' '}
        <span className="text-muted-foreground/70">
          {t('auto.components.NewWorkspaceComposerCard.0c5d6a479c', '[Optional]')}
        </span>
      </label>
      <Textarea
        id={inputId}
        data-workspace-prompt-input="true"
        rows={2}
        className="max-h-40 min-h-14 resize-none"
        value={agentPrompt ?? ''}
        placeholder={t(
          'components.newWorkspace.prompt.placeholder',
          'What should the agent do? Enter to create, Shift+Enter for a new line.'
        )}
        onChange={(event) => onAgentPromptChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) {
            return
          }
          event.preventDefault()
          if (!createDisabled) {
            onCreate()
          }
        }}
      />
    </div>
  )
}
