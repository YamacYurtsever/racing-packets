import { describe, it, expect, beforeEach } from 'vitest';
import Simulation from '../../src/simulation/Simulation';
import Host from '../../src/simulation/entities/nodes/Host';
import Router from '../../src/simulation/entities/nodes/Router';

describe('Simulation', () => {
  let sim: Simulation;

  beforeEach(() => {
    sim = new Simulation();
  });

  // ──────────────────── createNode ────────────────────

  describe('createNode', () => {
    it('creates a host at the given position', () => {
      const node = sim.createNode('host', { col: 0, row: 0 });
      expect(node).toBeInstanceOf(Host);
      expect(node?.position).toEqual({ col: 0, row: 0 });
    });

    it('creates a router at the given position', () => {
      const node = sim.createNode('router', { col: 1, row: 2 });
      expect(node).toBeInstanceOf(Router);
      expect(node?.position).toEqual({ col: 1, row: 2 });
    });

    it('assigns a unique id to each node', () => {
      const a = sim.createNode('host', { col: 0, row: 0 });
      const b = sim.createNode('host', { col: 1, row: 0 });
      expect(a?.id).not.toBe(b?.id);
    });

    it('returns null when the cell is already occupied', () => {
      sim.createNode('host', { col: 0, row: 0 });
      const second = sim.createNode('router', { col: 0, row: 0 });
      expect(second).toBeNull();
    });

    it('allows placement in adjacent cells', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 });
      const b = sim.createNode('router', { col: 1, row: 0 });
      expect(a).not.toBeNull();
      expect(b).not.toBeNull();
    });
  });

  // ──────────────────── getNodeById / getNodeByPosition ────────────────────

  describe('getNodeById', () => {
    it('returns the node by id', () => {
      const node = sim.createNode('host', { col: 0, row: 0 })!;
      expect(sim.getNodeById(node.id)).toBe(node);
    });

    it('returns null for an unknown id', () => {
      expect(sim.getNodeById('nonexistent')).toBeNull();
    });
  });

  describe('getNodeByPosition', () => {
    it('returns the node at the given position', () => {
      const node = sim.createNode('router', { col: 3, row: 4 })!;
      expect(sim.getNodeByPosition({ col: 3, row: 4 })).toBe(node);
    });

    it('returns null for an empty cell', () => {
      expect(sim.getNodeByPosition({ col: 99, row: 99 })).toBeNull();
    });
  });

  // ──────────────────── createEdge ────────────────────

  describe('createEdge', () => {
    it('creates an edge between two different nodes', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      const edge = sim.createEdge(a, b);
      expect(edge).not.toBeNull();
      expect(edge?.from).toBe(a);
      expect(edge?.to).toBe(b);
    });

    it('returns null when neither node is a router', () => {
      const a = sim.createNode('host', { col: 0, row: 0 })!;
      const b = sim.createNode('host', { col: 1, row: 0 })!;
      expect(sim.createEdge(a, b)).toBeNull();
    });

    it('allows a non-router to connect to a router', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      expect(sim.createEdge(a, b)).not.toBeNull();
    });

    it('returns null for a self-loop', () => {
      const a = sim.createNode('host', { col: 0, row: 0 })!;
      expect(sim.createEdge(a, a)).toBeNull();
    });

    it('returns null for a duplicate edge (same direction)', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      sim.createEdge(a, b);
      expect(sim.createEdge(a, b)).toBeNull();
    });

    it('returns null for a duplicate edge (reversed direction)', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      sim.createEdge(a, b);
      expect(sim.createEdge(b, a)).toBeNull();
    });

    it('computes cost as Euclidean distance (horizontal)', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 3, row: 0 })!;
      const edge = sim.createEdge(a, b)!;
      expect(edge.cost).toBe(3);
    });

    it('computes cost as Euclidean distance (vertical)', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 0, row: 4 })!;
      const edge = sim.createEdge(a, b)!;
      expect(edge.cost).toBe(4);
    });

    it('computes cost as Euclidean distance (diagonal, rounded to 1 decimal)', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 3, row: 4 })!;
      const edge = sim.createEdge(a, b)!;
      expect(edge.cost).toBe(5); // 3-4-5 triangle
    });

    it('assigns a unique id to each edge', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      const c = sim.createNode('router', { col: 2, row: 0 })!;
      const e1 = sim.createEdge(a, b)!;
      const e2 = sim.createEdge(b, c)!;
      expect(e1.id).not.toBe(e2.id);
    });
  });

  // ──────────────────── neighbors ────────────────────

  describe('neighbors', () => {
    it('returns empty array for a node with no edges', () => {
      const a = sim.createNode('host', { col: 0, row: 0 })!;
      expect(sim.neighbors(a.id)).toEqual([]);
    });

    it('returns both neighbors after connecting two edges', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      const c = sim.createNode('router', { col: 2, row: 0 })!;
      const e1 = sim.createEdge(a, b)!;
      const e2 = sim.createEdge(a, c)!;
      const neighbors = sim.neighbors(a.id);
      expect(neighbors).toHaveLength(2);
      expect(neighbors).toContainEqual({ neighbor: b, edge: e1 });
      expect(neighbors).toContainEqual({ neighbor: c, edge: e2 });
    });

    it('is bidirectional — both endpoints see each other', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      const edge = sim.createEdge(a, b)!;
      expect(sim.neighbors(a.id)).toContainEqual({ neighbor: b, edge });
      expect(sim.neighbors(b.id)).toContainEqual({ neighbor: a, edge });
    });

    it('returns [] for an unknown node id', () => {
      expect(sim.neighbors('nonexistent')).toEqual([]);
    });
  });

  // ──────────────────── getEdgeById ────────────────────

  describe('getEdgeById', () => {
    it('returns the edge by id', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      const edge = sim.createEdge(a, b)!;
      expect(sim.getEdgeById(edge.id)).toBe(edge);
    });

    it('returns null for an unknown id', () => {
      expect(sim.getEdgeById('nonexistent')).toBeNull();
    });
  });

  // ──────────────────── Query interface ────────────────────

  describe('getNodes / getHosts / getRouters / getEdges', () => {
    it('getNodes returns all nodes', () => {
      sim.createNode('host',   { col: 0, row: 0 });
      sim.createNode('router', { col: 1, row: 0 });
      expect(sim.getNodes()).toHaveLength(2);
    });

    it('getHosts returns only hosts', () => {
      sim.createNode('host',   { col: 0, row: 0 });
      sim.createNode('router', { col: 1, row: 0 });
      const hosts = sim.getHosts();
      expect(hosts).toHaveLength(1);
      expect(hosts[0]).toBeInstanceOf(Host);
    });

    it('getRouters returns only routers', () => {
      sim.createNode('host',   { col: 0, row: 0 });
      sim.createNode('router', { col: 1, row: 0 });
      const routers = sim.getRouters();
      expect(routers).toHaveLength(1);
      expect(routers[0]).toBeInstanceOf(Router);
    });

    it('getEdges returns all edges', () => {
      const a = sim.createNode('host',   { col: 0, row: 0 })!;
      const b = sim.createNode('router', { col: 1, row: 0 })!;
      const c = sim.createNode('router', { col: 2, row: 0 })!;
      sim.createEdge(a, b);
      sim.createEdge(b, c);
      expect(sim.getEdges()).toHaveLength(2);
    });
  });
});
