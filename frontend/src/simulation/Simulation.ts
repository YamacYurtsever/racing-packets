import Host from './Nodes/Host';
import Router from './Nodes/Router';
import type { NodeType, Position } from '../types';

export type Node = Host | Router

class Simulation {
  hosts: Host[] = [];
  routers: Router[] = [];

  private readonly occupied = new Set<string>();

  private cellKey({ col, row }: Position): string {
    return `${col},${row}`;
  }

  private readonly nodeFactories: Record<NodeType, (id: string, position: Position) => Node> = {
    host:   (id, pos) => { const n = new Host(id, pos);   this.hosts.push(n);   return n; },
    router: (id, pos) => { const n = new Router(id, pos); this.routers.push(n); return n; },
  };

  place(type: NodeType, position: Position): Node | null {
    const key = this.cellKey(position);
    if (this.occupied.has(key)) return null;
    this.occupied.add(key);
    return this.nodeFactories[type](crypto.randomUUID(), position);
  }
}

export default Simulation;
