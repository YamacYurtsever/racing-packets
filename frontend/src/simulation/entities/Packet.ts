import type { Edge } from './Edge'

export class Packet {
  id: string
  edge: Edge
  progress: number // 0..1 along the edge

  constructor(id: string, edge: Edge) {
    this.id = id
    this.edge = edge
    this.progress = 0
  }
}
