export const NODE_TYPES = ['host', 'router'] as const;
export type NodeType = (typeof NODE_TYPES)[number]

export interface Position {
  col: number
  row: number
}
