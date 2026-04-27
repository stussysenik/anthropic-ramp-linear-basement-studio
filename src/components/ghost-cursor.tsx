import { useEffect, useRef } from 'react'
import { getPhysicsExports } from '@/lib/wasm-physics'
import { useWorkspaceStore } from '@/store/workspace'

export const GhostCursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null)
  const setPresenceTarget = useWorkspaceStore(
    (state) => state.setPresenceTarget,
  )
  const tickPresence = useWorkspaceStore((state) => state.tickPresence)

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPresenceTarget({
        targetX: 120 + Math.random() * (window.innerWidth - 280),
        targetY: 160 + Math.random() * (window.innerHeight - 280),
      })
    }, 2400)
    return () => window.clearInterval(interval)
  }, [setPresenceTarget])

  useEffect(() => {
    let frame = 0
    let mounted = true
    let x = 120
    let y = 120
    let vx = 0
    let vy = 0

    const animate = async () => {
      const physics = await getPhysicsExports()
      const step = () => {
        if (!mounted) {
          return
        }
        const { presence } = useWorkspaceStore.getState()
        vx = physics.spring_velocity(x, presence.targetX, vx, 0.014, 18, 0.92)
        vy = physics.spring_velocity(y, presence.targetY, vy, 0.014, 18, 0.92)
        x = physics.spring_position(x, vx, 0.014)
        y = physics.spring_position(y, vy, 0.014)
        tickPresence({ x, y })
        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
        }
        frame = window.requestAnimationFrame(step)
      }
      step()
    }

    void animate()

    return () => {
      mounted = false
      window.cancelAnimationFrame(frame)
    }
  }, [tickPresence])

  return (
    <div className="ghost-cursor" ref={cursorRef} aria-hidden="true">
      <span className="ghost-cursor__label">Ghost mode</span>
    </div>
  )
}
