import { createTheme } from '@mui/material'

declare module '@mui/material/styles' {
  interface Palette {
    entity: {
      host: string
      router: string
      edge: string
      packet: string
    }
  }
  interface PaletteOptions {
    entity?: {
      host?: string
      router?: string
      edge?: string
      packet?: string
    }
  }
  interface Theme {
    canvas: { background: string }
    sidebar: { width: number }
  }
  interface ThemeOptions {
    canvas?: { background?: string }
    sidebar?: { width?: number }
  }
}

export const theme = createTheme({
  palette: {
    mode: 'dark',
    entity: {
      host: '#4fc3f7',
      router: '#81c784',
      edge: '#ffb74d',
      packet: '#f06292',
    },
  },
  canvas: {
    background: '#1a1a2e',
  },
  sidebar: {
    width: 120,
  },
})
