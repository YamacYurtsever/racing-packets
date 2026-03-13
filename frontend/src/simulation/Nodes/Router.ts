import type { Position } from '../../types'

export class Router {
  id: string
  position: Position

  constructor(id: string, position: Position) {
    this.id = id
    this.position = position
  }
}
