import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';

export default function App() {
  const sceneRef = useRef(null);
  const engineRef = useRef(null);
  const runnerRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const [stats, setStats] = useState({
    box1: { mass: 0, velocity: 0, momentum: 0 },
    box2: { mass: 0, velocity: 0, momentum: 0 },
    totalMomentum: 0,
    initialMomentum: 0
  });
  
  const [params, setParams] = useState({
    mass1: 1,
    mass2: 2,
    vel1: 5,
    vel2: -3
  });

  useEffect(() => {
    const Engine = Matter.Engine;
    const Render = Matter.Render;
    const Runner = Matter.Runner;
    const Bodies = Matter.Bodies;
    const Composite = Matter.Composite;
    const Body = Matter.Body;
    const Events = Matter.Events;

    // Create engine
    const engine = Engine.create({
      gravity: { x: 0, y: 0 }
    });
    engineRef.current = engine;

    // Create renderer
    const render = Render.create({
      element: sceneRef.current,
      engine: engine,
      options: {
        width: 800,
        height: 400,
        wireframes: false,
        background: '#f8f9fa'
      }
    });

    // Create walls
    const wallOptions = {
      isStatic: true,
      restitution: 1.0,
      friction: 0,
      frictionStatic: 0,
      render: { fillStyle: '#333' }
    };

    const walls = [
      Bodies.rectangle(400, 10, 800, 20, wallOptions),
      Bodies.rectangle(400, 390, 800, 20, wallOptions),
      Bodies.rectangle(10, 200, 20, 400, wallOptions),
      Bodies.rectangle(790, 200, 20, 400, wallOptions)
    ];

    // Create boxes
    const box1 = Bodies.rectangle(200, 200, 50, 50, {
      mass: params.mass1,
      restitution: 1.0,
      friction: 0,
      frictionAir: 0,
      frictionStatic: 0,
      inertia: Infinity,
      render: {
        fillStyle: '#2196F3',
        strokeStyle: '#1976D2',
        lineWidth: 3
      }
    });

    const box2 = Bodies.rectangle(600, 200, 50, 50, {
      mass: params.mass2,
      restitution: 1.0,
      friction: 0,
      frictionAir: 0,
      frictionStatic: 0,
      inertia: Infinity,
      render: {
        fillStyle: '#f44336',
        strokeStyle: '#d32f2f',
        lineWidth: 3
      }
    });

    Body.setVelocity(box1, { x: params.vel1, y: 0 });
    Body.setVelocity(box2, { x: params.vel2, y: 0 });

    // Calculate initial momentum
    const initialMomentum = (params.mass1 * params.vel1) + (params.mass2 * params.vel2);

    // Add all to world
    Composite.add(engine.world, [...walls, box1, box2]);

    // Update stats on each frame
    Events.on(engine, 'afterUpdate', function() {
      const m1 = box1.mass;
      const m2 = box2.mass;
      const v1 = box1.velocity.x;
      const v2 = box2.velocity.x;
      const p1 = m1 * v1;
      const p2 = m2 * v2;
      const total = p1 + p2;

      setStats({
        box1: { mass: m1, velocity: v1, momentum: p1 },
        box2: { mass: m2, velocity: v2, momentum: p2 },
        totalMomentum: total,
        initialMomentum: initialMomentum
      });
    });

    // Run engine and renderer
    const runner = Runner.create();
    runnerRef.current = runner;
    Runner.run(runner, engine);
    Render.run(render);

    // Cleanup
    return () => {
      Render.stop(render);
      Runner.stop(runner);
      Engine.clear(engine);
      render.canvas.remove();
    };
  }, [params]);

  const handleTogglePause = () => {
    if (isPaused) {
      // Resume
      Runner.run(runnerRef.current, engineRef.current);
    } else {
      // Pause
      Runner.stop(runnerRef.current);
    }
    setIsPaused(!isPaused);
  };

  const handleReset = () => {
    setIsPaused(false);
    setParams({ ...params });
  };

  const momentumError = Math.abs(stats.totalMomentum - stats.initialMomentum);
  const isConserved = momentumError < 0.01;

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#333' }}>
        Conservation of Momentum - Matter.js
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
          🔄 Reset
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