import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useTheme } from '@mui/material';
import { Application, Container, Graphics } from 'pixi.js';
import type { NodeType, Position } from '../types';
import NodeTooltip from '../components/NodeTooltip';
import type { NodeTooltipData } from '../components/NodeTooltip';

export interface CanvasHandle {
  place(nodeId: string, type: NodeType, position: Position): void
  drawEdge(edgeId: string, fromId: string, toId: string, from: Position, to: Position): void
}

interface CanvasProps {
  onNodeDrop: (type: NodeType, position: Position) => void
  onEdgeCreate: (fromId: string, toId: string) => void
}

const Canvas = forwardRef<CanvasHandle, CanvasProps>(({ onNodeDrop, onEdgeCreate }, ref) => {
  const theme = useTheme();
  const { cellSize, gridCols, gridRows, gridColor, background } = theme.canvas;

  // PixiJS objects live in refs, not state — PixiJS manages its own render loop
  // entirely outside React, so updating these never needs to trigger a re-render.
  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<Container | null>(null);      // root Container; panning moves this
  const edgeLayerRef = useRef<Container | null>(null);  // child Container for edges (drawn below nodes)
  const previewLineRef = useRef<Graphics | null>(null); // reused single Graphics for the hover preview

  // Display object maps — keyed by node/edge ID (not position) so they remain
  // valid when nodes move. edgeGraphics stores fromId/toId so edges can be
  // redrawn when either endpoint moves.
  const nodeGraphicsRef = useRef<Map<string, Graphics>>(new Map());
  const nodeOverlaysRef = useRef<Map<string, Graphics>>(new Map());
  const edgeGraphicsRef = useRef<Map<string, { g: Graphics; fromId: string; toId: string }>>(new Map());

  // Interaction state is also in refs — event handlers need synchronous reads/writes
  // without triggering re-renders, since PixiJS draws on its own tick.
  // pendingSource carries both id (for select/deselect) and col/row (for preview line pixel coords).
  const pendingSourceRef = useRef<{ id: string; col: number; row: number } | null>(null);
  const isPointerDownOnNodeRef = useRef(false); // signals DOM handler to skip pan when a node was clicked
  const isOverNodeRef = useRef(false);          // prevents tooltip closing while cursor is on node
  const isPanning = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  // Tooltip is React state because it drives a React overlay component.
  const [tooltip, setTooltip] = useState<NodeTooltipData | null>(null);
  const tooltipCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // All PixiJS positions are in world space (grid col/row × cellSize px).
  // cellCenter converts a grid index to the pixel center of that cell.
  const cellCenter = (n: number) => n * cellSize + cellSize / 2;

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

  // Selection highlight: a white overlay rect sits on top of each node.
  // We fade it in/out via alpha instead of using PixiJS tint, because tint
  // multiplies the existing color (e.g. yellow × blue = greenish), whereas
  // a white overlay simply brightens the node regardless of its base color.
  const selectNode = (nodeId: string) => {
    const overlay = nodeOverlaysRef.current.get(nodeId);
    if (overlay) overlay.alpha = theme.edge.selectedNodeOverlayAlpha;
  };

  const deselectNode = (nodeId: string) => {
    const overlay = nodeOverlaysRef.current.get(nodeId);
    if (overlay) overlay.alpha = 0;
  };

  // Preview line: Graphics is a persistent draw buffer. We call clear() before
  // each redraw rather than creating a new object every frame.
  const drawPreviewLine = (from: Position, to: Position) => {
    const line = previewLineRef.current;
    if (!line) return;
    line.clear();
    line.moveTo(cellCenter(from.col), cellCenter(from.row));
    line.lineTo(cellCenter(to.col), cellCenter(to.row));
    line.stroke({ color: theme.edge.previewColor, width: theme.edge.previewWidth });
  };

  const clearPreviewLine = () => previewLineRef.current?.clear();

  // Tooltip: position is in screen (CSS) space. We convert world-space coords
  // to screen space by adding the world Container's current pan offset and the
  // container div's bounding rect.
  const openTooltip = (nodeId: string, type: NodeType, col: number, row: number) => {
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
        pendingSourceRef.current = { id: nodeId, col, row };
        selectNode(nodeId);
        setTooltip(null);
      },
    });
  };

  // PixiJS node placement
  const placeNode = (nodeId: string, type: NodeType, { col, row }: Position) => {
    const world = worldRef.current;
    if (!world) return;

    // Graphics is PixiJS's imperative drawing API (like Canvas 2D).
    // rect() + fill() define the shape; x/y position it in world space.
    const g = new Graphics();
    g.rect(0, 0, cellSize, cellSize);
    g.fill(theme.nodes[type].color);
    g.x = col * cellSize;
    g.y = row * cellSize;

    // eventMode = 'static' opts this Graphics into PixiJS's pointer event system.
    // By default PixiJS ignores pointer events on objects for performance.
    // 'static' means the object receives events but doesn't check children.
    g.eventMode = 'static';
    g.on('pointerover', () => { isOverNodeRef.current = true; openTooltip(nodeId, type, col, row); });
    g.on('pointerout', () => { isOverNodeRef.current = false; scheduleTooltipClose(); clearPreviewLine(); });
    g.on('pointerdown', () => {
      // Signal the DOM pointerdown handler (handlePointerDown) to skip panning,
      // since PixiJS fires its events before the DOM event bubbles to the div.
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
      if (pending && pending.id !== nodeId) drawPreviewLine(pending, { col, row });
    });
    nodeGraphicsRef.current.set(nodeId, g);

    // addChild adds to the PixiJS scene graph. Children are drawn in order —
    // later children appear on top. The overlay is added after the node so it renders above it.
    world.addChild(g);

    // White selection overlay — invisible by default (alpha = 0).
    // eventMode = 'none' prevents it from intercepting clicks meant for the node below.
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

  // PixiJS edge drawing: edges are added to edgeLayer (a Container child of world)
  // so they are always drawn above the grid but below node graphics.
  // fromId/toId are stored so the edge can be redrawn when either endpoint moves.
  const drawEdge = (edgeId: string, fromId: string, toId: string, from: Position, to: Position) => {
    const edgeLayer = edgeLayerRef.current;
    if (!edgeLayer) return;
    const g = new Graphics();
    g.moveTo(cellCenter(from.col), cellCenter(from.row));
    g.lineTo(cellCenter(to.col), cellCenter(to.row));
    g.stroke({ color: theme.edge.color, width: theme.edge.width });
    edgeGraphicsRef.current.set(edgeId, { g, fromId, toId });
    edgeLayer.addChild(g);
  };

  useImperativeHandle(ref, () => ({ place: placeNode, drawEdge }));

  // PixiJS initialization — runs once on mount (empty deps array is intentional).
  // app.init() is async because creating a WebGL context requires the browser to
  // allocate GPU resources. Everything that touches the PixiJS scene must wait for it.
  const initPixi = () => {
    const container = containerRef.current;
    if (!container) return;

    const app = new Application();
    let ready = false;
    let shouldDestroy = false; // set if the component unmounts before init resolves

    // Centers the world Container so the grid starts visible in the viewport.
    // Panning is implemented by simply setting world.x / world.y — PixiJS redraws
    // the entire world subtree at the new offset automatically each frame.
    const centerWorld = (world: Container) => {
      const totalWidth = gridCols * cellSize;
      const totalHeight = gridRows * cellSize;
      const minX = container.offsetWidth - totalWidth;
      const minY = container.offsetHeight - totalHeight;
      world.x = Math.min(0, Math.max(minX, container.offsetWidth / 2 - totalWidth / 2));
      world.y = Math.min(0, Math.max(minY, container.offsetHeight / 2 - totalHeight / 2));
    };

    // All grid lines share a single Graphics object — much cheaper than one per line.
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

        // Container is a scene-graph group (like SVG <g>). Transforms applied to a
        // Container affect all its children. world is our pannable root group.
        const world = new Container();
        app.stage.addChild(world); // app.stage is the root of the PixiJS scene graph
        worldRef.current = world;
        centerWorld(world);
        drawGrid(world);

        // Z-order: grid (index 0) → edgeLayer (index 1) → nodes added later (index 2+)
        const edgeLayer = new Container();
        world.addChild(edgeLayer);
        edgeLayerRef.current = edgeLayer;

        // A single persistent Graphics for the edge preview line (cleared and redrawn on hover).
        const previewLine = new Graphics();
        edgeLayer.addChild(previewLine);
        previewLineRef.current = previewLine;

        // app.canvas is the actual <canvas> DOM element PixiJS renders to.
        // We append it imperatively rather than rendering it in JSX because
        // PixiJS owns its lifecycle entirely outside React.
        app.canvas.style.width = '100%';
        app.canvas.style.height = '100%';
        container.appendChild(app.canvas);
      })
      .catch(() => {});

    return () => {
      worldRef.current = null;
      edgeLayerRef.current = null;
      previewLineRef.current = null;
      // app.destroy(true) tears down WebGL context and removes the canvas from DOM.
      if (ready) app.destroy(true);
      else shouldDestroy = true;
    };
  };

  useEffect(initPixi, []); // eslint-disable-line react-hooks/exhaustive-deps

  // DOM event handlers — panning and drag-and-drop live here because they need
  // access to the React event system and the container div's bounding rect.
  // PixiJS pointer events (on node Graphics) are registered separately in placeNode.
  const handlePointerDown = (e: React.PointerEvent) => {
    if (isPointerDownOnNodeRef.current) {
      // A PixiJS node pointerdown already fired — skip pan, just clear the flag.
      isPointerDownOnNodeRef.current = false;
      return;
    }
    if (pendingSourceRef.current) {
      // Clicked empty canvas while an edge source was pending — cancel it.
      deselectNode(pendingSourceRef.current.id);
      clearPreviewLine();
      pendingSourceRef.current = null;
      return;
    }
    isPanning.current = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    // setPointerCapture routes all subsequent pointer events to this element
    // until pointerup, keeping pan smooth even when the cursor moves fast.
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
    // Clamp so the grid never scrolls fully off screen.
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
    // Convert screen coords → world coords → grid coords.
    // world.x/y is the current pan offset; we subtract it to get position within the world.
    const rect = container.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left - world.x) / cellSize);
    const row = Math.floor((e.clientY - rect.top - world.y) / cellSize);
    onNodeDrop(type, { col, row });
  };

  // The div is a plain React container. PixiJS appends its own <canvas> inside it
  // during init. The NodeTooltip is a separate React overlay (positioned via CSS fixed),
  // rendered on top of everything via the React tree.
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
