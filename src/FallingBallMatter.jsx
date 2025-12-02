import React,{ useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import GraphDisplay from './GraphDisplay.jsx';

function FallingBallMatter() {
  const sceneRef = useRef(null);
  const engineRef = useRef(null);
  const runnerRef = useRef(null);
  const ballRef = useRef(null);
  const dataPointsRef = useRef([]);
  const startTimeRef = useRef(null);
  const [graphData, setGraphData] = useState([]);

  const [isPaused, setIsPaused] = useState(true);
  const [currentHeight, setCurrentHeight] = useState(0);
  const [currentVelocity, setCurrentVelocity] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);

  const [params, setParams] = useState({
    mass: 1.0,
    restitution: 0.8,
    airResistance: 0.01,
    initialVelocity: 0
  });

  useEffect(() => {
    const Engine = Matter.Engine;
    const Render = Matter.Render;
    const Runner = Matter.Runner;
    const Bodies = Matter.Bodies;
    const Composite = Matter.Composite;
    const Body = Matter.Body;
    const Events = Matter.Events;

    // Create engine with gravity
    const engine = Engine.create({
      gravity: { x: 0, y: 1 }
    });
    engineRef.current = engine;

    // Create renderer
    const render = Render.create({
      element: sceneRef.current,
      engine: engine,
      options: {
        width: 800,
        height: 600,
        wireframes: false,
        background: '#f8f9fa'
      }
    });

    // Derive radius from mass (assuming water density: 1000 kg/m³)
    // Volume = mass / density, for sphere: V = (4/3)πr³
    const radius = Math.cbrt((3 * params.mass) / (4 * Math.PI * 1000)) * 100;
    // Scale factor of 100 for screen visibility

    // Create ball
    const ball = Bodies.circle(400, 50, radius, {
      density: params.mass / (Math.PI * radius * radius),  // Adjust density to match mass
      restitution: params.restitution,
      friction: 0,
      frictionAir: params.airResistance,
      render: {
        fillStyle: '#FF5722',
        strokeStyle: '#E64A19',
        lineWidth: 2
      }
    });

    // Set initial velocity
    Body.setVelocity(ball, { x: 0, y: params.initialVelocity });
    ballRef.current = ball;

    // Create ground
    const ground = Bodies.rectangle(400, 580, 800, 40, {
      isStatic: true,
      restitution: params.restitution,
      friction: 0,
      render: { fillStyle: '#8B4513', strokeStyle: '#654321', lineWidth: 2 }
    });

    // Add to world
    Composite.add(engine.world, [ball, ground]);

    // Data collection on each update
    Events.on(engine, 'afterUpdate', function() {
      if (startTimeRef.current !== null && ballRef.current) {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const ballBody = ballRef.current;

        const height = 600 - ballBody.position.y;  // Invert Y (0 = ground)
        const velocity = -ballBody.velocity.y;      // Invert Y (positive = upward)

        // Store data point - create new array to avoid mutation issues
        const newDataPoint = {
          time: elapsed,
          position: height,
          velocity: velocity
        };
        dataPointsRef.current = [...dataPointsRef.current, newDataPoint];
        setGraphData(dataPointsRef.current);

        // Update current stats
        setCurrentHeight(height);
        setCurrentVelocity(velocity);
        setElapsedTime(elapsed);
      }
    });

    // Create runner
    const runner = Runner.create();
    runnerRef.current = runner;

    // Only start if not paused
    if (!isPaused) {
      Runner.run(runner, engine);
    }

    Render.run(render);

    // Cleanup
    return () => {
      Render.stop(render);
      Runner.stop(runner);
      Engine.clear(engine);
      render.canvas.remove();
    };
  }, [params]);  // Only re-run when params change, NOT isPaused

  const handleTogglePause = () => {
    if (isPaused) {
      // Starting - reset timer
      if (startTimeRef.current === null) {
        startTimeRef.current = Date.now();
      }
      Matter.Runner.run(runnerRef.current, engineRef.current);
    } else {
      // Pausing
      Matter.Runner.stop(runnerRef.current);
    }
    setIsPaused(!isPaused);
  };

  const handleReset = () => {
    dataPointsRef.current = [];
    setGraphData([]);
    startTimeRef.current = null;
    setCurrentHeight(0);
    setCurrentVelocity(0);
    setElapsedTime(0);
    setParams({ ...params });  // Triggers useEffect
    setIsPaused(true);
  };

  const exportToCSV = () => {
    if (dataPointsRef.current.length === 0) {
      alert('No data to export. Run the simulation first.');
      return;
    }

    // Create CSV content
    const headers = ['Time (s)', 'Height (pixels)', 'Velocity (pixels/s)'];
    const rows = dataPointsRef.current.map(d =>
      `${d.time.toFixed(4)},${d.position.toFixed(4)},${d.velocity.toFixed(4)}`
    );
    const csvContent = [headers.join(','), ...rows].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `falling-ball-matter-${Date.now()}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#333' }}>
        Falling Ball - Matter.js
      </h2>

      {/* Controls Panel */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '15px',
        marginBottom: '20px',
        padding: '15px',
        background: 'white',
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Mass (kg): {params.mass.toFixed(2)}
          </label>
          <input
            type="range"
            min="0.1"
            max="5"
            step="0.1"
            value={params.mass}
            onChange={(e) => setParams({...params, mass: parseFloat(e.target.value)})}
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Restitution (0-1): {params.restitution.toFixed(2)}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={params.restitution}
            onChange={(e) => setParams({...params, restitution: parseFloat(e.target.value)})}
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Air Resistance: {params.airResistance.toFixed(3)}
          </label>
          <input
            type="range"
            min="0"
            max="0.1"
            step="0.001"
            value={params.airResistance}
            onChange={(e) => setParams({...params, airResistance: parseFloat(e.target.value)})}
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Initial Velocity (downward): {params.initialVelocity.toFixed(1)}
          </label>
          <input
            type="range"
            min="0"
            max="20"
            step="0.5"
            value={params.initialVelocity}
            onChange={(e) => setParams({...params, initialVelocity: parseFloat(e.target.value)})}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {/* Buttons */}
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
            cursor: 'pointer',
            marginRight: '10px'
          }}
        >
          🔄 Reset
        </button>

        <button
          onClick={exportToCSV}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            background: '#9C27B0',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          📊 Export CSV
        </button>
      </div>

      {/* Canvas */}
      <div ref={sceneRef} style={{
        display: 'flex',
        justifyContent: 'center',
        marginBottom: '20px'
      }} />

      {/* Stats Display */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '10px',
        marginBottom: '20px',
        padding: '15px',
        background: 'white',
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        <div><strong>Height:</strong> {currentHeight.toFixed(1)} px</div>
        <div><strong>Velocity:</strong> {currentVelocity.toFixed(1)} px/s</div>
        <div><strong>Time:</strong> {elapsedTime.toFixed(2)} s</div>
        <div><strong>Data Points:</strong> {dataPointsRef.current.length}</div>
      </div>

      {/* Graph */}
      <GraphDisplay
        data={graphData}
        title="Height vs. Time"
        xLabel="Time (s)"
        yLabel="Height (pixels)"
        yDomain={[0, 600]}
      />
    </div>
  );
}

export default FallingBallMatter;
