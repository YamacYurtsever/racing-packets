import { createTheme } from '@mui/material'

declare module '@mui/material/styles' {
  interface Palette {
    node: {
      host: string
      router: string
    }
  }
  interface PaletteOptions {
    node: {
      host: string
      router: string
    }
  }
  interface Theme {
    canvas: {
      background: string
      cellSize: number
      gridColor: string
      gridCols: number
      gridRows: number
    }
    sidebar: { width: number }
  }
  interface ThemeOptions {
    canvas: {
      background: string
      cellSize: number
      gridColor: string
      gridCols: number
      gridRows: number
    }
    sidebar: { width: number }
  }
}

export const theme = createTheme({
  palette: {
    mode: 'dark',
    node: {
      host: '#4fc3f7',
      router: '#81c784',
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
  },
})
