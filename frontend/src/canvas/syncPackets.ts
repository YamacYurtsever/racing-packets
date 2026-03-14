import { Graphics } from 'pixi.js';
import type { Container } from 'pixi.js';
import type Simulation from '../simulation/Simulation';
import type { PacketType } from '../types';

const syncPackets = (
  packetLayer: Container,
  packetGraphicsRef: Map<string, Graphics>,
  simulation: Simulation,
  cellCenter: (n: number) => number,
  colors: Record<PacketType, string>,
  radius: number,
): void => {
  const current = simulation.getPackets();
  const currentIds = new Set(current.map((p) => p.id));

  for (const [id, g] of packetGraphicsRef) {
    if (!currentIds.has(id)) {
      packetLayer.removeChild(g);
      g.destroy();
      packetGraphicsRef.delete(id);
    }
  }

  for (const packet of current) {
    const edge = packet.currentEdge;
    const fromPos = packet.fromNodeId === edge.from.id ? edge.from.position : edge.to.position;
    const toPos   = packet.fromNodeId === edge.from.id ? edge.to.position   : edge.from.position;
    const x = cellCenter(fromPos.col) + (cellCenter(toPos.col) - cellCenter(fromPos.col)) * packet.progress;
    const y = cellCenter(fromPos.row) + (cellCenter(toPos.row) - cellCenter(fromPos.row)) * packet.progress;

    let g = packetGraphicsRef.get(packet.id);
    if (!g) {
      g = new Graphics();
      g.circle(0, 0, radius);
      g.fill(colors[packet.type]);
      g.eventMode = 'none';
      packetLayer.addChild(g);
      packetGraphicsRef.set(packet.id, g);
    }
    g.x = x;
    g.y = y;
  }
};

export default syncPackets;
