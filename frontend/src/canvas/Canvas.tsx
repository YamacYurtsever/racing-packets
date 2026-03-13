import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useTheme } from '@mui/material';
import { Application, Container, Graphics } from 'pixi.js';
import type { NodeType, Position } from '../types';
import NodeTooltip from '../components/NodeTooltip';
import type { NodeTooltipData } from '../components/NodeTooltip';

export interface CanvasHandle {
  place(type: NodeType, position: Position): void
  drawEdge(from: Position, to: Position): void
}

interface CanvasProps {
  onNodeDrop: (type: NodeType, position: Position) => void
  onEdgeCreate: (from: Position, to: Position) => void
}

const Canvas = forwardRef<CanvasHandle, CanvasProps>(({ onNodeDrop, onEdgeCreate }, ref) => {
  const theme = useTheme();
  const { cellSize, gridCols, gridRows, gridColor, background } = theme.canvas;

  // PixiJS refs
  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<Container | null>(null);
  const edgeLayerRef = useRef<Container | null>(null);
  const previewLineRef = useRef<Graphics | null>(null);
  const nodeGraphicsRef = useRef<Map<string, Graphics>>(new Map());

  // Interaction state
  const pendingSourceRef = useRef<Position | null>(null);
  const isPointerDownOnNodeRef = useRef(false);
  const isOverNodeRef = useRef(false);
  const isPanning = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  // Tooltip state
  const [tooltip, setTooltip] = useState<NodeTooltipData | null>(null);
  const tooltipCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Utilities
  const cellCenter = (n: number) => n * cellSize + cellSize / 2;
  const posKey = ({ col, row }: Position) => `${col},${row}`;

  // Tooltip close scheduling
  const scheduleTooltipClose = () => {
    tooltipCloseTimer.current = setTimeout(() => {
      if (!isOverNodeRef.current) setTooltip(null);
    }, theme.sidebar.tooltipCloseDelay);
  };

  const cancelTooltipClose = () => {
    if (tooltipCloseTimer.current === null) return;
    clearTimeout(tooltipCloseTimer.current);
    tooltipCloseTimer.current = null;
  };

  // Node tinting (highlight / reset)
  const tintNode = (pos: Position, color: string | number) => {
    const g = nodeGraphicsRef.current.get(posKey(pos));
    if (g) g.tint = color;
  };

  // Preview line
  const drawPreviewLine = (from: Position, to: Position) => {
    const line = previewLineRef.current;
    if (!line) return;
    line.clear();
    line.moveTo(cellCenter(from.col), cellCenter(from.row));
    line.lineTo(cellCenter(to.col), cellCenter(to.row));
    line.stroke({ color: theme.edge.previewColor, width: theme.edge.previewWidth });
  };

  const clearPreviewLine = () => previewLineRef.current?.clear();

  // Tooltip
  const openTooltip = (type: NodeType, col: number, row: number) => {
    cancelTooltipClose();
    const container = containerRef.current;
    const world = worldRef.current;
    if (!container || !world) return;
    const rect = container.getBoundingClientRect();
    setTooltip({
      type, col, row,
      x: rect.left + world.x + cellCenter(col),
      y: rect.top + world.y + row * cellSize,
      onConnect: () => {
        pendingSourceRef.current = { col, row };
        tintNode({ col, row }, theme.edge.selectedNodeColor);
        setTooltip(null);
      },
    });
  };

  // PixiJS node placement
  const placeNode = (type: NodeType, { col, row }: Position) => {
    const world = worldRef.current;
    if (!world) return;
    const g = new Graphics();
    g.rect(0, 0, cellSize, cellSize);
    g.fill(theme.nodes[type].color);
    g.x = col * cellSize;
    g.y = row * cellSize;
    g.eventMode = 'static';
    g.on('pointerover', () => { isOverNodeRef.current = true; openTooltip(type, col, row); });
    g.on('pointerout', () => { isOverNodeRef.current = false; scheduleTooltipClose(); clearPreviewLine(); });
    g.on('pointerdown', () => {
      isPointerDownOnNodeRef.current = true;
      const pending = pendingSourceRef.current;
      if (!pending || (pending.col === col && pending.row === row)) return;
      onEdgeCreate(pending, { col, row });
      tintNode(pending, 0xffffff);
      clearPreviewLine();
      pendingSourceRef.current = null;
    });
    g.on('pointermove', () => {
      const pending = pendingSourceRef.current;
      if (pending && !(pending.col === col && pending.row === row)) drawPreviewLine(pending, { col, row });
    });
    nodeGraphicsRef.current.set(posKey({ col, row }), g);
    world.addChild(g);
  };

  // PixiJS edge drawing
  const drawEdge = (from: Position, to: Position) => {
    const edgeLayer = edgeLayerRef.current;
    if (!edgeLayer) return;
    const g = new Graphics();
    g.moveTo(cellCenter(from.col), cellCenter(from.row));
    g.lineTo(cellCenter(to.col), cellCenter(to.row));
    g.stroke({ color: theme.edge.color, width: theme.edge.width });
    edgeLayer.addChild(g);
  };

  useImperativeHandle(ref, () => ({ place: placeNode, drawEdge }));

  // PixiJS initialization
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
        if (shouldDestroy) { app.destroy(true); return; }
        ready = true;
        const world = new Container();
        app.stage.addChild(world);
        worldRef.current = world;
        centerWorld(world);
        drawGrid(world);
        const edgeLayer = new Container();
        world.addChild(edgeLayer);
        edgeLayerRef.current = edgeLayer;
        const previewLine = new Graphics();
        edgeLayer.addChild(previewLine);
        previewLineRef.current = previewLine;
        app.canvas.style.width = '100%';
        app.canvas.style.height = '100%';
        container.appendChild(app.canvas);
      })
      .catch(() => {});

    return () => {
      worldRef.current = null;
      edgeLayerRef.current = null;
      previewLineRef.current = null;
      if (ready) app.destroy(true);
      else shouldDestroy = true;
    };
  };

  useEffect(initPixi, []);

  // DOM event handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    if (isPointerDownOnNodeRef.current) {
      isPointerDownOnNodeRef.current = false;
      return;
    }
    if (pendingSourceRef.current) {
      tintNode(pendingSourceRef.current, 0xffffff);
      clearPreviewLine();
      pendingSourceRef.current = null;
      return;
    }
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

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('nodeType') as NodeType;
    const world = worldRef.current;
    const container = containerRef.current;
    if (!world || !container) return;
    const rect = container.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left - world.x) / cellSize);
    const row = Math.floor((e.clientY - rect.top - world.y) / cellSize);
    onNodeDrop(type, { col, row });
  };

  return (
    <div
      ref={containerRef}
      style={{ flex: 1, height: '100%', overflow: 'hidden', cursor: 'grab', position: 'relative' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {tooltip && <NodeTooltip data={tooltip} onMouseEnter={cancelTooltipClose} onMouseLeave={scheduleTooltipClose} />}
    </div>
  );
});

export default Canvas;
