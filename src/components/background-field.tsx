import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type * as THREE from 'three'

const Field = () => {
  const pointsRef = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const buffer = new Float32Array(120 * 3)
    for (let index = 0; index < buffer.length; index += 3) {
      buffer[index] = (Math.random() - 0.5) * 16
      buffer[index + 1] = (Math.random() - 0.5) * 10
      buffer[index + 2] = (Math.random() - 0.5) * 5
    }
    return buffer
  }, [])

  useFrame(({ clock, pointer }) => {
    if (!pointsRef.current) {
      return
    }
    pointsRef.current.rotation.z = clock.elapsedTime * 0.02
    pointsRef.current.rotation.x = pointer.y * 0.12
    pointsRef.current.rotation.y = pointer.x * 0.18
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#d7d3c6"
        size={0.05}
        sizeAttenuation
        transparent
        opacity={0.75}
      />
    </points>
  )
}

export const BackgroundField = () => {
  return (
    <div className="background-field" aria-hidden="true">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 7], fov: 60 }}>
        <color attach="background" args={['#111311']} />
        <ambientLight intensity={1.2} />
        <Field />
      </Canvas>
    </div>
  )
}
