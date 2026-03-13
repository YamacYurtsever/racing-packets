import { useEffect, useRef } from 'react'
import { Application } from 'pixi.js'

export function CanvasView() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const app = new Application()
    let mounted = true

    app.init({ resizeTo: containerRef.current!, background: '#1a1a2e' }).then(() => {
      if (!mounted) return
      containerRef.current!.appendChild(app.canvas)
    })

    return () => {
      mounted = false
      app.destroy(true)
    }
  }, [])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}
