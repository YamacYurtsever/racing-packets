import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { useTheme } from '@mui/material'
import { Application, Container, Graphics } from 'pixi.js'
import type { NodeType, Position } from '../types'

// All drawing happens inside a world Container.
// Panning = set world.x / world.y (clamped to grid bounds).

export interface CanvasViewHandle {
  place(type: NodeType, position: Position): void
}

interface CanvasViewProps {
  onNodeDrop: (type: NodeType, position: Position) => void
}

export const CanvasView = forwardRef<CanvasViewHandle, CanvasViewProps>(
  function CanvasView({ onNodeDrop }, ref) {
    const theme = useTheme()
    const containerRef = useRef<HTMLDivElement>(null)
    const worldRef = useRef<Container | null>(null)
    const isPanning = useRef(false)
    const lastPointer = useRef({ x: 0, y: 0 })

    useImperativeHandle(ref, () => ({
      place(type: NodeType, { col, row }: Position) {
        const world = worldRef.current
        if (!world) return

        const { cellSize } = theme.canvas
        const g = new Graphics()
        g.rect(0, 0, cellSize, cellSize)
        g.fill(theme.palette.node[type])
        g.x = col * cellSize
        g.y = row * cellSize
        world.addChild(g)
      },
    }))

    useEffect(() => {
      const container = containerRef.current!
      const app = new Application()
      const { background, cellSize, gridColor, gridCols, gridRows } = theme.canvas
      let ready = false
      let shouldDestroy = false

      app
        .init({
          width: container.offsetWidth,
          height: container.offsetHeight,
          background,
          antialias: true,
        })
        .then(() => {
          if (shouldDestroy) {
            app.destroy(true)
            return
          }
          ready = true

          const world = new Container()
          app.stage.addChild(world)
          worldRef.current = world

          const totalW = gridCols * cellSize
          const totalH = gridRows * cellSize
          const minX = -(totalW - container.offsetWidth)
          const minY = -(totalH - container.offsetHeight)
          world.x = Math.min(0, Math.max(minX, container.offsetWidth / 2 - totalW / 2))
          world.y = Math.min(0, Math.max(minY, container.offsetHeight / 2 - totalH / 2))

          const grid = new Graphics()
          for (let col = 0; col <= gridCols; col++) {
            grid.moveTo(col * cellSize, 0)
            grid.lineTo(col * cellSize, gridRows * cellSize)
          }
          for (let row = 0; row <= gridRows; row++) {
            grid.moveTo(0, row * cellSize)
            grid.lineTo(gridCols * cellSize, row * cellSize)
          }
          grid.stroke({ color: gridColor, width: 1 })
          world.addChild(grid)

          app.canvas.style.width = '100%'
          app.canvas.style.height = '100%'
          container.appendChild(app.canvas)
        })
        .catch(() => {})

      return () => {
        worldRef.current = null
        if (ready) {
          app.destroy(true)
        } else {
          shouldDestroy = true
        }
      }
    }, [])

    function pan(dx: number, dy: number) {
      const world = worldRef.current
      const container = containerRef.current
      if (!world || !container) return

      const { cellSize, gridCols, gridRows } = theme.canvas
      const minX = -(gridCols * cellSize - container.offsetWidth)
      const minY = -(gridRows * cellSize - container.offsetHeight)

      world.x = Math.min(0, Math.max(minX, world.x + dx))
      world.y = Math.min(0, Math.max(minY, world.y + dy))
    }

    return (
      <div
        ref={containerRef}
        style={{ flex: 1, height: '100%', overflow: 'hidden', cursor: 'grab' }}
        onPointerDown={(e) => {
          isPanning.current = true
          lastPointer.current = { x: e.clientX, y: e.clientY }
          containerRef.current!.setPointerCapture(e.pointerId)
          containerRef.current!.style.cursor = 'grabbing'
        }}
        onPointerMove={(e) => {
          if (!isPanning.current) return
          pan(e.clientX - lastPointer.current.x, e.clientY - lastPointer.current.y)
          lastPointer.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={() => {
          isPanning.current = false
          containerRef.current!.style.cursor = 'grab'
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const type = e.dataTransfer.getData('nodeType') as NodeType
          const world = worldRef.current
          if (!world) return

          const rect = containerRef.current!.getBoundingClientRect()
          const worldX = e.clientX - rect.left - world.x
          const worldY = e.clientY - rect.top - world.y
          const col = Math.floor(worldX / theme.canvas.cellSize)
          const row = Math.floor(worldY / theme.canvas.cellSize)
          onNodeDrop(type, { col, row })
        }}
      />
    )
  }
)
