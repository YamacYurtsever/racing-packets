import { useEffect, useRef } from 'react'
import { useTheme } from '@mui/material'
import { Application } from 'pixi.js'
import type { EntityType, Position } from '../types'

interface CanvasViewProps {
  onEntityDrop: (type: EntityType, position: Position) => void
}

export function CanvasView({ onEntityDrop }: CanvasViewProps) {
  const theme = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current!
    const app = new Application()
    let ready = false
    let shouldDestroy = false

    app
      .init({
        width: container.offsetWidth,
        height: container.offsetHeight,
        background: theme.canvas.background,
        antialias: true,
      })
      .then(() => {
        if (shouldDestroy) {
          app.destroy(true)
          return
        }
        ready = true
        app.canvas.style.width = '100%'
        app.canvas.style.height = '100%'
        container.appendChild(app.canvas)
      })
      .catch(() => {})

    return () => {
      if (ready) {
        app.destroy(true)
      } else {
        shouldDestroy = true
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      style={{ flex: 1, height: '100%', overflow: 'hidden' }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const type = e.dataTransfer.getData('entityType') as EntityType
        const rect = containerRef.current!.getBoundingClientRect()
        onEntityDrop(type, { x: e.clientX - rect.left, y: e.clientY - rect.top })
      }}
    />
  )
}
