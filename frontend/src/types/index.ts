export const ENTITY_TYPES = ['host', 'router', 'edge', 'packet'] as const
export type EntityType = (typeof ENTITY_TYPES)[number]

export interface Position {
  x: number
  y: number
}
