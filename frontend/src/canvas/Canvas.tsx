import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useTheme } from '@mui/material';
import { Application, Container, Graphics } from 'pixi.js';
import type { NodeType, Position } from '../types';

export interface CanvasHandle {
  place(type: NodeType, position: Position): void
}

interface CanvasProps {
  onNodeDrop: (type: NodeType, position: Position) => void
}

const Canvas = forwardRef<CanvasHandle, CanvasProps>(({ onNodeDrop }, ref) => {
  const theme = useTheme();
  const { cellSize, gridCols, gridRows, gridColor, background } = theme.canvas;

  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<Container | null>(null);
  const isPanning = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  // -------------------- Imperative API for Parent --------------------
  const placeNode = (type: NodeType, { col, row }: Position) => {
    const world = worldRef.current;
    if (!world) return;
    const g = new Graphics();
    g.rect(0, 0, cellSize, cellSize);
    g.fill(theme.nodes[type].color);
    g.x = col * cellSize;
    g.y = row * cellSize;
    world.addChild(g);
  };

  useImperativeHandle(ref, () => ({ place: placeNode }));

  // -------------------- Initialize Pixi Application --------------------
  const initPixi = () => {
    const container = containerRef.current;
    if (!container) return;

    const app = new Application();
    let ready = false;
    let shouldDestroy = false;

    const centerWorld = (world: Container) => {
      const totalWidth = gridCols * cellSize;
      const totalHeight = gridRows * cellSize;
      const minX = container.offsetWidth - totalWidth;
      const minY = container.offsetHeight - totalHeight;
      world.x = Math.min(0, Math.max(minX, container.offsetWidth / 2 - totalWidth / 2));
      world.y = Math.min(0, Math.max(minY, container.offsetHeight / 2 - totalHeight / 2));
    };

    const drawGrid = (world: Container) => {
      const grid = new Graphics();
      for (let col = 0; col <= gridCols; col++) {
        grid.moveTo(col * cellSize, 0);
        grid.lineTo(col * cellSize, gridRows * cellSize);
      }
      for (let row = 0; row <= gridRows; row++) {
        grid.moveTo(0, row * cellSize);
        grid.lineTo(gridCols * cellSize, row * cellSize);
      }
      grid.stroke({ color: gridColor, width: 1 });
      world.addChild(grid);
    };

    app
      .init({ width: container.offsetWidth, height: container.offsetHeight, background, antialias: true })
      .then(() => {
        if (shouldDestroy) {
          app.destroy(true);
          return;
        }
        ready = true;
        const world = new Container();
        app.stage.addChild(world);
        worldRef.current = world;

        centerWorld(world);
        drawGrid(world);

        app.canvas.style.width = '100%';
        app.canvas.style.height = '100%';
        container.appendChild(app.canvas);
      })
      .catch(() => {});

    return () => {
      worldRef.current = null;
      if (ready) app.destroy(true);
      else shouldDestroy = true;
    };
  };

  useEffect(initPixi, []);

  // -------------------- Panning Logic --------------------
  const pan = (dx: number, dy: number) => {
    const world = worldRef.current;
    const container = containerRef.current;
    if (!world || !container) return;

    const minX = container.offsetWidth - gridCols * cellSize;
    const minY = container.offsetHeight - gridRows * cellSize;

    world.x = Math.min(0, Math.max(minX, world.x + dx));
    world.y = Math.min(0, Math.max(minY, world.y + dy));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    isPanning.current = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    containerRef.current!.setPointerCapture(e.pointerId);
    containerRef.current!.style.cursor = 'grabbing';
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isPanning.current) return;
    pan(e.clientX - lastPointer.current.x, e.clientY - lastPointer.current.y);
    lastPointer.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = () => {
    isPanning.current = false;
    containerRef.current!.style.cursor = 'grab';
  };

  // -------------------- Drag-and-Drop Nodes --------------------
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('nodeType') as NodeType;
    const world = worldRef.current;
    const container = containerRef.current;
    if (!world || !container) return;

    const rect = container.getBoundingClientRect();
    const worldX = e.clientX - rect.left - world.x;
    const worldY = e.clientY - rect.top - world.y;
    const col = Math.floor(worldX / cellSize);
    const row = Math.floor(worldY / cellSize);
    onNodeDrop(type, { col, row });
  };

  // -------------------- Render Container --------------------
  return (
    <div
      ref={containerRef}
      style={{ flex: 1, height: '100%', overflow: 'hidden', cursor: 'grab' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    />
  );
});

export default Canvas;
