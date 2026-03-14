import Host from './entities/nodes/Host';
import Router from './entities/nodes/Router';
import Edge from './entities/Edge';
import Node from './entities/nodes/Node';
import type { NodeType, Position } from '../types';
import debug from '../debug';

type CellKey = string;

class Simulation {

  // ──────────────────── Storage ────────────────────

  private readonly nodesById = new Map<string, Node>();
  private readonly nodesByPosition = new Map<CellKey, Node>();
  private readonly edgesById = new Map<string, Edge>();

  // ──────────────────── Helpers ────────────────────

  private cellKey({ col, row }: Position): CellKey {
    return `${col},${row}`;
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

    debug.log('createEdge', { id: edge.id, fromId: from.id, toId: to.id, cost: edge.cost });
    return edge;
  }

  getEdgeById(id: string): Edge | null {
    return this.edgesById.get(id) ?? null;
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
