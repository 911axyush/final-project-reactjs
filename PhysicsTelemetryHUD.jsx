import React from "react";

export default function PhysicsTelemetryHUD({
  telemetry,
  score,
  multiplier,
  logs,
  onExportLayout,
}) {
  return (
    <div className="hud-panel">
      {/* Telemetry Display */}
      <div className="telemetry-grid">
        <div className="telemetry-box">
          <span className="telemetry-label">Coordinates:</span>
          <span className="telemetry-val">
            X: {telemetry.x.toFixed(1)}, Y: {telemetry.y.toFixed(1)}
          </span>
        </div>
        <div className="telemetry-box">
          <span className="telemetry-label">Velocity Vector:</span>
          <span className="telemetry-val">
            Vx: {telemetry.vx.toFixed(1)}, Vy: {telemetry.vy.toFixed(1)}
          </span>
        </div>
        <div className="telemetry-box">
          <span className="telemetry-label">Current Score:</span>
          <span className="telemetry-val">
            {score} pts (x{multiplier})
          </span>
        </div>
      </div>

      {/* Basic Event Log console */}
      <div className="logs-section">
        <div className="console-box">
          {logs.length === 0 ? (
            <div className="console-line">Ready. Use A/D to move flippers. Click board to add obstacles.</div>
          ) : (
            logs.map((log, index) => (
              <div key={index} className="console-line">
                [{log.timestamp}] {log.text}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Copy blueprint button */}
      <div>
        <button className="simple-btn" onClick={onExportLayout}>
          Copy Layout JSON
        </button>
      </div>
    </div>
  );
}
