import { CssBaseline, ThemeProvider, Box } from '@mui/material'
import { theme } from './theme'
import { CanvasView } from './canvas/CanvasView'
import { Sidebar } from './components/Sidebar'

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'row' }}>
        <Sidebar />
        <CanvasView />
      </Box>
    </ThemeProvider>
  )
}

export default App
