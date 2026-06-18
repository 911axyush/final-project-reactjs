import React from "react";

export default function PhysicsParameterForm({
  gravity,
  setGravity,
  friction,
  setFriction,
  elasticity,
  setElasticity,
}) {
  const presets = [
    { name: "Earth gravity", gravity: 350, friction: 0.02, elasticity: 0.8 },
    { name: "Zero Gravity", gravity: 0, friction: 0.00, elasticity: 0.95 },
    { name: "Heavy Metal", gravity: 550, friction: 0.08, elasticity: 0.5 },
    { name: "High Bounce", gravity: 250, friction: 0.01, elasticity: 1.25 },
  ];

  return (
    <div>
      <div className="section-title">Quick presets</div>
      <div className="preset-row">
        {presets.map((p, idx) => {
          const isActive =
            Math.abs(p.gravity - gravity) < 10 &&
            Math.abs(p.friction - friction) < 0.01 &&
            Math.abs(p.elasticity - elasticity) < 0.05;
          return (
            <button
              key={idx}
              className={`preset-btn ${isActive ? "active" : ""}`}
              onClick={() => {
                setGravity(p.gravity);
                setFriction(p.friction);
                setElasticity(p.elasticity);
              }}
            >
              {p.name}
            </button>
          );
        })}
      </div>

      <div className="section-title" style={{ marginTop: "10px" }}>
        Adjust Physics parameters
      </div>
      <div className="slider-group">
        {/* Gravity Slider */}
        <div className="slider-row">
          <span className="slider-label">Gravity (g):</span>
          <input
            type="range"
            min="0"
            max="1000"
            step="10"
            className="slider-input"
            value={gravity}
            onChange={(e) => setGravity(Number(e.target.value))}
          />
          <span className="slider-readout">{gravity}</span>
        </div>

        {/* Friction Slider */}
        <div className="slider-row">
          <span className="slider-label">Friction (f):</span>
          <input
            type="range"
            min="0"
            max="0.20"
            step="0.01"
            className="slider-input"
            value={friction}
            onChange={(e) => setFriction(Number(e.target.value))}
          />
          <span className="slider-readout">{friction.toFixed(2)}</span>
        </div>

        {/* Elasticity Slider */}
        <div className="slider-row">
          <span className="slider-label">Elasticity (e):</span>
          <input
            type="range"
            min="0.10"
            max="1.50"
            step="0.05"
            className="slider-input"
            value={elasticity}
            onChange={(e) => setElasticity(Number(e.target.value))}
          />
          <span className="slider-readout">{elasticity.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
