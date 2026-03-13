# Racing Packets — Claude Orientation

## What This Is
A browser-based network simulator. Users place Hosts and Routers on a canvas, connect them with Edges, and send Packets traveling along those edges.

## Tech Stack
- **Vite + React 19 + TypeScript**
- **PixiJS v8** — all canvas rendering (installed, not yet initialized)
- **Material UI** — all UI components (dark theme)
- Frontend lives in `frontend/`

## Directory Structure
```
frontend/src/
  theme.ts                      # Single source of truth for all constants (entity colors, canvas bg, sidebar width)
  types/index.ts                # ENTITY_TYPES const array + derived EntityType, Position
  simulation/
    Simulation.ts               # Central controller; holds all entity arrays
    entities/
      Host.ts                   # Endpoint node (id, position)
      Router.ts                 # Forwarding node (id, position)
      Edge.ts                   # Link between Host|Router source → target
      Packet.ts                 # Travels along an Edge; progress 0→1
  canvas/
    CanvasView.tsx              # Placeholder div with theme background; PixiJS goes here
  components/
    Sidebar.tsx                 # Left panel (width from theme) listing all entity cards
    EntityCard.tsx              # Card with colored icon + label; styled for drag-and-drop
  App.tsx                       # Root: ThemeProvider + Sidebar + CanvasView (row layout)
  main.tsx
```

## Current Status
- [x] Project scaffolding (Vite + React + TS + PixiJS + MUI)
- [x] Theme system (all constants centralized, no hardcoding)
- [x] Entity type registry (`ENTITY_TYPES` → `EntityType`, TypeScript-enforced completeness)
- [x] Sidebar UI with entity cards (visual only)
- [ ] Drag-and-drop from sidebar onto canvas
- [ ] PixiJS initialization and entity rendering
- [ ] Simulation loop (packet animation)

## Conventions
- **No hardcoded constants anywhere.** All values (colors, sizes, etc.) live in `theme.ts` and are accessed via `useTheme()`.
- **Adding a new entity:** add it to `ENTITY_TYPES` in `types/index.ts` — TypeScript will error in `theme.ts` (palette) and `EntityCard.tsx` (config) until fully filled in.

## Architecture
- **Simulation layer** (`simulation/`) — pure TypeScript, no React/PixiJS. Source of truth for network state.
- **Rendering layer** (`canvas/`) — PixiJS reads from simulation and draws. React owns the container div; PixiJS owns the canvas inside it.
- **UI layer** (`components/`) — MUI components overlaid on the canvas.

## Dev Commands
```bash
cd frontend
npm run dev      # start dev server
npm run build    # type-check + build
npm run lint     # lint
```
