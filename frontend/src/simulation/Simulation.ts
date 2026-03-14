import Host from './entities/nodes/Host';
import Router from './entities/nodes/Router';
import Edge from './entities/Edge';
import Packet from './entities/Packet';
import Node from './entities/nodes/Node';
import type { NodeType, PacketType, Position } from '../types';
import debug from '../debug';
import { convergence } from './routing/LinkState';

type CellKey = string;

const DEFAULT_PACKET_SPEED = 0.05; // progress per tick per unit edge cost
const DEFAULT_PACKET_TTL   = 64;

class Simulation {

  // ──────────────────── Storage ────────────────────

  private readonly nodesById = new Map<string, Node>();
  private readonly nodesByPosition = new Map<CellKey, Node>();
  private readonly edgesById = new Map<string, Edge>();
  private readonly adjacency = new Map<string, { neighbor: Node; edge: Edge }[]>();
  private readonly packets = new Map<string, Packet>();

  // ──────────────────── Callbacks ────────────────────

  onPacketMoved: ((packet: Packet) => void) | null = null;
  onPacketArrived: ((packet: Packet) => void) | null = null;
  onPacketDropped: ((packet: Packet, reason: 'no-route' | 'ttl' | 'buffer-full') => void) | null = null;
  onICMP: ((icmp: Packet) => void) | null = null;

  private nextSeq = 0;

  // ──────────────────── Helpers ────────────────────

  private cellKey({ col, row }: Position): CellKey {
    return `${col},${row}`;
  }

  private triggerConvergence(): void {
    convergence(this.getRouters(), (id) => this.neighbors(id));
  }

  // ──────────────────── Node API ────────────────────

  private readonly nodeFactories: Record<NodeType, (id: string, position: Position) => Node> = {
    host:   (id, pos) => new Host(id, pos),
    router: (id, pos) => new Router(id, pos),
  };

  createNode(type: NodeType, position: Position): Node | null {
    const key = this.cellKey(position);

    if (this.nodesByPosition.has(key)) {
      debug.log('createNode', 'blocked — cell occupied', { type, position });
      return null;
    }

    const id = crypto.randomUUID();
    const node = this.nodeFactories[type](id, position);

    this.nodesById.set(id, node);
    this.nodesByPosition.set(key, node);
    this.adjacency.set(id, []);

    this.triggerConvergence();
    debug.log('createNode', { type, id, position });
    return node;
  }

  getNodeById(id: string): Node | null {
    return this.nodesById.get(id) ?? null;
  }

  getNodeByPosition(position: Position): Node | null {
    return this.nodesByPosition.get(this.cellKey(position)) ?? null;
  }

  // ──────────────────── Edge API ────────────────────

  createEdge(from: Node, to: Node): Edge | null {
    if (from === to) {
      debug.log('createEdge', 'blocked — self-loop', { nodeId: from.id });
      return null;
    }

    if (!(from instanceof Router) && !(to instanceof Router)) {
      debug.log('createEdge', 'blocked — neither node is a router', { fromId: from.id, toId: to.id });
      return null;
    }

    const duplicate = [...this.edgesById.values()].find(
      (e) =>
        (e.from === from && e.to === to) ||
        (e.from === to && e.to === from)
    );

    if (duplicate) {
      debug.log('createEdge', 'blocked — duplicate', { fromId: from.id, toId: to.id });
      return null;
    }

    const edge = new Edge(crypto.randomUUID(), from, to);
    this.edgesById.set(edge.id, edge);
    this.adjacency.get(from.id)!.push({ neighbor: to,   edge });
    this.adjacency.get(to.id)!.push(  { neighbor: from, edge });

    this.triggerConvergence();
    debug.log('createEdge', { id: edge.id, fromId: from.id, toId: to.id, cost: edge.cost });
    return edge;
  }

  getEdgeById(id: string): Edge | null {
    return this.edgesById.get(id) ?? null;
  }

  neighbors(nodeId: string): { neighbor: Node; edge: Edge }[] {
    return this.adjacency.get(nodeId) ?? [];
  }

  // ──────────────────── Packet API ────────────────────

  private makePacket(
    srcId: string,
    dstId: string,
    edge: Edge,
    fromNodeId: string,
    type: PacketType,
  ): Packet {
    const p = new Packet(
      crypto.randomUUID(),
      srcId,
      dstId,
      edge,
      fromNodeId,
      DEFAULT_PACKET_SPEED,
      DEFAULT_PACKET_TTL,
      this.nextSeq++,
      type,
    );
    this.packets.set(p.id, p);
    return p;
  }

  // Find the edge connecting nodeA → nodeB (undirected).
  private edgeBetween(aId: string, bId: string): Edge | null {
    return this.adjacency.get(aId)?.find(({ neighbor }) => neighbor.id === bId)?.edge ?? null;
  }

  sendPacket(srcId: string, dstId: string): Packet | null {
    const src = this.nodesById.get(srcId);
    if (!src || !(src instanceof Host)) return null;

    // Find which router is adjacent to the source host.
    const srcNeighbors = this.neighbors(srcId);
    const firstHopEntry = srcNeighbors.find(({ neighbor }) => neighbor instanceof Router);
    if (!firstHopEntry) {
      debug.log('sendPacket', 'no adjacent router for source', { srcId });
      return null;
    }

    const firstRouter = firstHopEntry.neighbor as Router;

    // Verify the destination is reachable from the first-hop router.
    if (!firstRouter.routingTable.has(dstId)) {
      debug.log('sendPacket', 'no route to destination', { srcId, dstId });
      return null;
    }

    const packet = this.makePacket(srcId, dstId, firstHopEntry.edge, srcId, 'data');
    debug.log('sendPacket', { id: packet.id, srcId, dstId, firstHop: firstRouter.id });
    return packet;
  }

  getPackets(): Packet[] {
    return [...this.packets.values()];
  }

  // ──────────────────── Tick ────────────────────

  tick(): void {
    for (const packet of [...this.packets.values()]) {
      this.advancePacket(packet);
    }
  }

  private advancePacket(packet: Packet): void {
    packet.progress += packet.speed / packet.currentEdge.cost;

    if (packet.progress < 1) {
      this.onPacketMoved?.(packet);
      return;
    }

    // Packet reached the far end of the edge.
    packet.progress = 1;
    const edge = packet.currentEdge;
    const arrivedAt = edge.from.id === packet.fromNodeId ? edge.to : edge.from;

    if (arrivedAt.id === packet.dstId) {
      // Destination reached.
      this.packets.delete(packet.id);
      this.onPacketArrived?.(packet);

      // Send ACK back to source.
      const ackEdge = this.edgeBetween(arrivedAt.id, packet.srcId);
      if (ackEdge) {
        const ack = this.makePacket(packet.dstId, packet.srcId, ackEdge, arrivedAt.id, 'ack');
        debug.log('tick', 'ACK spawned', { ackId: ack.id });
      } else {
        // Multi-hop return — find first-hop back toward source.
        const dstNode = arrivedAt;
        if (dstNode instanceof Host) {
          const srcNeighbors = this.neighbors(dstNode.id);
          const returnRouterEntry = srcNeighbors.find(({ neighbor }) => neighbor instanceof Router);
          if (returnRouterEntry) {
            this.makePacket(packet.dstId, packet.srcId, returnRouterEntry.edge, dstNode.id, 'ack');
          }
        }
      }
      return;
    }

    if (arrivedAt instanceof Router) {
      this.arriveAtRouter(packet, arrivedAt);
      return;
    }

    // Arrived at a non-destination host (shouldn't normally happen).
    this.dropPacket(packet, 'no-route', arrivedAt.id);
  }

  private arriveAtRouter(packet: Packet, router: Router): void {
    // Decrement TTL.
    packet.ttl -= 1;
    if (packet.ttl <= 0) {
      this.dropPacket(packet, 'ttl', router.id);
      this.emitICMP(packet, router.id, 'ttl');
      return;
    }

    // Enqueue into router buffer.
    if (router.queue.length >= router.bufferSize) {
      this.dropPacket(packet, 'buffer-full', router.id);
      this.emitICMP(packet, router.id, 'buffer-full');
      return;
    }

    this.packets.delete(packet.id); // remove from in-flight; router owns it now
    router.queue.push(packet);
    this.processRouterQueue(router);
  }

  private processRouterQueue(router: Router): void {
    const toForward = router.queue.splice(0, router.processingRate);
    for (const packet of toForward) {
      const nextHopId = router.routingTable.get(packet.dstId);
      if (!nextHopId) {
        this.onPacketDropped?.(packet, 'no-route');
        this.emitICMP(packet, router.id, 'no-route');
        debug.log('tick', 'dropped — no route', { packetId: packet.id, routerId: router.id });
        continue;
      }

      const nextEdge = this.edgeBetween(router.id, nextHopId);
      if (!nextEdge) {
        this.onPacketDropped?.(packet, 'no-route');
        debug.log('tick', 'dropped — edge missing', { packetId: packet.id, nextHopId });
        continue;
      }

      packet.currentEdge = nextEdge;
      packet.fromNodeId = router.id;
      packet.progress = 0;
      this.packets.set(packet.id, packet);
    }
  }

  private dropPacket(packet: Packet, reason: 'no-route' | 'ttl' | 'buffer-full', _atNodeId: string): void {
    this.packets.delete(packet.id);
    this.onPacketDropped?.(packet, reason);
    debug.log('tick', 'packet dropped', { packetId: packet.id, reason });
  }

  private emitICMP(original: Packet, fromRouterId: string, reason: 'no-route' | 'ttl' | 'buffer-full'): void {
    const fromRouter = this.nodesById.get(fromRouterId) as Router;
    const nextHopToSrc = fromRouter.routingTable.get(original.srcId);
    if (!nextHopToSrc) return; // can't route ICMP back either

    const icmpEdge = this.edgeBetween(fromRouterId, nextHopToSrc);
    if (!icmpEdge) return;

    const icmp = this.makePacket(fromRouterId, original.srcId, icmpEdge, fromRouterId, 'icmp');
    debug.log('tick', 'ICMP emitted', { icmpId: icmp.id, reason, fromRouterId });
    this.onICMP?.(icmp);
  }

  // ──────────────────── Query Interface ────────────────────

  getNodes(): Node[] {
    return [...this.nodesById.values()];
  }

  getEdges(): Edge[] {
    return [...this.edgesById.values()];
  }

  getHosts(): Host[] {
    return this.getNodes().filter((n): n is Host => n instanceof Host);
  }

  getRouters(): Router[] {
    return this.getNodes().filter((n): n is Router => n instanceof Router);
  }
}

export default Simulation;
