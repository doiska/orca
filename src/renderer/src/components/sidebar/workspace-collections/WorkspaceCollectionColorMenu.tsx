import React from 'react'
import { Palette } from 'lucide-react'
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { normalizeRepoBadgeColor } from '../../../../../shared/repository/appearance/repo-badge-color'
import type { WorkspaceCollection } from '../../../../../shared/workspace/collections/workspace-collections'
import { setWorkspaceCollectionColor } from './workspace-collection-actions'

const AUTOMATIC_VALUE = 'automatic'

// The repo palette's hues; neutral grey is left out so a folder always reads as a band.
function getColorOptions(t: ReturnType<typeof useTranslate>): { color: string; name: string }[] {
  return [
    { color: '#ef4444', name: t('sidebar.workspaceCollection.colors.red', 'Red') },
    { color: '#f97316', name: t('sidebar.workspaceCollection.colors.orange', 'Orange') },
    { color: '#eab308', name: t('sidebar.workspaceCollection.colors.yellow', 'Yellow') },
    { color: '#22c55e', name: t('sidebar.workspaceCollection.colors.green', 'Green') },
    { color: '#14b8a6', name: t('sidebar.workspaceCollection.colors.teal', 'Teal') },
    { color: '#8b5cf6', name: t('sidebar.workspaceCollection.colors.purple', 'Purple') },
    { color: '#ec4899', name: t('sidebar.workspaceCollection.colors.pink', 'Pink') }
  ]
}

export function WorkspaceCollectionColorMenu({
  collection
}: {
  collection: WorkspaceCollection
}): React.JSX.Element {
  const t = useTranslate()
  const current = normalizeRepoBadgeColor(collection.color) ?? AUTOMATIC_VALUE
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Palette className="size-3.5" />
        {t('sidebar.workspaceCollection.color', 'Color')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-36">
        <DropdownMenuRadioGroup value={current}>
          <DropdownMenuRadioItem
            value={AUTOMATIC_VALUE}
            onSelect={() => setWorkspaceCollectionColor(collection.id, null)}
          >
            {t('sidebar.workspaceCollection.colorAutomatic', 'Automatic')}
          </DropdownMenuRadioItem>
          {getColorOptions(t).map((option) => (
            <DropdownMenuRadioItem
              key={option.color}
              value={option.color}
              onSelect={() => setWorkspaceCollectionColor(collection.id, option.color)}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: option.color }}
              />
              {option.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
