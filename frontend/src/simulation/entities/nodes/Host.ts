import type { Position } from '../../../types';

class Host {
  id: string;
  position: Position;

  constructor(id: string, position: Position) {
    this.id = id;
    this.position = position;
  }
}

export default Host;
