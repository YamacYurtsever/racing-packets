import Entity from './Entity';
import type Edge from './Edge';
import type { PacketType } from '../../types';

class Packet extends Entity {
  srcId: string;
  dstId: string;
  currentEdge: Edge;
  fromNodeId: string;   // the node this packet last left (determines direction on edge)
  progress: number;     // 0–1 along currentEdge
  speed: number;        // progress per tick per unit edge cost
  ttl: number;          // hops remaining; decremented on each router arrival
  seqNum: number;
  type: PacketType;

  constructor(
    id: string,
    srcId: string,
    dstId: string,
    currentEdge: Edge,
    fromNodeId: string,
    speed: number,
    ttl: number,
    seqNum: number,
    type: PacketType,
  ) {
    super(id);
    this.srcId = srcId;
    this.dstId = dstId;
    this.currentEdge = currentEdge;
    this.fromNodeId = fromNodeId;
    this.progress = 0;
    this.speed = speed;
    this.ttl = ttl;
    this.seqNum = seqNum;
    this.type = type;
  }
}

export default Packet;
