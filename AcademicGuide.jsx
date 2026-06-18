import React, { useState } from "react";

export default function AcademicGuide() {
  const [activeTab, setActiveTab] = useState("viva");

  const vivaQuestions = [
    {
      q: "Q1: Why are we using React refs (useRef) instead of state (useState) to animate the ball?",
      a: "Updating coordinates at 60 FPS using state would cause React to re-render the entire DOM tree 60 times a second, which lags the browser. Using useRef updates variables instantly in memory without triggering re-renders, keeping the simulation smooth at 60fps."
    },
    {
      q: "Q2: How does the ball bounce off circular bumpers?",
      a: "We calculate the collision normal (a unit vector pointing from the bumper's center to the ball's center). Then, we project the ball's velocity along this axis and reflect it using the formula: v' = v - (1 + e)*(v . n)*n, where 'e' is elasticity."
    },
    {
      q: "Q3: Explain how the wall collision logic works.",
      a: "We project the ball center vector onto the wall line segment and clamp it to find the closest point on the segment. If the distance from the ball center to this closest point is less than the ball's radius, a collision has occurred, and we bounce it off the normal."
    },
    {
      q: "Q4: How does the flipper transfer momentum to the ball?",
      a: "Flippers rotate at angular velocity 'w'. When the ball hits the flipper at distance 'r' from the pivot, we calculate the flipper's linear speed: v = w * r. We add this velocity to the ball along the normal vector, launching it upwards."
    },
    {
      q: "Q5: How does the ball reset when it drains?",
      a: "When the ball's Y coordinate goes beyond the bottom threshold (580px), we reset its position to a random X coordinate near the center and a Y coordinate at the top, resetting the score multiplier to x1."
    }
  ];

  const codeExplanations = [
    {
      title: "1. Vector Reflection (resolveBumperCollision)",
      desc: "Uses the standard physics bounce math. Subtracts twice the velocity projected onto the normal vector (modified by elasticity) to calculate the reflective bounce trajectory.",
      code: "const nx = dx / dist;\nconst ny = dy / dist;\nconst normalSpeed = ball.vx * nx + ball.vy * ny;\nif (normalSpeed < 0) {\n  const bounceMultiplier = 1 + elasticity;\n  const newNormalSpeed = -normalSpeed * bounceMultiplier + kick;\n  ball.vx = ball.vx - normalSpeed * nx + newNormalSpeed * nx;\n  ball.vy = ball.vy - normalSpeed * ny + newNormalSpeed * ny;\n}"
    },
    {
      title: "2. Wall Projection (resolveWallCollision)",
      desc: "Uses dot product to project the ball's vector onto the wall segment, clamps it to get the closest point on the segment, and checks if the distance is less than the radius.",
      code: "let t = (bx * wx + by * wy) / wallLenSq;\nt = Math.max(0, Math.min(1, t));\nconst closestX = x1 + t * wx;\nconst closestY = y1 + t * wy;\nconst dist = Math.sqrt(dx*dx + dy*dy);\nif (dist < ball.r) { ... reflect velocity ... }"
    },
    {
      title: "3. Throttled UI Telemetry updates (App.jsx Loop)",
      desc: "Inside the requestAnimationFrame loop, updates to the React telemetry state are throttled to run only once every 6 frames (approx 10 times per second), reducing render load.",
      code: "counter++;\nif (counter % 6 === 0) {\n  setTelemetry({\n    x: ball.x,\n    y: ball.y,\n    vx: ball.vx,\n    vy: ball.vy,\n  });\n}"
    }
  ];

  return (
    <div style={{ marginTop: "15px" }}>
      <div className="academic-tabs">
        <button
          className={`academic-tab-btn ${activeTab === "viva" ? "active" : ""}`}
          onClick={() => setActiveTab("viva")}
        >
          Viva Q&A Prep Guide
        </button>
        <button
          className={`academic-tab-btn ${activeTab === "code" ? "active" : ""}`}
          onClick={() => setActiveTab("code")}
        >
          Core Physics Code Explanation
        </button>
      </div>

      <div className="academic-content-box">
        {activeTab === "viva" ? (
          <div>
            {vivaQuestions.map((item, idx) => (
              <div key={idx} className="qa-card">
                <div className="qa-question">{item.q}</div>
                <div className="qa-answer">{item.a}</div>
              </div>
            ))}
          </div>
        ) : (
          <div>
            {codeExplanations.map((item, idx) => (
              <div key={idx} className="qa-card">
                <div className="qa-question">{item.title}</div>
                <div style={{ color: "#4a5568", marginBottom: "6px" }}>{item.desc}</div>
                <pre
                  style={{
                    backgroundColor: "#e2e8f0",
                    padding: "8px",
                    borderRadius: "4px",
                    fontSize: "10pt",
                    fontFamily: "monospace",
                    overflowX: "auto"
                  }}
                >
                  <code>{item.code}</code>
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
