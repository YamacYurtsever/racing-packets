import { Host } from './entities/Host'
import { Router } from './entities/Router'
import { Edge } from './entities/Edge'
import { Packet } from './entities/Packet'
import type { Position } from '../types'

export class Simulation {
  hosts: Host[] = []
  routers: Router[] = []
  edges: Edge[] = []
  packets: Packet[] = []

  addHost(position: Position): Host {
    const host = new Host(crypto.randomUUID(), position)
    this.hosts.push(host)
    return host
  }

  addRouter(position: Position): Router {
    const router = new Router(crypto.randomUUID(), position)
    this.routers.push(router)
    return router
  }

  addEdge(source: Host | Router, target: Host | Router): Edge {
    const edge = new Edge(crypto.randomUUID(), source, target)
    this.edges.push(edge)
    return edge
  }

  addPacket(edge: Edge): Packet {
    const packet = new Packet(crypto.randomUUID(), edge)
    this.packets.push(packet)
    return packet
  }
}
