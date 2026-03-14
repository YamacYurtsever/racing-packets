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
- **Vitest** — unit testing (simulation layer only)
- **ESLint** — enforces code style (see Conventions)
- Frontend lives in `frontend/`

## Directory Structure
```
frontend/src/
  theme.tsx                     # Single source of truth for all constants (colors, sizes, delays)
  types/index.ts                # NODE_TYPES, NodeType, Position { col, row }
  simulation/
    Simulation.ts               # Network state: createNode(), createEdge(), neighbors(), sendPacket(), tick(), triggerConvergence()
    routing/
      LinkState.ts              # LSA type, buildLSA, floodLSAs, dijkstra, convergence()
    entities/
      nodes/
        Host.ts                 # Endpoint node (id, position)
        Router.ts               # Forwarding node (id, position, lsdb, routingTable, queue, bufferSize, processingRate)
      Edge.ts                   # Connection between two nodes (id, from, to, cost)
      Packet.ts                 # In-flight data unit (id, srcId, dstId, currentEdge, fromNodeId, progress, speed, ttl, seqNum, type)
  canvas/
    Canvas.tsx                  # PixiJS Application + world Container; all rendering logic
  components/
    Sidebar.tsx                 # Left panel listing NodeCards
    NodeCard.tsx                # Draggable card with icon + label per NodeType
    NodeTooltip.tsx             # Hover tooltip with node info + Connect / Send buttons
  App.tsx                       # Root: wires Simulation + Canvas via callbacks
  main.tsx
frontend/tests/
  simulation/
    Simulation.test.ts          # Tests for Simulation (createNode, createEdge, neighbors, cost, constraints)
    LinkState.test.ts           # Tests for dijkstra() and convergence()
    PacketSimulation.test.ts    # Tests for sendPacket() and tick() (packet lifecycle, drops, ACKs)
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

#### 1. Edge Costs ✓
- [x] `cost` field on `Edge` — Euclidean grid distance, rounded to 1 decimal
- [x] Cost label rendered on edge midpoint (PixiJS `Text`, themed color/size/offset)
- [x] Connection constraint: at least one endpoint must be a `Router` (enforced in `createEdge` + preview line suppression)

#### 2. Graph / Adjacency ✓
- [x] `adjacency` map in `Simulation`: `nodeId → { neighbor: Node, edge: Edge }[]`
- [x] Updated bidirectionally on every `createEdge()` call; initialized empty on `createNode()`
- [x] Exposed via `neighbors(nodeId): { neighbor: Node, edge: Edge }[]`

#### 3. Link-State Routing (OSPF-like) ✓
- [x] `Router` holds `lsdb: Map<routerId, LSA>` and `routingTable: Map<destinationId, nextHopId>`
- [x] `LSA = { originId, routerNeighbors: { neighborId, cost }[], hostNeighbors: { neighborId, cost }[] }`
  - `routerNeighbors` — used for flooding and Dijkstra
  - `hostNeighbors` — carried in LSA so remote routers learn which hosts are reachable via which router (analogous to OSPF stub networks)
- [x] `convergence()` in `LinkState.ts`: floods LSAs via BFS through router subgraph → each router runs Dijkstra → routing table includes both router destinations and host destinations (direct + via next hop)
- [x] `triggerConvergence()` called after every successful `createNode()` and `createEdge()`
- [x] Packet forwarding is **per-hop at tick time** (not pre-computed at send time) — each router independently looks up its routing table when a packet arrives, which handles mid-flight topology changes

#### 3b. Animated LSA Flooding (upgrade to above)
- [ ] `convergence()` becomes `initiateConvergence(routerId)` — instead of computing instantly, injects `LSAPacket` entities into the network from the originating router
- [ ] `LSAPacket` travels edges like a data packet; on arrival at a router: update that router's LSDB, re-run Dijkstra, re-flood to all neighbors except the one it arrived from (standard flooding suppression)
- [ ] Routing tables update incrementally as LSAs propagate — during convergence, tables are in an intermediate state (stale routes possible, realistic)
- [ ] LSA packets are visually distinct from data packets (different color/shape in Canvas)
- [ ] Data packets sent during convergence may be dropped if no route yet exists → triggers ICMP unreachable

#### 4. Packet Entity ✓
- [x] `simulation/entities/Packet.ts` — `id, srcId, dstId, currentEdge, fromNodeId, progress, speed, ttl, seqNum, type`
  - `speed` = progress per tick per unit edge cost (default `0.05`)
  - `fromNodeId` determines direction: `toNode = edge.from.id === fromNodeId ? edge.to : edge.from`
- [x] `packets: Map<string, Packet>` in `Simulation` (private); exposed via `getPackets()`
- [x] `sendPacket(srcId, dstId): Packet | null` — finds adjacent router from src host, verifies route, creates Packet on src→router edge; null if no adjacent router or no route

#### 5. Simulation Tick ✓
- [x] `tick()` on `Simulation` — advances simulation by exactly **1 abstract tick**:
  - Each in-flight packet: `progress += speed / currentEdge.cost`
  - On arrival:
    - **Destination host** → fire `onPacketArrived`, remove packet, spawn ACK back toward source
    - **Router** → decrement TTL (drop + ICMP if 0); enqueue into router buffer; if buffer full → drop + ICMP; dequeue up to `processingRate` packets and forward via `routingTable`
    - **No route** → drop + ICMP, fire `onPacketDropped`
- [x] Callbacks on `Simulation`: `onPacketMoved`, `onPacketArrived`, `onPacketDropped`, `onICMP`
- [ ] `Canvas.tsx` PixiJS `Ticker` accumulates real ms, fires simulation ticks at the configured `tickRate` (ticks/second):
  ```typescript
  accumulator += ticker.deltaMS;
  while (accumulator >= msPerTick) { simulation.tick(); accumulator -= msPerTick; }
  canvas.sync(); // always renders at display frame rate
  ```
- [x] `Canvas.tsx` PixiJS `Ticker` accumulates real ms, fires `simulation.tick()` at `tickRate` ticks/second; `syncPackets()` runs every display frame to interpolate packet positions
- [ ] `tickRate` is a runtime setting — the speed slider just changes this value

#### 5b. Router Buffer & Queue Model
- [ ] Each `Router` has:
  - `bufferSize: number` — max packets in queue (configurable per router, e.g. 10–100)
  - `processingRate: number` — max packets dequeued **per tick** (models CPU/forwarding speed)
  - `queue: Packet[]` — FIFO waiting queue
- [ ] Visual feedback: router node color/glow shifts as queue fills (green → yellow → red); on drop, brief flash
- [ ] Queue depth drives the fun: congestion, tail-drop, and cascade failures are all emergent

#### 5c. Reliable Delivery (TCP-like)
- [ ] Source host maintains a `pendingAcks: Map<seqNum, { packet, sentTick, retries }>` table
- [ ] On ACK arrival: remove from `pendingAcks`, mark segment delivered
- [ ] On timeout (configurable **ticks** with no ACK): retransmit; after max retries → surface error to UI
- [ ] ACK packets are visually distinct (different color, smaller) and travel back along the live reverse route — they may themselves be dropped if the network is congested

#### 5d. ICMP
- [ ] ICMP packets are a third visual class (e.g. red/orange); generated by routers, travel back toward source
- [ ] Types simulated:
  - **Destination Unreachable** — no route in routing table, or buffer overflow drop
  - **TTL Exceeded** — packet TTL hits 0 at a router (diagnosing routing loops)
- [ ] On arrival at source host: fire `onICMP(type, fromRouterId)` — can be surfaced in UI as a status indicator

#### 6. Packet Rendering
- [ ] `Canvas.tsx` draws each in-flight packet as a small circle on the edge layer; color encodes type:
  - **Data packet** — white/blue
  - **ACK** — green, smaller
  - **LSA packet** — yellow/amber
  - **ICMP** — red/orange
- [ ] `placePacket(packet)` / `removePacket(id)` added to `CanvasHandle`
- [ ] Each frame, interpolate circle position between `fromNode` and `toNode` cell centers using `progress`
  - `toNodeId` = `packet.fromNodeId === edge.from.id ? edge.to.id : edge.from.id`
- [ ] Router node visuals respond to queue depth: color/glow shifts green → yellow → red as buffer fills; brief white flash on drop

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
- **Simulation layer** (`simulation/`) — pure TypeScript, no React/PixiJS. Source of truth for network state. `Simulation` holds nodes and edges in Maps keyed by UUID, plus `adjacency` (by node UUID). Private maps: `nodesById`, `nodesByPosition`, `edgesById`, `adjacency`.
- **Rendering layer** (`canvas/`) — PixiJS draws to stage. React owns the container div; PixiJS owns the canvas inside it. Exposes an imperative `CanvasHandle` via `forwardRef`/`useImperativeHandle`. Display objects (nodes, overlays, edges, packets) are keyed by entity ID (not position) so they remain valid if nodes move.
- **UI layer** (`components/`) — MUI components overlaid on the canvas. `NodeTooltip` uses `pointerEvents: auto` and stops `pointerdown` propagation to prevent the canvas pan handler from stealing clicks.
- **Edge creation flow:** tooltip Connect button → sets `pendingSourceRef` (id + type + col/row) + highlights node → PixiJS `pointerdown` on destination → `onEdgeCreate(fromId, toId)` → App resolves nodes via `getNodeById` → `simulation.createEdge()` → `canvas.drawEdge()`.
- **Connection constraint:** at least one endpoint must be a `Router`. Canvas suppresses the preview line for invalid pairs; `Simulation.createEdge()` enforces it as a hard guard.
- **Routing:** link-state by default. `convergence()` in `LinkState.ts` floods LSAs through the router subgraph (BFS), then each router runs Dijkstra to build its `routingTable` (`destinationId → nextHopId`). The routing table covers both router and host destinations. Called via `triggerConvergence()` after every topology change.
- **Packet forwarding:** per-hop at tick time. Packets carry `currentEdge + fromNodeId + progress`. On arrival at each router, the packet enters the router's **buffer queue**; the router dequeues at its `processingRate` and looks up `routingTable` live. No path is pre-computed — topology changes mid-flight are handled correctly.
- **Packet types:** `'data' | 'ack' | 'lsa' | 'icmp'`. Each travels independently through the network. ACKs return to source via reverse routing; ICMP messages are generated by routers on drop/TTL-expiry and travel back toward the source.
- **Reliable delivery:** source hosts maintain a `pendingAcks` table keyed by sequence number. On timeout without ACK, packet is retransmitted (up to max retries). ICMP arrivals are surfaced to the UI.
- **Router congestion:** each router has a bounded FIFO queue (`bufferSize`) and a `processingRate`. When the queue is full, arriving packets are tail-dropped and an ICMP Destination Unreachable is sent back. Queue depth drives visual feedback (green → yellow → red glow; flash on drop).
- **Tick loop:** PixiJS `Ticker` drives the simulation. Each frame, `simulation.tick(deltaMS)` advances all in-flight packets (data, ACK, LSA, ICMP), processes router queues, and handles arrivals/drops/timeouts. `Canvas` syncs Graphics positions. No React state is involved in the animation loop.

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
