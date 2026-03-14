import Router from '../entities/nodes/Router';
import type Node from '../entities/nodes/Node';
import type Edge from '../entities/Edge';

// ──────────────────── Types ────────────────────

export type LSA = {
  originId: string;
  routerNeighbors: { neighborId: string; cost: number }[];
  hostNeighbors:   { neighborId: string; cost: number }[];
};

type NeighborEntry = { neighbor: Node; edge: Edge };

// ──────────────────── LSA Construction ────────────────────

const buildLSA = (router: Router, neighbors: NeighborEntry[]): LSA => ({
  originId: router.id,
  routerNeighbors: neighbors
    .filter(({ neighbor }) => neighbor instanceof Router)
    .map(({ neighbor, edge }) => ({ neighborId: neighbor.id, cost: edge.cost })),
  hostNeighbors: neighbors
    .filter(({ neighbor }) => !(neighbor instanceof Router))
    .map(({ neighbor, edge }) => ({ neighborId: neighbor.id, cost: edge.cost })),
});

// ──────────────────── LSA Flooding ────────────────────

// BFS through the router subgraph — collects all LSAs reachable from startId.
const floodLSAs = (startId: string, allLSAs: Map<string, LSA>): Map<string, LSA> => {
  const lsdb = new Map<string, LSA>();
  const queue = [startId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);

    const lsa = allLSAs.get(id);
    if (!lsa) continue;
    lsdb.set(id, lsa);

    for (const { neighborId } of lsa.routerNeighbors) {
      if (!visited.has(neighborId)) queue.push(neighborId);
    }
  }

  return lsdb;
};

// ──────────────────── Dijkstra ────────────────────

// Runs over the router-only subgraph described by the LSDB.
// Returns: destinationRouterId → nextHopRouterId (from sourceId's perspective).
export const dijkstra = (sourceId: string, lsdb: Map<string, LSA>): Map<string, string> => {
  const dist    = new Map<string, number>();
  const nextHop = new Map<string, string>();
  const unvisited = new Set<string>(lsdb.keys());

  for (const id of lsdb.keys()) {
    dist.set(id, id === sourceId ? 0 : Infinity);
  }

  while (unvisited.size > 0) {
    let u = '';
    let minDist = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < minDist) { minDist = d; u = id; }
    }
    if (!u || minDist === Infinity) break;
    unvisited.delete(u);

    const lsa = lsdb.get(u);
    if (!lsa) continue;

    for (const { neighborId, cost } of lsa.routerNeighbors) {
      if (!unvisited.has(neighborId)) continue;
      const alt = minDist + cost;
      if (alt < (dist.get(neighborId) ?? Infinity)) {
        dist.set(neighborId, alt);
        // Preserve the first-hop from sourceId all the way down the path.
        nextHop.set(neighborId, u === sourceId ? neighborId : (nextHop.get(u) ?? u));
      }
    }
  }

  return nextHop;
};

// ──────────────────── Convergence ────────────────────

// Simulates full OSPF-like convergence:
//   1. Each router generates its own LSA.
//   2. LSAs are flooded through the router subgraph (BFS).
//   3. Each router runs Dijkstra on its LSDB to build router-to-router routing table.
//   4. Host reachability is appended: direct hosts via self, remote hosts via next hop to their router.
export const convergence = (
  routers: Router[],
  getNeighbors: (nodeId: string) => NeighborEntry[],
): void => {
  // Step 1 — build every router's LSA.
  const allLSAs = new Map<string, LSA>();
  for (const router of routers) {
    allLSAs.set(router.id, buildLSA(router, getNeighbors(router.id)));
  }

  // Steps 2–4 — per router.
  for (const router of routers) {
    // Flood: collect all LSAs reachable through the router subgraph.
    router.lsdb = floodLSAs(router.id, allLSAs);

    // Dijkstra: build router → nextHopRouter entries.
    router.routingTable = dijkstra(router.id, router.lsdb);

    // Direct hosts: this router is adjacent, deliver directly.
    const ownLSA = router.lsdb.get(router.id);
    if (ownLSA) {
      for (const { neighborId } of ownLSA.hostNeighbors) {
        router.routingTable.set(neighborId, neighborId);
      }
    }

    // Remote hosts: reachable via another router — inherit that router's next hop.
    for (const [otherRouterId, lsa] of router.lsdb) {
      if (otherRouterId === router.id) continue;
      const nextHopToOther = router.routingTable.get(otherRouterId);
      if (!nextHopToOther) continue;
      for (const { neighborId: hostId } of lsa.hostNeighbors) {
        router.routingTable.set(hostId, nextHopToOther);
      }
    }
  }
};
