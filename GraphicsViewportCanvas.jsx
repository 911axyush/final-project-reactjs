import React, { useEffect, useRef, useState } from "react";

export default function GraphicsViewportCanvas({
  ballRef,
  bumpers,
  walls,
  leftFlipper,
  rightFlipper,
  activeTool,
  setActiveTool,
  onAddBumper,
  onAddWall,
  diagnosticMarkersRef,
}) {
  const canvasRef = useRef(null);
  const [wallStart, setWallStart] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);

    if (activeTool === "bumper-static") {
      onAddBumper({ x, y, r: 25, isActive: false });
    } else if (activeTool === "bumper-active") {
      onAddBumper({ x, y, r: 20, isActive: true });
    } else if (activeTool === "wall") {
      if (!wallStart) {
        setWallStart({ x, y });
      } else {
        onAddWall({
          x1: wallStart.x,
          y1: wallStart.y,
          x2: x,
          y2: y,
        });
        setWallStart(null);
      }
    }
  };

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);
    setMousePos({ x, y });
  };

  // Esc key cancels wall placement
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setWallStart(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    let animationId;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const render = () => {
      // 1. Draw plain light background (White and Red Theme)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Simple grid lines (Light gray)
      ctx.strokeStyle = "#f0f0f0";
      ctx.lineWidth = 1;
      const gridSize = 30;
      for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Outer border (Gray/Red)
      ctx.strokeStyle = "#cbd5e0";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, canvas.width, canvas.height);

      // 2. Draw Obstacle Walls
      walls.forEach((wall) => {
        ctx.strokeStyle = "#d32f2f"; // Vibrant Red walls
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(wall.x1, wall.y1);
        ctx.lineTo(wall.x2, wall.y2);
        ctx.stroke();

        // Endpoints
        ctx.fillStyle = "#1a202c";
        ctx.beginPath();
        ctx.arc(wall.x1, wall.y1, 3, 0, Math.PI * 2);
        ctx.arc(wall.x2, wall.y2, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. Draw Bumpers
      bumpers.forEach((bumper) => {
        ctx.beginPath();
        ctx.arc(bumper.x, bumper.y, bumper.r, 0, Math.PI * 2);

        if (bumper.isActive) {
          // Solenoid Bumper (Red with flash highlight)
          ctx.fillStyle = bumper.flashTicks > 0 ? "#ff8888" : "#ffebee";
          ctx.strokeStyle = "#d32f2f";
          ctx.lineWidth = 3;
          ctx.fill();
          ctx.stroke();

          // solenoid center
          ctx.beginPath();
          ctx.arc(bumper.x, bumper.y, bumper.r * 0.4, 0, Math.PI * 2);
          ctx.fillStyle = "#d32f2f";
          ctx.fill();

          if (bumper.flashTicks > 0) bumper.flashTicks--;
        } else {
          // Static Bumper (Light Gray with darker gray outline)
          ctx.fillStyle = "#e2e8f0";
          ctx.strokeStyle = "#4a5568";
          ctx.lineWidth = 2;
          ctx.fill();
          ctx.stroke();
        }
      });

      // 4. Draw Flippers
      const drawFlipper = (flipper) => {
        const endX = flipper.x + flipper.length * Math.cos(flipper.angle);
        const endY = flipper.y + flipper.length * Math.sin(flipper.angle);

        ctx.strokeStyle = "#d32f2f";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(flipper.x, flipper.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Hinge center
        ctx.fillStyle = "#1a202c";
        ctx.beginPath();
        ctx.arc(flipper.x, flipper.y, 5, 0, Math.PI * 2);
        ctx.fill();
      };
      drawFlipper(leftFlipper);
      drawFlipper(rightFlipper);

      // 5. Draw Ball (Bigger white ball with red outline!)
      const ball = ballRef.current;
      if (ball) {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#d32f2f";
        ctx.lineWidth = 3;
        ctx.fill();
        ctx.stroke();

        // Simple gloss dot
        ctx.beginPath();
        ctx.arc(ball.x - ball.r * 0.3, ball.y - ball.r * 0.3, 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(211, 47, 47, 0.2)";
        ctx.fill();

        // Draw green line for velocity vector (green)
        const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        if (speed > 1) {
          ctx.strokeStyle = "#48bb78"; // green
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ball.x, ball.y);
          ctx.lineTo(ball.x + ball.vx * 0.1, ball.y + ball.vy * 0.1);
          ctx.stroke();
        }
      }

      // 6. Draw temporary collision normal arrows (orange)
      const markers = diagnosticMarkersRef.current;
      for (let i = markers.length - 1; i >= 0; i--) {
        const marker = markers[i];
        if (marker.life <= 0) {
          markers.splice(i, 1);
          continue;
        }

        // Draw simple orange line
        ctx.strokeStyle = `rgba(237, 137, 54, ${marker.life / 30})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(marker.x, marker.y);
        ctx.lineTo(marker.x + marker.nx * 20, marker.y + marker.ny * 20);
        ctx.stroke();

        marker.life--;
      }

      // 7. Preview active placement tool
      if (activeTool === "wall" && wallStart) {
        ctx.strokeStyle = "rgba(211, 47, 47, 0.5)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(wallStart.x, wallStart.y);
        ctx.lineTo(mousePos.x, mousePos.y);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (activeTool === "bumper-static") {
        ctx.strokeStyle = "rgba(74, 85, 104, 0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mousePos.x, mousePos.y, 25, 0, Math.PI * 2);
        ctx.stroke();
      } else if (activeTool === "bumper-active") {
        ctx.strokeStyle = "rgba(211, 47, 47, 0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mousePos.x, mousePos.y, 20, 0, Math.PI * 2);
        ctx.stroke();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationId);
  }, [bumpers, walls, leftFlipper, rightFlipper, activeTool, wallStart, mousePos]);

  return (
    <div className="canvas-section">
      <div className="canvas-title-bar">
        <span>PINBALL VIEWPORT</span>
        <span>Tool: <strong>{activeTool === "bumper-active" ? "Active Bumper" : activeTool === "bumper-static" ? "Static Bumper" : "Wall Builder"}</strong></span>
      </div>

      <div className="canvas-toolbar">
        <button
          className={`simple-btn ${activeTool === "bumper-active" ? "simple-btn-red" : ""}`}
          onClick={() => { setActiveTool("bumper-active"); setWallStart(null); }}
        >
          Active Bumper
        </button>
        <button
          className={`simple-btn ${activeTool === "bumper-static" ? "simple-btn-red" : ""}`}
          onClick={() => { setActiveTool("bumper-static"); setWallStart(null); }}
        >
          Static Bumper
        </button>
        <button
          className={`simple-btn ${activeTool === "wall" ? "simple-btn-red" : ""}`}
          onClick={() => { setActiveTool("wall"); setWallStart(null); }}
        >
          Draw Wall
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={480}
        height={580}
        className="canvas-el"
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
      />
    </div>
  );
}
