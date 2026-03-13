# Racing Packets — Claude Orientation

## What This Is
A browser-based network simulator. Users place Hosts and Routers on a canvas, connect them with Edges, and send Packets traveling along those edges.

## Tech Stack
- **Vite + React 19 + TypeScript**
- **PixiJS v8** — all canvas rendering
- **Material UI** — all UI components (dark theme)
- Frontend lives in `frontend/`

## Directory Structure
```
frontend/src/
  theme.ts                      # Single source of truth for all constants (node colors, canvas bg, sidebar width)
  types/index.ts                # NODE_TYPES, NodeType, Position { col, row }
  simulation/
    Simulation.ts               # Holds host/router arrays; place() dispatches via nodeFactories record
    entities/
      Host.ts                   # Endpoint node (id, position)
      Router.ts                 # Forwarding node (id, position)
  canvas/
    CanvasView.tsx              # PixiJS Application + world Container; grid drawn on init; place() and drop handler use grid coords
  components/
    Sidebar.tsx                 # Left panel listing NodeCards
    NodeCard.tsx                # Draggable card with icon + label per NodeType
  App.tsx                       # Root: wires Simulation + CanvasView via handleNodeDrop
  main.tsx
```

## Current Status
- [x] Project scaffolding (Vite + React + TS + PixiJS + MUI)
- [x] Theme system (all constants centralized, no hardcoding)
- [x] Node type registry (`NODE_TYPES` → `NodeType`, TypeScript-enforced completeness)
- [x] Sidebar with draggable NodeCards (Host, Router only)
- [x] Grid system: fixed 100×100 world grid, `Position = { col, row }`, cell-snapped placement
- [x] Drag-and-drop: snaps to grid, blocks occupied cells, renders node as full cell square
- [x] World Container in PixiJS (panning = set world.x / world.y)
- [x] Map panning (drag canvas to scroll world; clamped to grid bounds)
- [ ] Debug mode?
- [ ] Tooltips on nodes on hover
- [ ] Edge creation (click two nodes)
- [ ] Packet sending (send along an edge)
- [ ] Simulation loop (packet animation)

## Conventions
- **No hardcoded constants.** All values live in `theme.ts`, accessed via `useTheme()`.
- **Adding a new node type:** add to `NODE_TYPES` in `types/index.ts` — TypeScript will error in `theme.ts` (palette), `NodeCard.tsx` (config), and `CanvasView.tsx` (drawNode) until filled in.
- **Edge and Packet** are not yet implemented. They are separate from the node system and will have their own interaction model (not drag-and-drop).

## Architecture
- **Positions are grid coordinates `{col, row}`.** Pixel conversion happens in `CanvasView` only: `pixel = col * cellSize`. Drop handler does the reverse. Panning offsets `world.x/world.y`.
- **Simulation layer** (`simulation/`) — pure TypeScript, no React/PixiJS. Source of truth for network state.
- **Rendering layer** (`canvas/`) — PixiJS draws to stage. React owns the container div; PixiJS owns the canvas inside it.
- **UI layer** (`components/`) — MUI components overlaid on the canvas.

## Dev Commands
```bash
cd frontend
npm run dev      # start dev server
npm run build    # type-check + build
npm run lint     # lint
```
