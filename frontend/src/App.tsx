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

  const handleNodeCreate = (type: NodeType, position: Position) => {
    const node = simulation.current.createNode(type, position);
    if (!node) return;
    canvas.current?.drawNode(node.id, type, position);
  };

  const handleEdgeCreate = (fromId: string, toId: string) => {
    const fromNode = simulation.current.getNodeById(fromId);
    const toNode = simulation.current.getNodeById(toId);
    if (!fromNode || !toNode) return;
    const edge = simulation.current.createEdge(fromNode, toNode);
    if (!edge) return;
    canvas.current?.drawEdge(edge.id, fromId, toId, fromNode.position, toNode.position, edge.cost);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'row' }}>
        <Sidebar />
        <Canvas ref={canvas} simulation={simulation.current} onNodeCreate={handleNodeCreate} onEdgeCreate={handleEdgeCreate} />
      </Box>
    </ThemeProvider>
  );
};

export default App;
