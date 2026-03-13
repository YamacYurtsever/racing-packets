import { useRef } from 'react';
import { CssBaseline, ThemeProvider, Box } from '@mui/material';
import { theme } from './theme';
import Canvas from './canvas/Canvas';
import type { CanvasHandle } from './canvas/Canvas';
import Sidebar from './components/Sidebar';
import Simulation from './simulation/Simulation';
import type { NodeType, Position } from './types';

const App = () => {
  const simulation = useRef(new Simulation());
  const canvas = useRef<CanvasHandle>(null);

  const handleNodeDrop = (type: NodeType, position: Position) => {
    const node = simulation.current.place(type, position);
    if (!node) return;
    canvas.current?.place(type, position);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'row' }}>
        <Sidebar />
        <Canvas ref={canvas} onNodeDrop={handleNodeDrop} />
      </Box>
    </ThemeProvider>
  );
};

export default App;
