import { Paper, Box, useTheme } from '@mui/material'
import { EntityCard } from './EntityCard'
import { ENTITY_TYPES } from '../types'

export function Sidebar() {
  const theme = useTheme()

  return (
    <Paper
      square
      elevation={0}
      sx={{
        width: theme.sidebar.width,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid',
        borderColor: 'divider',
        py: 2,
        px: 1.5,
        gap: 1,
        flexShrink: 0,
      }}
    >
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: "center", gap: 2 }}>
        {ENTITY_TYPES.map((type) => (
          <EntityCard key={type} type={type} />
        ))}
      </Box>
    </Paper>
  )
}
