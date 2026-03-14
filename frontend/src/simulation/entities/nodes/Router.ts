import type { Position } from '../../../types';
import Node from './Node';
import type { LSA } from '../../routing/LinkState';
import type Packet from '../Packet';

const DEFAULT_BUFFER_SIZE = 20;
const DEFAULT_PROCESSING_RATE = 3; // packets dequeued per tick

class Router extends Node {
  lsdb: Map<string, LSA> = new Map();
  routingTable: Map<string, string> = new Map();
  queue: Packet[] = [];
  bufferSize: number;
  processingRate: number;

  constructor(id: string, position: Position) {
    super(id, position);
    this.bufferSize = DEFAULT_BUFFER_SIZE;
    this.processingRate = DEFAULT_PROCESSING_RATE;
  }
}

export default Router;
