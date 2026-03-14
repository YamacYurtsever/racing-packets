import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useTheme } from '@mui/material';
import { Application, Container, Graphics, Text } from 'pixi.js';
import type { NodeType, Position } from '../types';
import NodeTooltip from '../components/NodeTooltip';
import type { NodeTooltipData } from '../components/NodeTooltip';
import type Simulation from '../simulation/Simulation';

export interface CanvasHandle {
  drawNode(nodeId: string, type: NodeType, position: Position): void;
  drawEdge(edgeId: string, fromId: string, toId: string, from: Position, to: Position, cost: number): void;
}

interface CanvasProps {
  simulation: Simulation;
  onNodeCreate: (type: NodeType, position: Position) => void;
  onEdgeCreate: (fromId: string, toId: string) => void;
}

const Canvas = forwardRef<CanvasHandle, CanvasProps>(({ simulation, onNodeCreate, onEdgeCreate }, ref) => {
  const theme = useTheme();
  const { cellSize, gridCols, gridRows, gridColor, background } = theme.canvas;

  // ──────────────────── Refs ────────────────────
  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<Container | null>(null);
  const edgeLayerRef = useRef<Container | null>(null);
  const previewLineRef = useRef<Graphics | null>(null);

  const nodeGraphicsRef = useRef<Map<string, Graphics>>(new Map());
  const nodeOverlaysRef = useRef<Map<string, Graphics>>(new Map());
  const edgeGraphicsRef = useRef<Map<string, { g: Graphics; label: Text; fromId: string; toId: string }>>(new Map());
  const packetGraphicsRef = useRef<Map<string, Graphics>>(new Map());

  const pendingSourceRef = useRef<{ id: string; type: NodeType; col: number; row: number } | null>(null);
  const isPointerDownOnNodeRef = useRef(false);
  const isOverNodeRef = useRef(false);
  const isPanning = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const tooltipCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ──────────────────── State ────────────────────

  const [tooltip, setTooltip] = useState<NodeTooltipData | null>(null);

  // ──────────────────── Helpers ────────────────────

  const cellCenter = (n: number) => n * cellSize + cellSize / 2;

  const scheduleTooltipClose = () => {
    tooltipCloseTimer.current = setTimeout(() => {
      if (!isOverNodeRef.current) setTooltip(null);
    }, theme.sidebar.tooltipCloseDelay);
  };

  const cancelTooltipClose = () => {
    if (!tooltipCloseTimer.current) return;
    clearTimeout(tooltipCloseTimer.current);
    tooltipCloseTimer.current = null;
  };

  const selectNode = (nodeId: string) => {
    const overlay = nodeOverlaysRef.current.get(nodeId);
    if (overlay) overlay.alpha = theme.edge.selectedNodeOverlayAlpha;
  };

  const deselectNode = (nodeId: string) => {
    const overlay = nodeOverlaysRef.current.get(nodeId);
    if (overlay) overlay.alpha = 0;
  };

  const drawPreviewLine = (from: Position, to: Position) => {
    const line = previewLineRef.current;
    if (!line) return;
    line.clear();
    line.moveTo(cellCenter(from.col), cellCenter(from.row));
    line.lineTo(cellCenter(to.col), cellCenter(to.row));
    line.stroke({ color: theme.edge.previewColor, width: theme.edge.previewWidth });
  };

  const clearPreviewLine = () => previewLineRef.current?.clear();

  const openTooltip = (nodeId: string, type: NodeType, col: number, row: number) => {
    cancelTooltipClose();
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
      onConnect: () => {
        pendingSourceRef.current = { id: nodeId, type, col, row };
        selectNode(nodeId);
        setTooltip(null);
      },
    });
  };

  // ──────────────────── Entity Drawing ────────────────────

  const drawNode = (nodeId: string, type: NodeType, { col, row }: Position) => {
    const world = worldRef.current;
    if (!world) return;

    // Node graphics
    const g = new Graphics();
    g.rect(0, 0, cellSize, cellSize);
    g.fill(theme.nodes[type].color);
    g.x = col * cellSize;
    g.y = row * cellSize;
    g.eventMode = 'static';

    g.on('pointerover', () => { isOverNodeRef.current = true; openTooltip(nodeId, type, col, row); });
    g.on('pointerout', () => { isOverNodeRef.current = false; scheduleTooltipClose(); clearPreviewLine(); });
    g.on('pointerdown', () => {
      isPointerDownOnNodeRef.current = true;
      const pending = pendingSourceRef.current;
      if (!pending || pending.id === nodeId) return;
      onEdgeCreate(pending.id, nodeId);
      deselectNode(pending.id);
      clearPreviewLine();
      pendingSourceRef.current = null;
    });
    g.on('pointermove', () => {
      const pending = pendingSourceRef.current;
      if (pending && pending.id !== nodeId && (pending.type === 'router' || type === 'router'))
        drawPreviewLine(pending, { col, row });
    });

    nodeGraphicsRef.current.set(nodeId, g);
    world.addChild(g);

    // Selection overlay
    const overlay = new Graphics();
    overlay.rect(0, 0, cellSize, cellSize);
    overlay.fill(0xffffff);
    overlay.x = col * cellSize;
    overlay.y = row * cellSize;
    overlay.alpha = 0;
    overlay.eventMode = 'none';
    nodeOverlaysRef.current.set(nodeId, overlay);
    world.addChild(overlay);
  };

  const drawEdge = (edgeId: string, fromId: string, toId: string, from: Position, to: Position, cost: number) => {
    const edgeLayer = edgeLayerRef.current;
    if (!edgeLayer) return;

    const g = new Graphics();
    g.moveTo(cellCenter(from.col), cellCenter(from.row));
    g.lineTo(cellCenter(to.col), cellCenter(to.row));
    g.stroke({ color: theme.edge.color, width: theme.edge.width });
    edgeLayer.addChild(g);

    const label = new Text({
      text: String(cost),
      style: { fill: theme.edge.costLabelColor, fontSize: theme.edge.costLabelFontSize, fontFamily: 'monospace' },
    });

    label.anchor.set(0);
    label.x = (cellCenter(from.col) + cellCenter(to.col)) / 2;
    label.y = (cellCenter(from.row) + cellCenter(to.row)) / 2 - theme.edge.costLabelOffset;
    edgeLayer.addChild(label);

    edgeGraphicsRef.current.set(edgeId, { g, label, fromId, toId });
  };

  useImperativeHandle(ref, () => ({ drawNode, drawEdge }));

  // ──────────────────── Packet Sync ────────────────────

  const syncPackets = (packetLayer: Container) => {
    const current = simulation.getPackets();
    const currentIds = new Set(current.map((p) => p.id));

    for (const [id, g] of packetGraphicsRef.current) {
      if (!currentIds.has(id)) {
        packetLayer.removeChild(g);
        g.destroy();
        packetGraphicsRef.current.delete(id);
      }
    }

    for (const packet of current) {
      const edge = packet.currentEdge;
      const fromPos = packet.fromNodeId === edge.from.id ? edge.from.position : edge.to.position;
      const toPos   = packet.fromNodeId === edge.from.id ? edge.to.position   : edge.from.position;
      const x = cellCenter(fromPos.col) + (cellCenter(toPos.col) - cellCenter(fromPos.col)) * packet.progress;
      const y = cellCenter(fromPos.row) + (cellCenter(toPos.row) - cellCenter(fromPos.row)) * packet.progress;

      let g = packetGraphicsRef.current.get(packet.id);
      if (!g) {
        g = new Graphics();
        g.circle(0, 0, theme.packet.radius);
        g.fill(theme.packet.colors[packet.type]);
        g.eventMode = 'none';
        packetLayer.addChild(g);
        packetGraphicsRef.current.set(packet.id, g);
      }
      g.x = x;
      g.y = y;
    }
  };

  // ──────────────────── PixiJS Setup ────────────────────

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
      for (let col = 0; col <= gridCols; col++) { grid.moveTo(col * cellSize, 0); grid.lineTo(col * cellSize, gridRows * cellSize); }
      for (let row = 0; row <= gridRows; row++) { grid.moveTo(0, row * cellSize); grid.lineTo(gridCols * cellSize, row * cellSize); }
      grid.stroke({ color: gridColor, width: 1 });
      world.addChild(grid);
    };

    app
      .init({ width: container.offsetWidth, height: container.offsetHeight, background, antialias: true })
      .then(() => {
        if (shouldDestroy) { app.destroy(true); return; }

        const world = new Container();
        worldRef.current = world;
        app.stage.addChild(world);
        centerWorld(world);
        drawGrid(world);

        const edgeLayer = new Container();
        world.addChild(edgeLayer);
        edgeLayerRef.current = edgeLayer;

        const previewLine = new Graphics();
        edgeLayer.addChild(previewLine);
        previewLineRef.current = previewLine;

        const packetLayer = new Container();
        world.addChild(packetLayer);

        const msPerTick = 1000 / theme.simulation.tickRate;
        let accumulator = 0;
        app.ticker.add((ticker) => {
          accumulator += ticker.deltaMS;
          while (accumulator >= msPerTick) {
            simulation.tick();
            accumulator -= msPerTick;
          }
          syncPackets(packetLayer);
        });

        app.canvas.style.width = '100%';
        app.canvas.style.height = '100%';
        container.appendChild(app.canvas);

        ready = true;
      })
      .catch(() => {});

    return () => {
      worldRef.current = null;
      edgeLayerRef.current = null;
      previewLineRef.current = null;
      packetGraphicsRef.current.clear();
      if (ready) app.destroy(true);
      else shouldDestroy = true;
    };
  };

  useEffect(initPixi, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ──────────────────── Event Handlers ────────────────────

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isPointerDownOnNodeRef.current) { isPointerDownOnNodeRef.current = false; return; }
    if (pendingSourceRef.current) { deselectNode(pendingSourceRef.current.id); clearPreviewLine(); pendingSourceRef.current = null; return; }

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
    onNodeCreate(type, { col, row });
  };

  // ──────────────────── Render Canvas ────────────────────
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
