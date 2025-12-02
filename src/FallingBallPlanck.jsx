import React, { useEffect, useRef, useState, useCallback } from 'react';
import planck from 'planck';
import GraphDisplay from './GraphDisplay.jsx';

function FallingBallPlanck() {
  const sceneRef = useRef(null);
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const ballRef = useRef(null);
  const animationIdRef = useRef(null);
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

  // Planck uses real-world units: 1 unit = 1 meter
  const SCALE = 100;  // 100 pixels per meter for rendering
  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 600;
  const WORLD_HEIGHT = CANVAS_HEIGHT / SCALE;  // 6 meters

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
      context.translate(pos.x * SCALE, pos.y * SCALE);
      context.rotate(angle);

      // Draw each fixture
      for (let fixture = body.getFixtureList(); fixture; fixture = fixture.getNext()) {
        const shape = fixture.getShape();
        const type = shape.getType();

        if (type === 'circle') {
          // Draw circle
          const radius = shape.getRadius();
          context.beginPath();
          context.arc(0, 0, radius * SCALE, 0, 2 * Math.PI);

          const render = body.render || {};
          context.fillStyle = render.fillStyle || '#888';
          context.strokeStyle = render.strokeStyle || '#000';
          context.lineWidth = render.lineWidth || 1;

          context.fill();
          context.stroke();
        } else if (type === 'polygon') {
          // Draw polygon (for ground)
          const vertices = shape.m_vertices;

          context.beginPath();
          context.moveTo(vertices[0].x * SCALE, vertices[0].y * SCALE);
          for (let i = 1; i < vertices.length; i++) {
            context.lineTo(vertices[i].x * SCALE, vertices[i].y * SCALE);
          }
          context.closePath();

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
  }, [SCALE]);

  // Physics step function
  const step = useCallback(() => {
    const world = worldRef.current;
    const ball = ballRef.current;
    if (!world || !ball) return;

    // Step physics (1/60s time step, 10 velocity iterations, 10 position iterations)
    world.step(1/60, 10, 10);
    world.clearForces();

    // Collect data if running
    if (startTimeRef.current !== null) {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const pos = ball.getPosition();
      const vel = ball.getLinearVelocity();

      // Height in meters (0 = ground, up is positive)
      const height = WORLD_HEIGHT - pos.y - 0.2;  // 0.2 is half ground height
      const velocity = -vel.y;  // Invert (positive = upward)

      // Store data point - create new array to avoid mutation issues
      const newDataPoint = {
        time: elapsed,
        position: height,
        velocity: velocity
      };
      dataPointsRef.current = [...dataPointsRef.current, newDataPoint];
      setGraphData(dataPointsRef.current);

      setCurrentHeight(height);
      setCurrentVelocity(velocity);
      setElapsedTime(elapsed);
    }

    // Render
    renderWorld();

    // Continue loop
    animationIdRef.current = requestAnimationFrame(step);
  }, [renderWorld, WORLD_HEIGHT]);

  useEffect(() => {
    const { Vec2, World, Circle, Box } = planck;

    // Create world with Earth gravity (10 m/s² ≈ 9.8)
    const world = World(Vec2(0, 10));
    worldRef.current = world;

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    canvas.style.background = '#f8f9fa';
    canvasRef.current = canvas;
    sceneRef.current.appendChild(canvas);

    // Derive radius from mass (assuming water density: 1000 kg/m³)
    // For sphere: V = (4/3)πr³, mass = density × V
    const radius = Math.cbrt((3 * params.mass) / (4 * Math.PI * 1000));
    // This gives radius in meters (e.g., 1kg ≈ 0.062m = 6.2cm)

    // Create ball
    const ball = world.createBody({
      type: 'dynamic',
      position: Vec2(CANVAS_WIDTH / SCALE / 2, 0.5),  // Center horizontally, 0.5m from top
      linearDamping: params.airResistance,
      angularDamping: 0,
      fixedRotation: true
    });

    // For 2D circle physics, we need mass per unit area (density in kg/m²)
    // If we want a specific mass, we need density = mass / area
    // For circle: area = πr²
    const area = Math.PI * radius * radius;
    const density2D = params.mass / area;

    ball.createFixture({
      shape: Circle(radius),  // Circle takes radius directly (not half-width)
      density: density2D,
      restitution: params.restitution,
      friction: 0
    });

    ball.render = {
      fillStyle: '#FF5722',
      strokeStyle: '#E64A19',
      lineWidth: 2
    };

    ball.setLinearVelocity(Vec2(0, params.initialVelocity));
    ballRef.current = ball;

    // Create ground
    const ground = world.createBody({
      type: 'static',
      position: Vec2(CANVAS_WIDTH / SCALE / 2, WORLD_HEIGHT - 0.2)  // Near bottom
    });

    ground.createFixture({
      shape: Box(CANVAS_WIDTH / SCALE / 2, 0.2),  // Half-widths!
      restitution: params.restitution,
      friction: 0
    });

    ground.render = {
      fillStyle: '#8B4513',
      strokeStyle: '#654321',
      lineWidth: 2
    };

    // Initial render
    renderWorld();

    // Cleanup
    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }

      if (world) {
        for (let body = world.getBodyList(); body; ) {
          const next = body.getNext();
          world.destroyBody(body);
          body = next;
        }
      }

      if (canvas) {
        canvas.remove();
      }
    };
  }, [params, SCALE, CANVAS_WIDTH, CANVAS_HEIGHT, WORLD_HEIGHT, renderWorld]);  // Only params triggers full reset

  const handleTogglePause = () => {
    if (isPaused) {
      // Starting - reset timer if first time
      if (startTimeRef.current === null) {
        startTimeRef.current = Date.now();
      }
      animationIdRef.current = requestAnimationFrame(step);
    } else {
      // Pausing
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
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
    setParams({ ...params });
    setIsPaused(true);
  };

  const exportToCSV = () => {
    if (dataPointsRef.current.length === 0) {
      alert('No data to export. Run the simulation first.');
      return;
    }

    // Create CSV content
    const headers = ['Time (s)', 'Height (m)', 'Velocity (m/s)'];
    const rows = dataPointsRef.current.map(d =>
      `${d.time.toFixed(4)},${d.position.toFixed(4)},${d.velocity.toFixed(4)}`
    );
    const csvContent = [headers.join(','), ...rows].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `falling-ball-planck-${Date.now()}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#333' }}>
        Falling Ball - Planck.js (Real-World Units)
      </h2>
      <p style={{ textAlign: 'center', color: '#666', fontSize: '14px' }}>
        Using MKS units: 1 unit = 1 meter, gravity = 10 m/s²
      </p>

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
            Initial Velocity (m/s): {params.initialVelocity.toFixed(1)}
          </label>
          <input
            type="range"
            min="0"
            max="10"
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
        <div><strong>Height:</strong> {currentHeight.toFixed(3)} m</div>
        <div><strong>Velocity:</strong> {currentVelocity.toFixed(2)} m/s</div>
        <div><strong>Time:</strong> {elapsedTime.toFixed(2)} s</div>
        <div><strong>Data Points:</strong> {dataPointsRef.current.length}</div>
      </div>

      {/* Graph */}
      <GraphDisplay
        data={graphData}
        title="Height vs. Time"
        xLabel="Time (s)"
        yLabel="Height (meters)"
        yDomain={[0, 6]}
      />
    </div>
  );
}

export default FallingBallPlanck;
