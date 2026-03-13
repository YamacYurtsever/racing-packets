import { CssBaseline, ThemeProvider, Box } from '@mui/material'
import { theme } from './theme'
import { CanvasView } from './canvas/CanvasView'
import { Sidebar } from './components/Sidebar'
import type { EntityType, Position } from './types'

function App() {
  function handleEntityDrop(type: EntityType, position: Position) {
    console.log('dropped', type, position)
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'row' }}>
        <Sidebar />
        <CanvasView onEntityDrop={handleEntityDrop} />
      </Box>
    </ThemeProvider>
  )
}

export default App
