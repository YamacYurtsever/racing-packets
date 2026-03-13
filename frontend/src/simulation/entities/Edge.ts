import type { Host } from './Host'
import type { Router } from './Router'

export class Edge {
  id: string
  source: Host | Router
  target: Host | Router

  constructor(id: string, source: Host | Router, target: Host | Router) {
    this.id = id
    this.source = source
    this.target = target
  }
}
