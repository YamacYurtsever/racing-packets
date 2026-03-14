import { useState, useRef } from 'react';
import type { RefObject } from 'react';
import type { Container } from 'pixi.js';
import type { NodeType } from '../types';
import type { NodeTooltipData } from '../components/NodeTooltip';

const useTooltip = (
  worldRef: RefObject<Container | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  cellSize: number,
  closeDelay: number,
) => {
  const [tooltip, setTooltip] = useState<NodeTooltipData | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOverNodeRef = useRef(false);

  const cellCenter = (n: number) => n * cellSize + cellSize / 2;

  const cancelClose = () => {
    if (!closeTimer.current) return;
    clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => {
      if (!isOverNodeRef.current) setTooltip(null);
    }, closeDelay);
  };

  const open = (type: NodeType, col: number, row: number, onConnect: () => void) => {
    cancelClose();
    const container = containerRef.current;
    const world = worldRef.current;
    if (!container || !world) return;

    const rect = container.getBoundingClientRect();
    setTooltip({
      type,
      col,
      row,
      x: rect.left + world.x + cellCenter(col),
      y: rect.top + world.y + row * cellSize,
      onConnect,
    });
  };

  return { tooltip, setTooltip, isOverNodeRef, scheduleClose, cancelClose, open };
};

export default useTooltip;
