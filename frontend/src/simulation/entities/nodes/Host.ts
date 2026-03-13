import type { Position } from '../../../types';
import Node from '../Node';

class Host extends Node {
  constructor(id: string, position: Position) {
    super(id, position);
  }
}

export default Host;
