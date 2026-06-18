import React from "react";

export default function ToolbarActionStrip({
  onInitPool,
  onClearObstacles,
  onLaunchBall,
  onResetPresets,
}) {
  return (
    <div>
      <div className="section-title">Simulator controls</div>
      <div className="button-row">
        <button
          className="simple-btn simple-btn-red"
          onClick={onLaunchBall}
        >
          Launch Ball
        </button>
        
        <button
          className="simple-btn"
          onClick={onInitPool}
        >
          Load Default Map
        </button>
        
        <button
          className="simple-btn"
          onClick={onResetPresets}
        >
          Reset Physics Params
        </button>

        <button
          className="simple-btn"
          onClick={onClearObstacles}
        >
          Clear Custom Obstacles
        </button>
      </div>
    </div>
  );
}
