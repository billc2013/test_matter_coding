import React, { useEffect, useRef, useState, useCallback } from 'react';
import planck from 'planck';

// Tab 1: Momentum Conservation Simulation using Planck.js (zero gravity, no friction)
function PlanckMomentumSimulation() {
  const sceneRef = useRef(null);
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const box1Ref = useRef(null);
  const box2Ref = useRef(null);
  const animationIdRef = useRef(null);
  const initialMomentumRef = useRef(0);

  const [isPaused, setIsPaused] = useState(true);
  const [stats, setStats] = useState({
    box1: { velocity: 0, momentum: 0 },
    box2: { velocity: 0, momentum: 0 },
    totalMomentum: 0,
    initialMomentum: 0
  });

  const [params, setParams] = useState({
    mass1: 1,
    mass2: 2,
    vel1: 5,
    vel2: -3
  });

  // Render function (called after physics step)
  const renderWorld = useCallback(() => {
    const world = worldRef.current;
    const canvas = canvasRef.current;
    if (!world || !canvas) return;

    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);

    // Iterate through all bodies
    for (let body = world.getBodyList(); body; body = body.getNext()) {
      const pos = body.getPosition();
      const angle = body.getAngle();

      context.save();
      context.translate(pos.x, pos.y);
      context.rotate(angle);

      // Draw each fixture
      for (let fixture = body.getFixtureList(); fixture; fixture = fixture.getNext()) {
        const shape = fixture.getShape();

        if (shape.getType() === 'polygon') {
          const vertices = shape.m_vertices;

          context.beginPath();
          context.moveTo(vertices[0].x, vertices[0].y);
          for (let i = 1; i < vertices.length; i++) {
            context.lineTo(vertices[i].x, vertices[i].y);
          }
          context.closePath();

          // Apply render properties stored on body
          const render = body.render || {};
          context.fillStyle = render.fillStyle || '#888';
          context.strokeStyle = render.strokeStyle || '#000';
          context.lineWidth = render.lineWidth || 1;

          context.fill();
          context.stroke();
        }
      }

      context.restore();
    }
  }, []);

  // Update stats from world (replaces Events.on('afterUpdate'))
  const updateStats = useCallback(() => {
    const box1 = box1Ref.current;
    const box2 = box2Ref.current;
    if (!box1 || !box2) return;

    const m1 = box1.getMass();
    const m2 = box2.getMass();
    const v1 = box1.getLinearVelocity().x;
    const v2 = box2.getLinearVelocity().x;
    const p1 = m1 * v1;
    const p2 = m2 * v2;
    const total = p1 + p2;

    setStats({
      box1: { mass: m1, velocity: v1, momentum: p1 },
      box2: { mass: m2, velocity: v2, momentum: p2 },
      totalMomentum: total,
      initialMomentum: initialMomentumRef.current
    });
  }, []);

  // Physics step function
  const step = useCallback(() => {
    const world = worldRef.current;
    if (!world) return;

    // Step physics (timeStep, velocityIterations, positionIterations)
    world.step(1/60, 10, 10);
    world.clearForces(); // Must call after each step

    // Update stats
    updateStats();

    // Render to canvas
    renderWorld();

    // Continue loop
    animationIdRef.current = requestAnimationFrame(step);
  }, [updateStats, renderWorld]);

  useEffect(() => {
    const { Vec2, World, Box } = planck;

    // Create world with zero gravity
    const world = World(Vec2(0, 0));
    worldRef.current = world;

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 400;
    canvas.style.background = '#f8f9fa';
    canvasRef.current = canvas;
    sceneRef.current.appendChild(canvas);

    // Create static walls
    // PLANCK.JS NOTE: Box() takes half-widths, not full dimensions
    const createWall = (x, y, w, h) => {
      const wall = world.createBody({
        type: 'static',
        position: Vec2(x, y)
      });
      wall.createFixture({
        shape: Box(w/2, h/2), // Half-widths!
        friction: 0,
        restitution: 1.0
      });
      wall.render = { fillStyle: '#333' };
      return wall;
    };

    createWall(400, 10, 800, 20);   // top
    createWall(400, 390, 800, 20);  // bottom
    createWall(10, 200, 20, 400);   // left
    createWall(790, 200, 20, 400);  // right

    // Calculate dimensions from mass using density (same as Matter.js)
    const DENSITY = 0.001;
    const MIN_HEIGHT = 20;
    const MAX_HEIGHT = 150;

    const calculateDimensions = (mass) => {
      const height = Math.sqrt(mass / (2 * DENSITY));
      const constrainedHeight = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, height));
      return {
        width: 2 * constrainedHeight,
        height: constrainedHeight
      };
    };

    const box1Dims = calculateDimensions(params.mass1);
    const box2Dims = calculateDimensions(params.mass2);

    // Create box 1 (blue)
    const box1 = world.createBody({
      type: 'dynamic',
      position: Vec2(200, 200),
      fixedRotation: true,      // Prevents rotation (like inertia: Infinity)
      linearDamping: 0,          // No air resistance
      angularDamping: 0
    });

    box1.createFixture({
      shape: Box(box1Dims.width/2, box1Dims.height/2), // Half-widths!
      density: DENSITY,
      restitution: 1.0,
      friction: 0
    });

    box1.render = {
      fillStyle: '#2196F3',
      strokeStyle: '#1976D2',
      lineWidth: 3
    };

    box1.setLinearVelocity(Vec2(params.vel1, 0));
    box1Ref.current = box1;

    // Create box 2 (red)
    const box2 = world.createBody({
      type: 'dynamic',
      position: Vec2(600, 200),
      fixedRotation: true,
      linearDamping: 0,
      angularDamping: 0
    });

    box2.createFixture({
      shape: Box(box2Dims.width/2, box2Dims.height/2), // Half-widths!
      density: DENSITY,
      restitution: 1.0,
      friction: 0
    });

    box2.render = {
      fillStyle: '#f44336',
      strokeStyle: '#d32f2f',
      lineWidth: 3
    };

    box2.setLinearVelocity(Vec2(params.vel2, 0));
    box2Ref.current = box2;

    // Calculate initial momentum
    const initialMomentum = (box1.getMass() * params.vel1) + (box2.getMass() * params.vel2);
    initialMomentumRef.current = initialMomentum;

    // Initial render
    renderWorld();

    // Only start loop if not paused
    if (!isPaused) {
      animationIdRef.current = requestAnimationFrame(step);
    }

    // Cleanup
    return () => {
      // Stop animation
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }

      // Destroy all bodies
      if (world) {
        for (let body = world.getBodyList(); body; ) {
          const next = body.getNext();
          world.destroyBody(body);
          body = next;
        }
      }

      // Remove canvas
      if (canvas) {
        canvas.remove();
      }
    };
  }, [params]);  // FIXED: Removed isPaused, step, renderWorld to prevent world reset on pause

  const handleTogglePause = () => {
    if (isPaused) {
      // Resume
      animationIdRef.current = requestAnimationFrame(step);
    } else {
      // Pause
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    }
    setIsPaused(!isPaused);
  };

  const handleReset = () => {
    setParams({ ...params });
    setIsPaused(true);
  };

  const momentumError = Math.abs(stats.totalMomentum - stats.initialMomentum);
  const isConserved = momentumError < 0.01;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#333' }}>
        Conservation of Momentum - Planck.js
      </h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px',
        marginBottom: '20px',
        padding: '15px',
        background: 'white',
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div style={{ border: '2px solid #2196F3', borderRadius: '5px', padding: '10px' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#2196F3' }}>Box 1 (Blue)</h3>
          <label style={{ display: 'block', marginBottom: '8px' }}>
            Mass:
            <input
              type="number"
              value={params.mass1}
              onChange={(e) => setParams({...params, mass1: parseFloat(e.target.value)})}
              step="0.1"
              min="0.1"
              style={{ marginLeft: '10px', padding: '5px', width: '80px' }}
            />
            kg
          </label>
          <label style={{ display: 'block' }}>
            Velocity:
            <input
              type="number"
              value={params.vel1}
              onChange={(e) => setParams({...params, vel1: parseFloat(e.target.value)})}
              step="0.5"
              style={{ marginLeft: '10px', padding: '5px', width: '80px' }}
            />
            m/s
          </label>
        </div>

        <div style={{ border: '2px solid #f44336', borderRadius: '5px', padding: '10px' }}>
          <h3 style={{ margin: '0 0 10px 0', color: '#f44336' }}>Box 2 (Red)</h3>
          <label style={{ display: 'block', marginBottom: '8px' }}>
            Mass:
            <input
              type="number"
              value={params.mass2}
              onChange={(e) => setParams({...params, mass2: parseFloat(e.target.value)})}
              step="0.1"
              min="0.1"
              style={{ marginLeft: '10px', padding: '5px', width: '80px' }}
            />
            kg
          </label>
          <label style={{ display: 'block' }}>
            Velocity:
            <input
              type="number"
              value={params.vel2}
              onChange={(e) => setParams({...params, vel2: parseFloat(e.target.value)})}
              step="0.5"
              style={{ marginLeft: '10px', padding: '5px', width: '80px' }}
            />
            m/s
          </label>
        </div>
      </div>

      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <button
          onClick={handleTogglePause}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            background: isPaused ? '#FF9800' : '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            marginRight: '10px'
          }}
        >
          {isPaused ? '▶ Play' : '⏸ Pause'}
        </button>

        <button
          onClick={handleReset}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            background: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Reset Simulation
        </button>
      </div>

      <div ref={sceneRef} style={{
        display: 'flex',
        justifyContent: 'center',
        marginBottom: '20px'
      }} />

      <div style={{
        padding: '15px',
        background: 'white',
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        <div style={{ marginBottom: '10px' }}>
          <strong style={{ color: '#2196F3' }}>Box 1:</strong> v = {stats.box1.velocity.toFixed(2)} m/s,
          p = {stats.box1.momentum.toFixed(2)} kg·m/s
        </div>
        <div style={{ marginBottom: '10px' }}>
          <strong style={{ color: '#f44336' }}>Box 2:</strong> v = {stats.box2.velocity.toFixed(2)} m/s,
          p = {stats.box2.momentum.toFixed(2)} kg·m/s
        </div>
        <div style={{
          marginTop: '15px',
          paddingTop: '15px',
          borderTop: '2px solid #ddd',
          fontSize: '16px'
        }}>
          <div><strong>Initial Total Momentum:</strong> {stats.initialMomentum.toFixed(2)} kg·m/s</div>
          <div><strong>Current Total Momentum:</strong> {stats.totalMomentum.toFixed(2)} kg·m/s</div>
          <div style={{
            marginTop: '10px',
            padding: '10px',
            background: isConserved ? '#c8e6c9' : '#ffcdd2',
            borderRadius: '4px',
            fontWeight: 'bold'
          }}>
            {isConserved ? '✓ Momentum Conserved!' : `⚠ Error: ${momentumError.toFixed(4)} kg·m/s`}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlanckMomentumSimulation;
