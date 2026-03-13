import type { Node } from '../Simulation';

class Edge {
  id: string;
  from: Node;
  to: Node;

  constructor(id: string, from: Node, to: Node) {
    this.id = id;
    this.from = from;
    this.to = to;
  }
}

export default Edge;
