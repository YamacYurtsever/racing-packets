import Entity from './Entity';
import Node from './nodes/Node';

const euclidean = (a: Node, b: Node): number => {
  const dx = b.position.col - a.position.col;
  const dy = b.position.row - a.position.row;
  return Math.round(Math.sqrt(dx * dx + dy * dy) * 10) / 10;
};

class Edge extends Entity {
  from: Node;
  to: Node;
  cost: number;

  constructor(id: string, from: Node, to: Node) {
    super(id);
    this.from = from;
    this.to = to;
    this.cost = euclidean(from, to);
  }
}

export default Edge;
