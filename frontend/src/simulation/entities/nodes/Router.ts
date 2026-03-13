import type { Position } from '../../../types';
import Node from '../Node';

class Router extends Node {
  constructor(id: string, position: Position) {
    super(id, position);
  }
}

export default Router;
