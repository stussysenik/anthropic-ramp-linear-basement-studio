type PhysicsExports = WebAssembly.Exports & {
  spring_velocity: (
    current: number,
    target: number,
    velocity: number,
    dt: number,
    stiffness: number,
    damping: number,
  ) => number
  spring_position: (current: number, velocity: number, dt: number) => number
}

let exportsPromise: Promise<PhysicsExports> | null = null

const fallbackPhysics: PhysicsExports = {
  spring_velocity: (current, target, velocity, dt, stiffness, damping) => {
    const force = (target - current) * stiffness
    const next = velocity + force * dt
    return next * damping
  },
  spring_position: (current, velocity, dt) => current + velocity * dt,
} as PhysicsExports

const load = async () => {
  try {
    const response = await fetch('/wasm/physics.wasm')
    const bytes = await response.arrayBuffer()
    const module = await WebAssembly.instantiate(bytes, {})
    return module.instance.exports as PhysicsExports
  } catch {
    return fallbackPhysics
  }
}

export const getPhysicsExports = () => {
  exportsPromise ??= load()
  return exportsPromise
}
