import { useRef } from 'react'
import { CssBaseline, ThemeProvider, Box } from '@mui/material'
import { theme } from './theme'
import { CanvasView, type CanvasViewHandle } from './canvas/CanvasView'
import { Sidebar } from './components/Sidebar'
import { Simulation } from './simulation/Simulation'
import type { NodeType, Position } from './types'

function App() {
  const simulation = useRef(new Simulation())
  const canvas = useRef<CanvasViewHandle>(null)

  function handleNodeDrop(type: NodeType, position: Position) {
    const node = simulation.current.place(type, position)
    if (!node) return // cell already occupied
    canvas.current?.place(type, position)
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'row' }}>
        <Sidebar />
        <CanvasView ref={canvas} onNodeDrop={handleNodeDrop} />
      </Box>
    </ThemeProvider>
  )
}

export default App
