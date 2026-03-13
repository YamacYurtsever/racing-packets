import { Paper, Typography, Box, useTheme } from '@mui/material'
import ComputerIcon from '@mui/icons-material/Computer'
import HubIcon from '@mui/icons-material/Hub'
import type { NodeType } from '../types'

const config: Record<NodeType, { label: string; icon: React.ReactNode }> = {
  host:   { label: 'Host',   icon: <ComputerIcon fontSize="large" /> },
  router: { label: 'Router', icon: <HubIcon fontSize="large" /> },
}

interface NodeCardProps {
  type: NodeType
}

export function NodeCard({ type }: NodeCardProps) {
  const theme = useTheme()
  const { label, icon } = config[type]
  const color = theme.palette.node[type]

  return (
    <Paper
      variant="outlined"
      draggable
      onDragStart={(e) => e.dataTransfer.setData('nodeType', type)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.5,
        px: 2,
        py: 1.5,
        cursor: 'grab',
        userSelect: 'none',
        color,
        borderColor: 'divider',
        transition: 'border-color 0.15s, background-color 0.15s',
        '&:hover': {
          borderColor: color,
          backgroundColor: 'action.hover',
        },
        '&:active': {
          cursor: 'grabbing',
        },
      }}
    >
      <Box sx={{ lineHeight: 0 }}>{icon}</Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', letterSpacing: 1, textTransform: 'uppercase' }}>
        {label}
      </Typography>
    </Paper>
  )
}
