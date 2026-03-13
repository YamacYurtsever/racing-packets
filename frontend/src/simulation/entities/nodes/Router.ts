import type { Position } from '../../../types';

class Router {
  id: string;
  position: Position;

  constructor(id: string, position: Position) {
    this.id = id;
    this.position = position;
  }
}

export default Router;
