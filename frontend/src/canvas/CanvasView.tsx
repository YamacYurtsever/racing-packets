import { useTheme } from '@mui/material'

export function CanvasView() {
  const theme = useTheme()

  return <div style={{ flex: 1, height: '100%', background: theme.canvas.background }} />
}
