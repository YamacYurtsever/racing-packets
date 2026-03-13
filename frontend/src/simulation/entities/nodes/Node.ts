import type { Position } from '../../../types';
import Entity from './../Entity';

abstract class Node extends Entity {
  position: Position;

  constructor(id: string, position: Position) {
    super(id);
    this.position = position;
  }
}

export default Node;
