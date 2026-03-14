import { useRef } from 'react';
import type { RefObject } from 'react';
import type { Container } from 'pixi.js';

const usePanning = (
  containerRef: RefObject<HTMLDivElement | null>,
  worldRef: RefObject<Container | null>,
  gridCols: number,
  gridRows: number,
  cellSize: number,
  isPointerDownOnNodeRef: RefObject<boolean>,
  onCancelPending: () => boolean,
) => {
  const isPanning = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isPointerDownOnNodeRef.current) { isPointerDownOnNodeRef.current = false; return; }
    if (onCancelPending()) return;

    isPanning.current = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    containerRef.current!.setPointerCapture(e.pointerId);
    containerRef.current!.style.cursor = 'grabbing';
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isPanning.current) return;
    const world = worldRef.current;
    const container = containerRef.current;
    if (!world || !container) return;

    const dx = e.clientX - lastPointer.current.x;
    const dy = e.clientY - lastPointer.current.y;

    const minX = container.offsetWidth - gridCols * cellSize;
    const minY = container.offsetHeight - gridRows * cellSize;
    world.x = Math.min(0, Math.max(minX, world.x + dx));
    world.y = Math.min(0, Math.max(minY, world.y + dy));
    lastPointer.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = () => {
    isPanning.current = false;
    containerRef.current!.style.cursor = 'grab';
  };

  return { handlePointerDown, handlePointerMove, handlePointerUp };
};

export default usePanning;
