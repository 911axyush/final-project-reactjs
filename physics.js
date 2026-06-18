// Simple Vector Physics Helpers
// Easy to explain during viva!

// 1. Vector Dot Product
// Calculates the projection of v1 onto v2
function dot(v1, v2) {
  return v1[0] * v2[0] + v1[1] * v2[1];
}

// 2. Vector Magnitude (Length)
function magnitude(v) {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1]);
}

// 3. Resolve Bumper Collisions
// Uses standard reflection equation: v' = v - (1 + e)*(v . n)*n
export function resolveBumperCollision(ball, bumper, elasticity) {
  // Vector from bumper center to ball center
  const dx = ball.x - bumper.x;
  const dy = ball.y - bumper.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const minDist = ball.r + bumper.r;

  // Check if they are overlapping
  if (dist < minDist) {
    // 1. Normal vector (direction of collision)
    const nx = dx / dist;
    const ny = dy / dist;

    // 2. Velocity vector projection onto normal
    const normalSpeed = ball.vx * nx + ball.vy * ny;

    // Only bounce if ball is moving towards the bumper
    if (normalSpeed < 0) {
      // Solenoid kick gives extra push if active bumper
      const kick = bumper.isActive ? 120 : 0;
      const bounceMultiplier = 1 + elasticity;
      
      // Calculate new speed along the normal
      const newNormalSpeed = -normalSpeed * bounceMultiplier + kick;

      // Update velocities
      ball.vx = ball.vx - normalSpeed * nx + newNormalSpeed * nx;
      ball.vy = ball.vy - normalSpeed * ny + newNormalSpeed * ny;

      // 3. Correct position to prevent ball from getting stuck inside bumper
      ball.x = bumper.x + minDist * nx;
      ball.y = bumper.y + minDist * ny;

      return {
        collided: true,
        normalX: nx,
        normalY: ny,
        scorePoints: bumper.isActive ? 50 : 10,
      };
    }
  }
  return { collided: false };
}

// 4. Resolve Wall Collisions
// Finds closest point on segment, checks distance, reflects
export function resolveWallCollision(ball, wall, elasticity) {
  const x1 = wall.x1;
  const y1 = wall.y1;
  const x2 = wall.x2;
  const y2 = wall.y2;

  // Wall segment vector
  const wx = x2 - x1;
  const wy = y2 - y1;
  const wallLenSq = wx * wx + wy * wy;

  if (wallLenSq === 0) return { collided: false };

  // Project ball position onto the line segment to find the closest point
  const bx = ball.x - x1;
  const by = ball.y - y1;
  let t = (bx * wx + by * wy) / wallLenSq;
  
  // Clamp t to stay on the finite line segment
  t = Math.max(0, Math.min(1, t));

  // Coordinates of the closest point on the wall
  const closestX = x1 + t * wx;
  const closestY = y1 + t * wy;

  // Distance from ball to closest point
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < ball.r) {
    // 1. Normal vector pointing from wall to ball
    let nx = dx / dist;
    let ny = dy / dist;

    // If coordinates overlap exactly, default to standard perpendicular
    if (dist === 0) {
      const len = Math.sqrt(wx * wx + wy * wy);
      nx = -wy / len;
      ny = wx / len;
    }

    // 2. Velocity projection
    const normalSpeed = ball.vx * nx + ball.vy * ny;

    // Only bounce if moving towards the wall
    if (normalSpeed < 0) {
      // Standard reflection formula
      const bounceMultiplier = 1 + elasticity;
      
      ball.vx = ball.vx - bounceMultiplier * normalSpeed * nx;
      ball.vy = ball.vy - bounceMultiplier * normalSpeed * ny;

      // 3. Separate ball from wall
      ball.x = closestX + ball.r * nx;
      ball.y = closestY + ball.r * ny;

      return {
        collided: true,
        normalX: nx,
        normalY: ny,
      };
    }
  }

  return { collided: false };
}

// 5. Resolve Flipper Collisions
// Lever rotates around a hinge, hits the ball and adds linear velocity
export function resolveFlipperCollision(ball, flipper, elasticity) {
  const pivotX = flipper.x;
  const pivotY = flipper.y;
  
  // Endpoint of flipper line based on angle
  const endX = pivotX + flipper.length * Math.cos(flipper.angle);
  const endY = pivotY + flipper.length * Math.sin(flipper.angle);

  // Flipper vector
  const fx = endX - pivotX;
  const fy = endY - pivotY;
  const flipperLenSq = fx * fx + fy * fy;

  if (flipperLenSq === 0) return { collided: false };

  // Project ball center onto flipper segment
  const bx = ball.x - pivotX;
  const by = ball.y - pivotY;
  let t = (bx * fx + by * fy) / flipperLenSq;
  t = Math.max(0, Math.min(1, t));

  // Closest point coordinates
  const closestX = pivotX + t * fx;
  const closestY = pivotY + t * fy;

  // Distance check
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < ball.r) {
    // Normal pointing from flipper to ball
    const nx = dx / dist;
    const ny = dy / dist;

    // Contact distance (radius) from hinge pivot
    const r = Math.sqrt((closestX - pivotX) ** 2 + (closestY - pivotY) ** 2);

    // Calculate linear speed imparted by rotation: v = w * r
    const omega = flipper.angularVelocity || 0;
    // Positive speed along normal during an upward strike
    const rawSpeed = flipper.isLeft ? -omega * r : omega * r;
    const flipperSpeed = Math.max(0, rawSpeed);

    // Relative velocity along normal
    const ballNormalSpeed = ball.vx * nx + ball.vy * ny;
    const relNormalSpeed = ballNormalSpeed - flipperSpeed;

    if (relNormalSpeed < 0) {
      // Bounced relative velocity
      const newRelNormalSpeed = -relNormalSpeed * elasticity;

      // Calculate final velocity: tangent remains, normal gets flipper velocity + bounce
      const tangentSpeedX = ball.vx - ballNormalSpeed * nx;
      const tangentSpeedY = ball.vy - ballNormalSpeed * ny;

      ball.vx = tangentSpeedX + (flipperSpeed + newRelNormalSpeed) * nx;
      ball.vy = tangentSpeedY + (flipperSpeed + newRelNormalSpeed) * ny;

      // Correct overlap
      ball.x = closestX + ball.r * nx;
      ball.y = closestY + ball.r * ny;

      return {
        collided: true,
        normalX: nx,
        normalY: ny,
        scorePoints: Math.abs(omega) > 0.1 ? 30 : 5,
      };
    }
  }

  return { collided: false };
}
