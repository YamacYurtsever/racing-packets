import Host from './entities/nodes/Host';
import Router from './entities/nodes/Router';
import Edge from './entities/Edge';
import Node from './entities/nodes/Node';
import type { NodeType, Position } from '../types';

class Simulation {
  hosts: Host[] = [];
  routers: Router[] = [];
  edges: Edge[] = [];

  private readonly nodeMap = new Map<string, Node>();    // "col,row" → Node (occupancy + position lookup)
  private readonly nodesById = new Map<string, Node>(); // node.id → Node (fast ID lookup)

  private cellKey({ col, row }: Position): string {
    return `${col},${row}`;
  }

  private readonly nodeFactories: Record<NodeType, (id: string, position: Position) => Node> = {
    host:   (id, pos) => { const n = new Host(id, pos);   this.hosts.push(n);   return n; },
    router: (id, pos) => { const n = new Router(id, pos); this.routers.push(n); return n; },
  };

  place(type: NodeType, position: Position): Node | null {
    const key = this.cellKey(position);
    if (this.nodeMap.has(key)) return null;
    const node = this.nodeFactories[type](crypto.randomUUID(), position);
    this.nodeMap.set(key, node);
    this.nodesById.set(node.id, node);
    return node;
  }

  nodeAt(position: Position): Node | null {
    return this.nodeMap.get(this.cellKey(position)) ?? null;
  }

  nodeById(id: string): Node | null {
    return this.nodesById.get(id) ?? null;
  }

  connect(from: Node, to: Node): Edge | null {
    if (from === to) return null;
    const isDuplicate = this.edges.find((e) => (e.from === from && e.to === to) || (e.from === to && e.to === from));
    if (isDuplicate) return null;
    const edge = new Edge(crypto.randomUUID(), from, to);
    this.edges.push(edge);
    return edge;
  }
}

export default Simulation;
