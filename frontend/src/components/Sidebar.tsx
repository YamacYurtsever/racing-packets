import { Paper, Typography, Divider, Box, useTheme } from '@mui/material'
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
      <Typography
        variant="overline"
        sx={{ color: 'text.disabled', textAlign: "center", letterSpacing: 2, px: 0.5, lineHeight: 1 }}
      >
        Entities
      </Typography>

      <Divider sx={{ mb: 0.5 }} />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {ENTITY_TYPES.map((type) => (
          <EntityCard key={type} type={type} />
        ))}
      </Box>
    </Paper>
  )
}
