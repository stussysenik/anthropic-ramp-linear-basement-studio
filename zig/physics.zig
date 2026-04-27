export fn spring_velocity(
    current: f32,
    target: f32,
    velocity: f32,
    dt: f32,
    stiffness: f32,
    damping: f32,
) f32 {
    const force = (target - current) * stiffness;
    const next = velocity + force * dt;
    return next * damping;
}

export fn spring_position(current: f32, velocity: f32, dt: f32) f32 {
    return current + velocity * dt;
}

export fn cosine_weight(dot: f32, magnitude_a: f32, magnitude_b: f32) f32 {
    const safe = @max(magnitude_a * magnitude_b, 0.0001);
    return dot / safe;
}
