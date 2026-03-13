# Racing Packets — Claude Orientation

## What This Is
A browser-based network simulator. Users place Hosts and Routers on a canvas, connect them with Edges, and send Packets traveling along those edges.

## Tech Stack
- **Vite + React 19 + TypeScript**
- **PixiJS v8** — all canvas rendering
- **Material UI** — all UI components (dark theme)
- **ESLint** — enforces code style (see Conventions)
- Frontend lives in `frontend/`

## Directory Structure
```
frontend/src/
  theme.tsx                     # Single source of truth for all constants (colors, sizes, delays)
  types/index.ts                # NODE_TYPES, NodeType, Position { col, row }
  simulation/
    Simulation.ts               # Network state: place(), connect(), nodeAt(), nodeById()
    entities/
      nodes/
        Host.ts                 # Endpoint node (id, position)
        Router.ts               # Forwarding node (id, position)
      Edge.ts                   # Connection between two nodes (id, from, to)
  canvas/
    Canvas.tsx                  # PixiJS Application + world Container; all rendering logic
  components/
    Sidebar.tsx                 # Left panel listing NodeCards
    NodeCard.tsx                # Draggable card with icon + label per NodeType
    NodeTooltip.tsx             # Hover tooltip with node info + Connect button
  App.tsx                       # Root: wires Simulation + Canvas via callbacks
  main.tsx
```

## Current Status
- [x] Project scaffolding (Vite + React + TS + PixiJS + MUI)
- [x] Theme system (all constants centralized, no hardcoding)
- [x] Node type registry (`NODE_TYPES` → `NodeType`, TypeScript-enforced completeness)
- [x] Sidebar with draggable NodeCards (Host, Router)
- [x] Grid system: fixed 100×100 world grid, `Position = { col, row }`, cell-snapped placement
- [x] Drag-and-drop: snaps to grid, blocks occupied cells, renders node as full cell square
- [x] World Container in PixiJS (panning = set world.x / world.y)
- [x] Map panning (drag canvas to scroll world; clamped to grid bounds)
- [x] Tooltips on nodes on hover (type + grid coords + Connect button)
- [x] Edge creation (hover node → Connect → click destination; preview line, white highlight, duplicate/self-loop prevention)
- [ ] Packet sending (send along an edge)
- [ ] Simulation loop (packet animation)

## Conventions
- **No hardcoded constants.** All values live in `theme.tsx`, accessed via `useTheme()`.
- **Semicolons required.** Every statement ends with `;`. Enforced by ESLint.
- **Arrow functions only.** Use `const fn = () => {}` — never `function fn() {}`. Enforced by ESLint.
- **Bottom exports.** Define first, export at the bottom — never inline. Use `export default X;` as the last line.
- **Adding a new node type:** add to `NODE_TYPES` in `types/index.ts` — TypeScript will error in `theme.tsx` (palette) and `NodeCard.tsx` (config) until filled in.

## Architecture
- **Positions are grid coordinates `{col, row}`.** Pixel conversion happens in `Canvas.tsx` only: `pixel = col * cellSize`. Drop handler does the reverse. Panning offsets `world.x/world.y`.
- **Simulation layer** (`simulation/`) — pure TypeScript, no React/PixiJS. Source of truth for network state. `Simulation` holds `hosts[]`, `routers[]`, `edges[]`, and two lookup maps: `nodeMap` (by position key) and `nodesById` (by UUID).
- **Rendering layer** (`canvas/`) — PixiJS draws to stage. React owns the container div; PixiJS owns the canvas inside it. Exposes an imperative `CanvasHandle` via `forwardRef`/`useImperativeHandle`. Display objects (nodes, overlays, edges) are keyed by entity ID (not position) so they remain valid if nodes move.
- **UI layer** (`components/`) — MUI components overlaid on the canvas. `NodeTooltip` uses `pointerEvents: auto` and stops `pointerdown` propagation to prevent the canvas pan handler from stealing clicks.
- **Edge creation flow:** tooltip Connect button → sets `pendingSourceRef` (id + col/row) + highlights node → PixiJS `pointerdown` on destination → `onEdgeCreate(fromId, toId)` → App resolves nodes via `nodeById` → `simulation.connect()` → `canvas.drawEdge()`.

## Dev Commands
```bash
cd frontend
npm run dev      # start dev server
npm run build    # type-check + build
npm run lint     # lint
```
