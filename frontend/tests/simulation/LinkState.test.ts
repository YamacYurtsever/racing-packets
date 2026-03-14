import { describe, it, expect } from 'vitest';
import { dijkstra } from '../../src/simulation/routing/LinkState';
import type { LSA } from '../../src/simulation/routing/LinkState';
import Simulation from '../../src/simulation/Simulation';
import Router from '../../src/simulation/entities/nodes/Router';

// ──────────────────── dijkstra (unit) ────────────────────

describe('dijkstra', () => {
  it('returns empty table for a single-node LSDB', () => {
    const lsdb: Map<string, LSA> = new Map([
      ['R1', { originId: 'R1', routerNeighbors: [], hostNeighbors: [] }],
    ]);
    expect(dijkstra('R1', lsdb).size).toBe(0);
  });

  it('finds direct neighbor', () => {
    const lsdb: Map<string, LSA> = new Map([
      ['R1', { originId: 'R1', routerNeighbors: [{ neighborId: 'R2', cost: 1 }], hostNeighbors: [] }],
      ['R2', { originId: 'R2', routerNeighbors: [{ neighborId: 'R1', cost: 1 }], hostNeighbors: [] }],
    ]);
    const table = dijkstra('R1', lsdb);
    expect(table.get('R2')).toBe('R2');
  });

  it('routes through an intermediate router', () => {
    // R1 — R2 — R3
    const lsdb: Map<string, LSA> = new Map([
      ['R1', { originId: 'R1', routerNeighbors: [{ neighborId: 'R2', cost: 1 }], hostNeighbors: [] }],
      ['R2', { originId: 'R2', routerNeighbors: [{ neighborId: 'R1', cost: 1 }, { neighborId: 'R3', cost: 1 }], hostNeighbors: [] }],
      ['R3', { originId: 'R3', routerNeighbors: [{ neighborId: 'R2', cost: 1 }], hostNeighbors: [] }],
    ]);
    const table = dijkstra('R1', lsdb);
    expect(table.get('R2')).toBe('R2');
    expect(table.get('R3')).toBe('R2'); // next hop to R3 is R2
  });

  it('picks the lower-cost path when two routes exist', () => {
    // R1 — R2 (cost 1) — R3
    // R1 — R4 (cost 10) — R3
    const lsdb: Map<string, LSA> = new Map([
      ['R1', { originId: 'R1', routerNeighbors: [{ neighborId: 'R2', cost: 1 }, { neighborId: 'R4', cost: 10 }], hostNeighbors: [] }],
      ['R2', { originId: 'R2', routerNeighbors: [{ neighborId: 'R1', cost: 1 }, { neighborId: 'R3', cost: 1 }], hostNeighbors: [] }],
      ['R3', { originId: 'R3', routerNeighbors: [{ neighborId: 'R2', cost: 1 }, { neighborId: 'R4', cost: 1 }], hostNeighbors: [] }],
      ['R4', { originId: 'R4', routerNeighbors: [{ neighborId: 'R1', cost: 10 }, { neighborId: 'R3', cost: 1 }], hostNeighbors: [] }],
    ]);
    const table = dijkstra('R1', lsdb);
    expect(table.get('R3')).toBe('R2'); // via R2, not R4
  });
});

// ──────────────────── convergence (integration via Simulation) ────────────────────

describe('convergence', () => {
  it('isolated router has empty routing table', () => {
    const sim = new Simulation();
    const r = sim.createNode('router', { col: 0, row: 0 })! as Router;
    expect(r.routingTable.size).toBe(0);
  });

  it('two connected routers know each other', () => {
    const sim = new Simulation();
    const r1 = sim.createNode('router', { col: 0, row: 0 })! as Router;
    const r2 = sim.createNode('router', { col: 1, row: 0 })! as Router;
    sim.createEdge(r1, r2);
    expect(r1.routingTable.get(r2.id)).toBe(r2.id);
    expect(r2.routingTable.get(r1.id)).toBe(r1.id);
  });

  it('R1–R2–R3 chain: R1 routes to R3 via R2', () => {
    const sim = new Simulation();
    const r1 = sim.createNode('router', { col: 0, row: 0 })! as Router;
    const r2 = sim.createNode('router', { col: 1, row: 0 })! as Router;
    const r3 = sim.createNode('router', { col: 2, row: 0 })! as Router;
    sim.createEdge(r1, r2);
    sim.createEdge(r2, r3);
    expect(r1.routingTable.get(r3.id)).toBe(r2.id);
    expect(r3.routingTable.get(r1.id)).toBe(r2.id);
  });

  it('disconnected router islands cannot reach each other', () => {
    const sim = new Simulation();
    const r1 = sim.createNode('router', { col: 0, row: 0 })! as Router;
    const r2 = sim.createNode('router', { col: 1, row: 0 })! as Router;
    const r3 = sim.createNode('router', { col: 5, row: 0 })! as Router;
    sim.createEdge(r1, r2);
    // r3 is isolated
    expect(r1.routingTable.has(r3.id)).toBe(false);
    expect(r3.routingTable.has(r1.id)).toBe(false);
  });

  it('directly connected host appears in router routing table', () => {
    const sim = new Simulation();
    const h  = sim.createNode('host',   { col: 0, row: 0 })!;
    const r  = sim.createNode('router', { col: 1, row: 0 })! as Router;
    sim.createEdge(h, r);
    expect(r.routingTable.get(h.id)).toBe(h.id);
  });

  it('remote host is reachable via the router that owns it', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })! as Router;
    const r2 = sim.createNode('router', { col: 2, row: 0 })! as Router;
    const h2 = sim.createNode('host',   { col: 3, row: 0 })!;
    sim.createEdge(h1, r1);
    sim.createEdge(r1, r2);
    sim.createEdge(h2, r2);
    // r1 should reach h2 via r2
    expect(r1.routingTable.get(h2.id)).toBe(r2.id);
    // r2 should reach h1 via r1
    expect(r2.routingTable.get(h1.id)).toBe(r1.id);
  });

  it('routing table updates when a new edge is added', () => {
    const sim = new Simulation();
    const r1 = sim.createNode('router', { col: 0, row: 0 })! as Router;
    const r2 = sim.createNode('router', { col: 1, row: 0 })! as Router;
    expect(r1.routingTable.has(r2.id)).toBe(false);
    sim.createEdge(r1, r2);
    expect(r1.routingTable.get(r2.id)).toBe(r2.id);
  });
});
