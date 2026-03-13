# Racing Packets — Claude Orientation

## What This Is
A browser-based network simulator with three modes:
- **Simulator** — educational, free-form topology builder with realistic routing algorithms
- **Scenarios** — guided scenarios demonstrating routing loops, counting-to-infinity, oscillations, etc.
- **Multiplayer** — two ISPs competing to deliver a massive file to a shared client, while sabotaging each other

Start with the Simulator. Use the infrastructure built there to eventually support Scenarios and Multiplayer.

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
    routing/
      LinkState.ts              # Link-state routing: LSA flooding + Dijkstra per router
    entities/
      nodes/
        Host.ts                 # Endpoint node (id, position)
        Router.ts               # Forwarding node (id, position, routingTable, lsdb)
      Edge.ts                   # Connection between two nodes (id, from, to, cost)
      Packet.ts                 # In-flight data unit (id, src, dst, path, progress)
  canvas/
    Canvas.tsx                  # PixiJS Application + world Container; all rendering logic
  components/
    Sidebar.tsx                 # Left panel listing NodeCards
    NodeCard.tsx                # Draggable card with icon + label per NodeType
    NodeTooltip.tsx             # Hover tooltip with node info + Connect / Send buttons
  App.tsx                       # Root: wires Simulation + Canvas via callbacks
  main.tsx
```

## Current Status

### Done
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

### Next: Packet Simulation

#### 1. Edge Costs
- [ ] Add `cost` field to `Edge` — computed from Euclidean grid distance between endpoints at creation time
- [ ] Display cost on edge (optional label or visible on hover)
- [ ] Enforce rule: Host↔Host direct links are valid (same-subnet delivery, no routing) but packet traversal across them won't invoke routing — mark these visually as "direct links"

#### 2. Graph / Adjacency
- [ ] Add adjacency map to `Simulation`: `nodeId → { neighbor: Node, edge: Edge }[]`
- [ ] Keep it updated on every `connect()` call
- [ ] Expose `neighbors(nodeId): { neighbor: Node, edge: Edge }[]`

#### 3. Link-State Routing (OSPF-like)
- [ ] Each `Router` holds:
  - `lsdb: Map<routerId, LSA>` — full topology database
  - `routingTable: Map<destinationId, nextHopId>` — computed by Dijkstra
- [ ] `LSA` = `{ originId, neighbors: { neighborId, cost }[] }`
- [ ] On topology change (edge added/removed, router added/removed): trigger `convergence()`
  - `convergence()` simulates LSA flooding — each router re-floods its own LSA to all neighbors, propagating through the graph until every router's LSDB is complete
  - Optionally animate LSA packets traveling through the network during convergence
- [ ] Each router then runs Dijkstra on its LSDB to rebuild its routing table
- [ ] `Simulation.findPath(srcHostId, dstHostId): Edge[] | null` — traces path using routing tables hop by hop
- [ ] Lives in `simulation/routing/LinkState.ts`; called by `Simulation`

#### 4. Packet Entity
- [ ] Create `simulation/entities/Packet.ts`
  ```typescript
  class Packet {
    id: string;
    srcId: string;        // source Host id
    dstId: string;        // destination Host id
    path: Edge[];         // computed route at send time
    edgeIndex: number;    // which edge currently traversing
    progress: number;     // 0–1 along current edge
    speed: number;        // cells per second (can vary later)
  }
  ```
- [ ] Add `packets: Packet[]` to `Simulation`
- [ ] Add `sendPacket(srcId, dstId): Packet | null` to `Simulation` — calls `findPath`, creates Packet, returns null if no route

#### 5. Simulation Tick
- [ ] Add `tick(deltaMs: number)` to `Simulation` — advances all in-flight packets by `speed * deltaMs / edgeCost` progress units; removes arrived packets; fires `onPacketArrived` callback
- [ ] `Canvas.tsx` uses PixiJS `Ticker` (built-in rAF wrapper) to call `simulation.tick(ticker.deltaMS)` each frame and sync packet Graphics positions

#### 6. Packet Rendering
- [ ] `Canvas.tsx` draws each Packet as a small circle Graphics on the edge layer
- [ ] `placePacket(packet)` / `removePacket(id)` added to `CanvasHandle`
- [ ] Each frame, interpolate circle position between `from` and `to` cell centers using `progress`

#### 7. Send UI
- [ ] "Send Packet" button added to `NodeTooltip` (only shown on Hosts)
- [ ] Flow: click Send on source host → source highlighted → click another host → `onSendPacket(srcId, dstId)` → App calls `simulation.sendPacket()` → `canvas.placePacket()`
- [ ] If no route exists (disconnected topology), show brief error state on tooltip

### Future: Simulator Features
- [ ] Delete nodes and edges; re-run routing convergence automatically
- [ ] Drag nodes to new positions; redraw incident edges; update edge costs; re-converge
- [ ] Speed slider (global packet speed multiplier)
- [ ] Hover router → show its routing table or LSDB in a side panel
- [ ] Distance-vector mode toggle (show counting-to-infinity, routing loops, TTL expiration)
- [ ] TTL field on packets; ICMP TTL-exceeded messages animated back to source
- [ ] Visual routing loop detection (packet cycling)
- [ ] Poisoned reverse toggle (fixes counting-to-infinity in DV mode)

### Future: Scenarios Mode
- [ ] Guided scenarios with locked topologies and step-by-step prompts
- [ ] Premade: routing loop, counting-to-infinity, oscillations, split horizon
- [ ] Teacher-configurable custom scenarios

### Future: Multiplayer (Racing Packets)
Long-term vision — two ISPs in a shared AS competing to deliver a large file (e.g. a high-res image) to a shared client in the center of the map, while sabotaging each other.

Core ideas:
- **Zones**: each player has their own placement zone; shared infrastructure in the center
- **Resources/money**: earned by serving smaller clients distributed around the map; spent on upgrades and attacks
- **Routing sabotage**: induce routing loops via crafted LSAs, poison DV routes, trigger counting-to-infinity — opponent must diagnose and respond
- **Attacks**: packet flooding (UDP DoS), DDoS via botnet of hosts, spoofed source IPs, false LSA injection
- **Defenses**: firewalls, rate limiting, route authentication, poisoned reverse, TTL tuning
- **Upgrades**: server vertical/horizontal scaling, authoritative DNS, caching, proxies, load balancers
- **Phase structure**: consider round-based execution + upgrade phases (RTS-like)
- **Events**: random topology disruptions (link failure, rogue packets from edge routers) both sides must adapt to
- **Dashboard**: per-player packet loss, throughput, latency stats — no alerts, must self-discover
- **Shared reset**: both players must agree to restore network to neutral state (for catastrophic deadlocks)

## Conventions
- **No hardcoded constants.** All values live in `theme.tsx`, accessed via `useTheme()`.
- **Semicolons required.** Every statement ends with `;`. Enforced by ESLint.
- **Arrow functions only.** Use `const fn = () => {}` — never `function fn() {}`. Enforced by ESLint.
- **Bottom exports.** Define first, export at the bottom — never inline. Use `export default X;` as the last line.
- **Adding a new node type:** add to `NODE_TYPES` in `types/index.ts` — TypeScript will error in `theme.tsx` (palette) and `NodeCard.tsx` (config) until filled in.

## Architecture
- **Positions are grid coordinates `{col, row}`.** Pixel conversion happens in `Canvas.tsx` only: `pixel = col * cellSize`. Drop handler does the reverse. Panning offsets `world.x/world.y`.
- **Simulation layer** (`simulation/`) — pure TypeScript, no React/PixiJS. Source of truth for network state. `Simulation` holds `hosts[]`, `routers[]`, `edges[]`, `packets[]`, and lookup maps: `nodeMap` (by position key), `nodesById` (by UUID), `adjacency` (by node UUID).
- **Rendering layer** (`canvas/`) — PixiJS draws to stage. React owns the container div; PixiJS owns the canvas inside it. Exposes an imperative `CanvasHandle` via `forwardRef`/`useImperativeHandle`. Display objects (nodes, overlays, edges, packets) are keyed by entity ID (not position) so they remain valid if nodes move.
- **UI layer** (`components/`) — MUI components overlaid on the canvas. `NodeTooltip` uses `pointerEvents: auto` and stops `pointerdown` propagation to prevent the canvas pan handler from stealing clicks.
- **Edge creation flow:** tooltip Connect button → sets `pendingSourceRef` (id + col/row) + highlights node → PixiJS `pointerdown` on destination → `onEdgeCreate(fromId, toId)` → App resolves nodes via `nodeById` → `simulation.connect()` → `canvas.drawEdge()`.
- **Routing**: link-state by default. Topology changes trigger `convergence()` which re-floods LSAs across all routers and rebuilds routing tables via Dijkstra. Path for a packet is traced at send time using each router's routing table hop-by-hop.
- **Tick loop**: PixiJS `Ticker` drives the simulation. Each frame, `simulation.tick(deltaMS)` advances packet progress; `Canvas` syncs Graphics positions. No React state is involved in the animation loop — all mutation is on PixiJS objects and Simulation refs.

## Testing
- Tests live in `frontend/tests/`, mirroring the `src/` structure (e.g. `tests/simulation/Simulation.test.ts`)
- Only test the simulation layer (`simulation/`) — pure TypeScript with no React or PixiJS dependencies
- Do not test Canvas or React components (require a browser environment, no meaningful logic to assert)
- Write tests alongside new simulation code; for complex algorithmic work (routing, pathfinding) prefer writing tests first
- Run `npm test` after any change to simulation logic before moving on

## Dev Commands
```bash
cd frontend
npm run dev          # start dev server
npm run build        # type-check + build
npm run lint         # lint
npm test             # run all tests (single pass)
npm run test:watch   # run tests in watch mode
```
