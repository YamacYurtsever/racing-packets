import { describe, it, expect } from 'vitest';
import Simulation from '../../src/simulation/Simulation';
import Router from '../../src/simulation/entities/nodes/Router';

// ──────────────────── sendPacket ────────────────────

describe('sendPacket', () => {
  it('returns null when source has no adjacent router', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host', { col: 0, row: 0 })!;
    const h2 = sim.createNode('host', { col: 5, row: 0 })!;
    const r  = sim.createNode('router', { col: 3, row: 0 })!;
    sim.createEdge(h2, r);
    // h1 is isolated — no adjacent router
    expect(sim.sendPacket(h1.id, h2.id)).toBeNull();
  });

  it('returns null when destination is unreachable', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })!;
    const h2 = sim.createNode('host',   { col: 5, row: 0 })!;
    sim.createEdge(h1, r1);
    // h2 is unreachable from r1
    expect(sim.sendPacket(h1.id, h2.id)).toBeNull();
  });

  it('creates a packet on a reachable route', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })!;
    const h2 = sim.createNode('host',   { col: 2, row: 0 })!;
    sim.createEdge(h1, r1);
    sim.createEdge(h2, r1);
    const p = sim.sendPacket(h1.id, h2.id);
    expect(p).not.toBeNull();
    expect(p!.srcId).toBe(h1.id);
    expect(p!.dstId).toBe(h2.id);
    expect(p!.type).toBe('data');
    expect(p!.progress).toBe(0);
    expect(sim.getPackets()).toHaveLength(1);
  });
});

// ──────────────────── tick ────────────────────

describe('tick', () => {
  it('advances packet progress each tick', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })!;
    const h2 = sim.createNode('host',   { col: 2, row: 0 })!;
    sim.createEdge(h1, r1);
    sim.createEdge(h2, r1);
    const p = sim.sendPacket(h1.id, h2.id)!;
    const before = p.progress;
    sim.tick();
    expect(p.progress).toBeGreaterThan(before);
  });

  it('fires onPacketArrived and removes packet when it reaches destination', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })! as Router;
    const h2 = sim.createNode('host',   { col: 2, row: 0 })!;
    sim.createEdge(h1, r1);
    sim.createEdge(h2, r1);

    // Manually inject a packet that is 1 tick away from the router.
    // Speed=1, cost=1 edge → progress goes 0→1 in a single tick.
    const p = sim.sendPacket(h1.id, h2.id)!;
    p.speed = 1; // cost=1, so progress += 1/1 = 1 in one tick

    let arrived = false;
    sim.onPacketArrived = () => { arrived = true; };

    // First tick: h1 → r1 (enqueued into router)
    sim.tick();
    expect(r1.queue.length).toBe(0); // processed immediately (processingRate ≥ 1)
    expect(arrived).toBe(false);

    // Second tick: r1 → h2 (arrive at destination)
    sim.tick();
    expect(arrived).toBe(true);
  });

  it('drops packet and fires onPacketDropped when TTL reaches 0', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })!;
    const h2 = sim.createNode('host',   { col: 2, row: 0 })!;
    sim.createEdge(h1, r1);
    sim.createEdge(h2, r1);

    const p = sim.sendPacket(h1.id, h2.id)!;
    p.speed = 1;
    p.ttl = 1; // will hit 0 at first router

    let dropped = false;
    sim.onPacketDropped = (_pkt, reason) => { if (reason === 'ttl') dropped = true; };

    sim.tick(); // arrives at r1; TTL decremented to 0 → drop
    expect(dropped).toBe(true);
    expect(sim.getPackets().some((pk) => pk.id === p.id)).toBe(false);
  });

  it('drops packet and fires onPacketDropped when router buffer is full', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })! as Router;
    const h2 = sim.createNode('host',   { col: 2, row: 0 })!;
    sim.createEdge(h1, r1);
    sim.createEdge(h2, r1);

    r1.bufferSize = 0;     // no buffer capacity
    r1.processingRate = 0; // packets can't leave either (so they'd queue if any room)

    const p = sim.sendPacket(h1.id, h2.id)!;
    p.speed = 1;

    let dropped = false;
    sim.onPacketDropped = (_pkt, reason) => { if (reason === 'buffer-full') dropped = true; };

    sim.tick(); // arrives at r1; buffer full → drop
    expect(dropped).toBe(true);
  });

  it('spawns an ACK packet when a data packet is delivered', () => {
    const sim = new Simulation();
    const h1 = sim.createNode('host',   { col: 0, row: 0 })!;
    const r1 = sim.createNode('router', { col: 1, row: 0 })!;
    const h2 = sim.createNode('host',   { col: 2, row: 0 })!;
    sim.createEdge(h1, r1);
    sim.createEdge(h2, r1);

    const p = sim.sendPacket(h1.id, h2.id)!;
    p.speed = 1;

    sim.tick(); // h1 → r1
    sim.tick(); // r1 → h2 (arrival + ACK spawned)

    const packets = sim.getPackets();
    const ack = packets.find((pk) => pk.type === 'ack');
    expect(ack).toBeDefined();
    expect(ack!.srcId).toBe(h2.id);
    expect(ack!.dstId).toBe(h1.id);
  });
});
