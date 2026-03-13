import Entity from './Entity';
import Node from './Node';

class Edge extends Entity {
  from: Node;
  to: Node;

  constructor(id: string, from: Node, to: Node) {
    super(id);
    this.from = from;
    this.to = to;
  }
}

export default Edge;
