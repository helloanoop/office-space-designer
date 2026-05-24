const ROTATIONS = [0, 90, 180, 270];

export function getDisplayDimensions(origW, origH, rotation) {
  const r = ((rotation % 360) + 360) % 360;
  if (r === 90 || r === 270) return { width: origH, height: origW };
  return { width: origW, height: origH };
}

// Convert logical item position to display position for rendering
export function transformItem(item, rotation, origW, origH) {
  const r = ((rotation % 360) + 360) % 360;
  switch (r) {
    case 90:
      return {
        ...item,
        x: origH - item.y - item.height,
        y: item.x,
        width: item.height,
        height: item.width,
      };
    case 180:
      return {
        ...item,
        x: origW - item.x - item.width,
        y: origH - item.y - item.height,
      };
    case 270:
      return {
        ...item,
        x: item.y,
        y: origW - item.x - item.width,
        width: item.height,
        height: item.width,
      };
    default:
      return item;
  }
}

// Convert display position back to logical position for storage
export function inverseTransformPosition(displayX, displayY, displayW, displayH, rotation, origW, origH) {
  const r = ((rotation % 360) + 360) % 360;
  switch (r) {
    case 90:
      return { x: displayY, y: origH - displayX - displayW, width: displayH, height: displayW };
    case 180:
      return { x: origW - displayX - displayW, y: origH - displayY - displayH, width: displayW, height: displayH };
    case 270:
      return { x: origW - displayY - displayH, y: displayX, width: displayH, height: displayW };
    default:
      return { x: displayX, y: displayY, width: displayW, height: displayH };
  }
}

// Convert a display-space point to logical-space point
export function inverseTransformPoint(displayX, displayY, rotation, origW, origH) {
  const r = ((rotation % 360) + 360) % 360;
  switch (r) {
    case 90:
      return { x: displayY, y: origH - displayX };
    case 180:
      return { x: origW - displayX, y: origH - displayY };
    case 270:
      return { x: origW - displayY, y: displayX };
    default:
      return { x: displayX, y: displayY };
  }
}

// Convert display-space movement delta to logical-space delta
export function transformDelta(dx, dy, rotation) {
  const r = ((rotation % 360) + 360) % 360;
  switch (r) {
    case 90:
      return { dx: dy, dy: -dx };
    case 180:
      return { dx: -dx, dy: -dy };
    case 270:
      return { dx: -dy, dy: dx };
    default:
      return { dx, dy };
  }
}
