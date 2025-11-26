# Matter.js Physics Engine Learnings

## Key Discoveries from Building Friction Simulations

### 1. **Static Friction in Matter.js is NOT What You Think**

**The Problem:**
- Matter.js has a `frictionStatic` property, but it **doesn't work like physics textbooks describe**
- Setting `frictionStatic: 100` doesn't create a threshold force that must be overcome
- Forces applied via `Body.applyForce()` **completely bypass** the static friction property

**Why:**
- `frictionStatic` is only used internally in Matter.js's constraint solver during collisions
- It affects contact resolution, not applied forces
- To implement real static friction, you must **manually check the threshold** in your code

**The Solution:**
```javascript
const normalForce = mass * gravity;
const staticFrictionForce = μ_s * normalForce;

if (isAtRest && Math.abs(appliedForce) > staticFrictionForce) {
  // Force overcomes static friction - box will move
  Body.applyForce(box, position, { x: netForce, y: 0 });
} else {
  // Force below threshold - keep box stationary
  Body.setVelocity(box, { x: 0, y: 0 });
}
```

---

### 2. **Kinetic Friction Must Be Manually Subtracted**

**The Problem:**
- Matter.js's `friction` property applies friction during collisions/contacts
- But when you use `Body.applyForce()`, you must **manually account for kinetic friction**
- Otherwise, your applied force acts in a vacuum

**The Physics:**
```
Net Force = Applied Force - Kinetic Friction Force
Kinetic Friction Force = μ_k × Normal Force
Direction: Always opposes velocity
```

**The Solution:**
```javascript
if (isMoving) {
  const velocityDirection = velocity.x > 0 ? 1 : -1;
  const kineticFrictionForce = μ_k * normalForce;
  const frictionForce = -velocityDirection * kineticFrictionForce;
  const netForce = appliedForce + frictionForce;

  Body.applyForce(box, position, { x: netForce, y: 0 });
}
```

---

### 3. **Force Units in Matter.js Are Tricky**

**The Discovery:**
- Force values in Matter.js **don't map 1:1 to Newtons**
- They're unitless and scaled for the engine's internal timestep (default ~16.67ms)
- A "force" of 3.0 N on a 360 kg mass should give `a = F/m = 0.0083 m/s²`
- But Matter.js interprets forces differently than classical `F = ma`

**Practical Implication:**
- You need to experiment to find force scales that "feel right"
- The relationship is consistent, but not intuitive from real-world physics
- Always display calculated values (mass, acceleration) to understand what's happening

---

### 4. **React Closure Bug with useEffect**

**The Bug:**
```javascript
useEffect(() => {
  Events.on(engine, 'beforeUpdate', function() {
    if (forceActive) {  // ❌ This captures the INITIAL value!
      // Apply force
    }
  });
}, [params]);  // ❌ Missing forceActive in dependencies
```

**The Problem:**
- Event handlers created inside `useEffect` **capture** the values of state variables
- If those variables aren't in the dependency array, the handler uses stale values
- Changing `forceActive` elsewhere doesn't update the already-created handler

**The Solution:**
```javascript
useEffect(() => {
  Events.on(engine, 'beforeUpdate', function() {
    if (forceActive) {  // ✅ Gets updated value
      // Apply force
    }
  });
}, [params, forceActive, isPaused]);  // ✅ Include all used state
```

---

### 5. **Proper Static vs Kinetic Friction State Machine**

**The Implementation:**

```javascript
if (isAtRest) {
  // State: At Rest
  if (|appliedForce| > μ_s × N) {
    // Transition to Moving
    netForce = appliedForce - (sign × μ_k × N)
    applyForce(netForce)
  } else {
    // Stay at rest
    setVelocity(0)
  }
} else {
  // State: Moving
  frictionDirection = -sign(velocity)
  netForce = appliedForce + (frictionDirection × μ_k × N)
  applyForce(netForce)

  // Check if should transition to At Rest
  if (netForce would reverse velocity && |v| < threshold) {
    setVelocity(0)
  }
}
```

**Key Points:**
- Static friction is a **threshold** (prevents motion below it)
- Kinetic friction is a **force** that opposes motion
- Transition carefully to avoid oscillation near v=0

---

### 6. **Mass Calculation from Density**

**The Formula:**
```javascript
mass = density × area
```

**For rectangles:**
```javascript
const box = Bodies.rectangle(x, y, width, height, { density: 0.1 });
// mass = 0.1 × (width × height)
// A 60×60 box with density=0.1 → mass = 360 kg
```

**Why This Matters:**
- Bigger objects naturally have more mass (proportional to area)
- Density of 0.1 seems small but creates massive objects at large sizes
- Always check `box.mass` to verify your expectations!

---

### 7. **Time Delays and State Management**

**Pattern for Delayed Force Application:**
```javascript
const [forceActive, setForceActive] = useState(false);
const forceTimerRef = useRef(null);

const handlePlay = () => {
  setForceActive(false);
  forceTimerRef.current = setTimeout(() => {
    setForceActive(true);
  }, delay);
};

// Cleanup on pause/unmount
const handlePause = () => {
  clearTimeout(forceTimerRef.current);
  setForceActive(false);
};

useEffect(() => {
  return () => clearTimeout(forceTimerRef.current);
}, []);
```

---

## Summary: Building a Realistic Friction Simulation

### Required Components:

1. **Physics State Tracking:**
   - `isAtRest` - velocity threshold check (~0.01 m/s)
   - `normalForce` - mass × gravity
   - `staticFrictionForce` - μ_s × N
   - `kineticFrictionForce` - μ_k × N

2. **Force Application Logic:**
   - Check state (at rest vs moving)
   - Calculate net force accounting for friction
   - Apply force via `Body.applyForce()`
   - Handle state transitions (rest↔moving)

3. **React Integration:**
   - Include all state variables in `useEffect` dependencies
   - Use refs for timer cleanup
   - Update stats display every frame via `afterUpdate` event

### What Matter.js Does NOT Handle Automatically:

❌ Static friction thresholds
❌ Kinetic friction for applied forces
❌ Force unit conversions
❌ State transitions near zero velocity

### What You Must Implement:

✅ Manual static friction checks
✅ Explicit kinetic friction subtraction
✅ State machine for rest/moving transitions
✅ Velocity clamping to prevent oscillation

---

## Best Practices Learned

1. **Always display calculated values** - Show mass, forces, acceleration to verify physics
2. **Use refs for Matter.js objects** - Don't store them in React state
3. **Clean up timers** - Use `useEffect` cleanup functions
4. **Test edge cases** - Zero velocity, force reversal, high friction
5. **Start simple** - Build complexity incrementally (static → kinetic → applied forces)

---

## Resources for Future Reference

- Matter.js doesn't document force scaling well - experiment!
- `Body.applyForce(body, position, force)` is the key for custom physics
- `Events.on(engine, 'beforeUpdate')` for force application
- `Events.on(engine, 'afterUpdate')` for stats tracking
- Check `.mass`, `.velocity`, `.position` properties directly on bodies

---

*Created: 2025-11-26*
*Based on building three Matter.js physics simulations in React*
