import { useState } from 'react'
import { CssBaseline, ThemeProvider, createTheme, Box } from '@mui/material'
import { CanvasView } from './canvas/CanvasView'
import { Toolbar } from './components/Toolbar'
import type { EntityType } from './types'

const theme = createTheme({ palette: { mode: 'dark' } })

function App() {
  const [activeTool, setActiveTool] = useState<EntityType | null>(null)

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Toolbar activeTool={activeTool} onToolSelect={setActiveTool} />
        <CanvasView />
      </Box>
    </ThemeProvider>
  )
}

export default App
