import { createTheme } from '@mui/material';
import ComputerIcon from '@mui/icons-material/Computer';
import HubIcon from '@mui/icons-material/Hub';
import React from 'react';
import type { NodeType } from './types';

declare module '@mui/material/styles' {
  interface Theme {
    nodes: Record<NodeType, { color: string; icon: React.ReactNode; label?: string }>
    canvas: {
      background: string
      cellSize: number
      gridColor: string
      gridCols: number
      gridRows: number
    }
    sidebar: {
      width: number
      background: string
      borderColor: string
      tooltipCloseDelay: number
    }
    edge: {
      color: string
      width: number
      selectedNodeOverlayAlpha: number
      previewColor: string
      previewWidth: number
      costLabelColor: string
      costLabelFontSize: number
      costLabelOffset: number
    }
  }

  interface ThemeOptions {
    nodes?: Record<NodeType, { color: string; icon: React.ReactNode; label?: string }>
    canvas?: Partial<Theme['canvas']>
    sidebar?: Partial<Theme['sidebar']>
    edge?: Partial<Theme['edge']>
  }
}

export const theme = createTheme({
  palette: {
    mode: 'dark',
  },
  nodes: {
    host: {
      color: '#4fc3f7',
      icon: <ComputerIcon fontSize="large" />,
    },
    router: {
      color: '#81c784',
      icon: <HubIcon fontSize="large" />,
    },
  },
  canvas: {
    background: '#1a1a2e',
    cellSize: 64,
    gridColor: '#2a2d4a',
    gridCols: 100,
    gridRows: 100,
  },
  sidebar: {
    width: 120,
    background: '#121212',
    borderColor: '#484848',
    tooltipCloseDelay: 80,
  },
  edge: {
    color: '#aaaaaa',
    width: 3,
    selectedNodeOverlayAlpha: 0.35,
    previewColor: '#ffffff55',
    previewWidth: 2,
    costLabelColor: '#ffffff55',
    costLabelFontSize: 14,
    costLabelOffset: 20,
  },
});
