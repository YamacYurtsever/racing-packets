export const NODE_TYPES = ['host', 'router'] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export interface Position {
  col: number;
  row: number;
}

export const PACKET_TYPES = ['data', 'ack', 'lsa', 'icmp'] as const;
export type PacketType = (typeof PACKET_TYPES)[number];

export const DROP_REASONS = ['no-route', 'ttl', 'buffer-full'] as const;
export type DropReason = (typeof DROP_REASONS)[number];
