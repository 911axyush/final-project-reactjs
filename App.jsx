import React, { useState, useEffect, useRef } from "react";
import ToolbarActionStrip from "./components/ToolbarActionStrip";
import PhysicsParameterForm from "./components/PhysicsParameterForm";
import GraphicsViewportCanvas from "./components/GraphicsViewportCanvas";
import PhysicsTelemetryHUD from "./components/PhysicsTelemetryHUD";
import AcademicGuide from "./components/AcademicGuide";
import {
  resolveBumperCollision,
  resolveWallCollision,
  resolveFlipperCollision,
} from "./physics";

// Simple initial map layouts (just basic elements)
const DEFAULT_BUMPERS = [
  { x: 240, y: 130, r: 20, isActive: true },  // Middle top active bumper
  { x: 160, y: 200, r: 20, isActive: true },  // Left active bumper
  { x: 320, y: 200, r: 20, isActive: true },  // Right active bumper
  { x: 240, y: 280, r: 25, isActive: false }, // Center static bumper
];

const DEFAULT_WALLS = [
  // Border boundaries (keeping ball inside screen)
  { x1: 5, y1: 5, x2: 475, y2: 5 },
  { x1: 5, y1: 5, x2: 5, y2: 575 },
  { x1: 475, y1: 5, x2: 475, y2: 575 },

  // Slanted guides leading towards flippers
  { x1: 5, y1: 380, x2: 120, y2: 440 },
  { x1: 475, y1: 380, x2: 360, y2: 440 },
];

export default function App() {
  // Slider states for physics values
  const [gravity, setGravity] = useState(350);
  const [friction, setFriction] = useState(0.02);
  const [elasticity, setElasticity] = useState(0.8);

  // Bumpers and walls lists
  const [bumpers, setBumpers] = useState(DEFAULT_BUMPERS);
  const [walls, setWalls] = useState(DEFAULT_WALLS);

  // Active placement tool
  const [activeTool, setActiveTool] = useState("bumper-active");
  
  // Game scores
  const [score, setScore] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [logs, setLogs] = useState([]);

  // Telemetry HUD readouts
  const [telemetry, setTelemetry] = useState({
    x: 240,
    y: 150,
    vx: 0,
    vy: 0,
  });

  // Ball ref: coordinates and velocity (stored in ref so 60fps physics is lag-free)
  // Ball radius is set to 18px (Bigger ball as requested!)
  const ballRef = useRef({
    x: 240,
    y: 150,
    vx: 0,
    vy: 0,
    r: 18,
  });

  // Flippers positions and dimensions
  const leftFlipperRef = useRef({
    x: 130,
    y: 490,
    length: 80,
    angle: 0.3, // rest angle (tilted down)
    angularVelocity: 0,
    isLeft: true,
  });

  const rightFlipperRef = useRef({
    x: 350,
    y: 490,
    length: 80,
    angle: Math.PI - 0.3, // rest angle (tilted down)
    angularVelocity: 0,
    isLeft: false,
  });

  // Record keyboard keystrokes
  const keysPressedRef = useRef({
    KeyA: false,
    KeyD: false,
    ArrowLeft: false,
    ArrowRight: false,
  });

  // Record collision points to show orange arrows
  const diagnosticMarkersRef = useRef([]);

  // Log function
  const addLog = (text) => {
    const time = new Date().toTimeString().split(" ")[0];
    setLogs((prev) => [{ timestamp: time, text }, ...prev].slice(0, 10));
  };

  // Keyboard handlers
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code in keysPressedRef.current) {
        keysPressedRef.current[e.code] = true;
      }
    };
    const onKeyUp = (e) => {
      if (e.code in keysPressedRef.current) {
        keysPressedRef.current[e.code] = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Frame simulation loop
  useEffect(() => {
    let animId;
    let lastTime = performance.now();
    let counter = 0;

    const gameLoop = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const ball = ballRef.current;
      const leftFlipper = leftFlipperRef.current;
      const rightFlipper = rightFlipperRef.current;

      // 1. Move Flippers when buttons A/D or Arrow keys are pressed
      const leftPressed = keysPressedRef.current.KeyA || keysPressedRef.current.ArrowLeft;
      if (leftPressed) {
        leftFlipper.angularVelocity = -22; // Swing up CCW
        leftFlipper.angle = Math.max(-0.6, leftFlipper.angle + leftFlipper.angularVelocity * dt);
        if (leftFlipper.angle === -0.6) leftFlipper.angularVelocity = 0;
      } else {
        leftFlipper.angularVelocity = 12; // Return down CW
        leftFlipper.angle = Math.min(0.3, leftFlipper.angle + leftFlipper.angularVelocity * dt);
        if (leftFlipper.angle === 0.3) leftFlipper.angularVelocity = 0;
      }

      const rightPressed = keysPressedRef.current.KeyD || keysPressedRef.current.ArrowRight;
      if (rightPressed) {
        rightFlipper.angularVelocity = 22; // Swing up CW
        rightFlipper.angle = Math.min(Math.PI + 0.6, rightFlipper.angle + rightFlipper.angularVelocity * dt);
        if (rightFlipper.angle === Math.PI + 0.6) rightFlipper.angularVelocity = 0;
      } else {
        rightFlipper.angularVelocity = -12; // Return down CCW
        rightFlipper.angle = Math.max(Math.PI - 0.3, rightFlipper.angle + rightFlipper.angularVelocity * dt);
        if (rightFlipper.angle === Math.PI - 0.3) rightFlipper.angularVelocity = 0;
      }

      // 2. Add gravity forces and apply friction drag
      ball.vy += gravity * dt;
      ball.vx *= (1 - friction);
      ball.vy *= (1 - friction);

      // Simple speed limit to keep code stable
      const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
      if (speed > 1000) {
        ball.vx = (ball.vx / speed) * 1000;
        ball.vy = (ball.vy / speed) * 1000;
      }

      // Update position coordinates
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // 3. Check and handle collisions
      let hitNormal = null;
      let points = 0;
      let hasSolenoidHit = false;

      // Check Bumpers
      bumpers.forEach((bumper) => {
        const res = resolveBumperCollision(ball, bumper, elasticity);
        if (res.collided) {
          ball.x = res.x || ball.x;
          ball.y = res.y || ball.y;
          hitNormal = { x: ball.x, y: ball.y, nx: res.normalX, ny: res.normalY };
          points += res.scorePoints;
          if (bumper.isActive) {
            hasSolenoidHit = true;
            bumper.flashTicks = 8;
          }
        }
      });

      // Check Obstacle Walls
      walls.forEach((wall) => {
        const res = resolveWallCollision(ball, wall, elasticity);
        if (res.collided) {
          ball.x = res.x || ball.x;
          ball.y = res.y || ball.y;
          hitNormal = { x: ball.x, y: ball.y, nx: res.normalX, ny: res.normalY };
        }
      });

      // Check Left Flipper
      const leftCol = resolveFlipperCollision(ball, leftFlipper, elasticity);
      if (leftCol.collided) {
        ball.x = leftCol.x || ball.x;
        ball.y = leftCol.y || ball.y;
        hitNormal = { x: ball.x, y: ball.y, nx: leftCol.normalX, ny: leftCol.normalY };
        points += leftCol.scorePoints;
        if (Math.abs(leftFlipper.angularVelocity) > 0.1) {
          hasSolenoidHit = true;
        }
      }

      // Check Right Flipper
      const rightCol = resolveFlipperCollision(ball, rightFlipper, elasticity);
      if (rightCol.collided) {
        ball.x = rightCol.x || ball.x;
        ball.y = rightCol.y || ball.y;
        hitNormal = { x: ball.x, y: ball.y, nx: rightCol.normalX, ny: rightCol.normalY };
        points += rightCol.scorePoints;
        if (Math.abs(rightFlipper.angularVelocity) > 0.1) {
          hasSolenoidHit = true;
        }
      }

      // Border limits (fallback check)
      const r = ball.r;
      if (ball.y < r) {
        ball.y = r;
        ball.vy = -ball.vy * elasticity;
        hitNormal = { x: ball.x, y: r, nx: 0, ny: 1 };
      }
      if (ball.x < r) {
        ball.x = r;
        ball.vx = -ball.vx * elasticity;
        hitNormal = { x: r, y: ball.y, nx: 1, ny: 0 };
      }
      if (ball.x > 480 - r) {
        ball.x = 480 - r;
        ball.vx = -ball.vx * elasticity;
        hitNormal = { x: 480 - r, y: ball.y, nx: -1, ny: 0 };
      }

      // Ball falls into bottom drain -> Spawns randomly at top!
      if (ball.y > 580) {
        ball.x = 80 + Math.random() * 320; // Random X spawn
        ball.y = 80 + Math.random() * 70;   // Random Y spawn
        ball.vx = Math.random() * 200 - 100;
        ball.vy = 50;
        setMultiplier(1);
        addLog(`Drained! Respawn at (${Math.round(ball.x)}, ${Math.round(ball.y)})`);
      }

      // Record normal indicators
      if (hitNormal) {
        diagnosticMarkersRef.current.push({
          x: hitNormal.x,
          y: hitNormal.y,
          nx: hitNormal.nx,
          ny: hitNormal.ny,
          life: 25,
        });
      }

      // Update Score
      if (points > 0) {
        if (hasSolenoidHit) {
          setScore((s) => s + points * multiplier);
          setMultiplier((m) => m + 1);
          addLog(`Bumper Bounce! +${points * multiplier} pts (Mult x${multiplier + 1})`);
        } else {
          setScore((s) => s + points * multiplier);
          addLog(`Wall Bounce! +${points * multiplier} pts`);
        }
      }

      // Update UI Telemetry every 6 frames
      counter++;
      if (counter % 6 === 0) {
        setTelemetry({
          x: ball.x,
          y: ball.y,
          vx: ball.vx,
          vy: ball.vy,
        });
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [gravity, friction, elasticity, bumpers, walls, multiplier]);

  // Actions
  const handleLaunchBall = () => {
    const ball = ballRef.current;
    // Spawns randomly at top as requested!
    ball.x = 80 + Math.random() * 320;
    ball.y = 80 + Math.random() * 70;
    ball.vx = Math.random() * 200 - 100;
    ball.vy = 120;
    setScore(0);
    setMultiplier(1);
    addLog(`Random spawn at (${Math.round(ball.x)}, ${Math.round(ball.y)})`);
  };

  const handleInitPool = () => {
    setBumpers(DEFAULT_BUMPERS);
    setWalls(DEFAULT_WALLS);
    addLog("Default map loaded.");
  };

  const handleResetPresets = () => {
    setGravity(350);
    setFriction(0.02);
    setElasticity(0.8);
    addLog("Physics parameters reset.");
  };

  const handleClearObstacles = () => {
    // Keep borders so ball doesn't fall out sideways
    const borders = DEFAULT_WALLS.filter(
      (w) =>
        (w.x1 === 5 && w.y1 === 5 && w.x2 === 475 && w.y2 === 5) ||
        (w.x1 === 5 && w.y1 === 5 && w.x2 === 5 && w.y2 === 575) ||
        (w.x1 === 475 && w.y1 === 5 && w.x2 === 475 && w.y2 === 575)
    );
    setWalls(borders);
    setBumpers([]);
    addLog("Custom obstacles cleared.");
  };

  const handleAddBumper = (newBumper) => {
    setBumpers((prev) => [...prev, newBumper]);
    addLog(`Added bumper at (${newBumper.x}, ${newBumper.y})`);
  };

  const handleAddWall = (newWall) => {
    setWalls((prev) => [...prev, newWall]);
    addLog(`Added wall from (${newWall.x1}, ${newWall.y1}) to (${newWall.x2}, ${newWall.y2})`);
  };

  const handleExportLayout = () => {
    const data = JSON.stringify({ bumpers, walls }, null, 2);
    navigator.clipboard.writeText(data).then(
      () => {
        addLog("Map coordinates copied!");
        alert("Board vectors copied!");
      },
      () => addLog("Clipboard export failed.")
    );
  };

  return (
    <div className="app-wrapper">
      {/* Header */}
      <header className="app-header">
        <div>
          <h1 className="app-title">PINBALL PHYSICS WORKBENCH</h1>
          <div className="app-controls-note">ITM Skills University Case Study</div>
        </div>
        <div style={{ color: "#d32f2f", fontWeight: "bold" }}>
          [ Keyboard Controls: A = Left Flipper | D = Right Flipper ]
        </div>
      </header>

      {/* Grid Dashboard */}
      <div className="main-layout">
        {/* Playable Canvas */}
        <GraphicsViewportCanvas
          ballRef={ballRef}
          bumpers={bumpers}
          walls={walls}
          leftFlipper={leftFlipperRef.current}
          rightFlipper={rightFlipperRef.current}
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          onAddBumper={handleAddBumper}
          onAddWall={handleAddWall}
          diagnosticMarkersRef={diagnosticMarkersRef}
        />

        {/* Sidebar Controls */}
        <aside className="sidebar-section">
          {/* Controls button strip */}
          <ToolbarActionStrip
            onInitPool={handleInitPool}
            onClearObstacles={handleClearObstacles}
            onLaunchBall={handleLaunchBall}
            onResetPresets={handleResetPresets}
          />

          {/* Form coefficients */}
          <PhysicsParameterForm
            gravity={gravity}
            setGravity={setGravity}
            friction={friction}
            setFriction={setFriction}
            elasticity={elasticity}
            setElasticity={setElasticity}
          />

          {/* Short Guide */}
          <div style={{ flex: 1, borderTop: "1px solid #cbd5e0", paddingTop: "10px" }}>
            <div className="section-title">Help Guide</div>
            <p style={{ color: "#4a5568", margin: "4px 0" }}>
              1. Click <span className="badge">Launch Ball</span> to spawn at a random position.
            </p>
            <p style={{ color: "#4a5568", margin: "4px 0" }}>
              2. Swing flippers with <span className="badge">A</span> and <span className="badge">D</span>.
            </p>
            <p style={{ color: "#4a5568", margin: "4px 0" }}>
              3. Choose a tool above the screen and click inside the board to draw obstacles.
            </p>
          </div>
        </aside>
      </div>

      {/* Bottom telemetry readouts */}
      <PhysicsTelemetryHUD
        telemetry={telemetry}
        score={score}
        multiplier={multiplier}
        logs={logs}
        onExportLayout={handleExportLayout}
      />

      {/* Academic Resources: Viva Q&A + Code Explanation */}
      <AcademicGuide />
    </div>
  );
}
