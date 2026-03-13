import { ToggleButton, ToggleButtonGroup } from '@mui/material'
import type { EntityType } from '../types'

interface ToolbarProps {
  activeTool: EntityType | null
  onToolSelect: (tool: EntityType | null) => void
}

export function Toolbar({ activeTool, onToolSelect }: ToolbarProps) {
  const tools: EntityType[] = ['host', 'router', 'edge', 'packet']

  return (
    <ToggleButtonGroup
      value={activeTool}
      exclusive
      onChange={(_, value) => onToolSelect(value)}
      sx={{ p: 1, bgcolor: 'background.paper' }}
    >
      {tools.map((tool) => (
        <ToggleButton key={tool} value={tool} size="small">
          {tool}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}
