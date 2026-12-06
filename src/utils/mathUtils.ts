import { CanvasElement, Point, AnchorPosition } from '../types';
import { measureFormattedMarkdownDimensions, calculateSmartTextDimensions } from './markdownCanvasUtils';
import { getCustomFontCss } from './customFontUtils';

export function screenToWorld(
  clientX: number,
  clientY: number,
  panX: number,
  panY: number,
  zoom: number
): Point {
  return {
    x: (clientX - panX) / zoom,
    y: (clientY - panY) / zoom,
  };
}

export function worldToScreen(
  worldX: number,
  worldY: number,
  panX: number,
  panY: number,
  zoom: number
): Point {
  return {
    x: worldX * zoom + panX,
    y: worldY * zoom + panY,
  };
}

export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function rotatePoint(p: Point, center: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function distanceToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return distance(px, py, x1, y1);

  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));

  const projX = x1 + t * (x2 - x1);
  const projY = y1 + t * (y2 - y1);
  return distance(px, py, projX, projY);
}

export function distanceToQuadraticBezier(
  px: number,
  py: number,
  p0: Point,
  cp: Point,
  p2: Point
): number {
  let minDist = Infinity;
  let prevX = p0.x;
  let prevY = p0.y;
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const invT = 1 - t;
    const curX = invT * invT * p0.x + 2 * invT * t * cp.x + t * t * p2.x;
    const curY = invT * invT * p0.y + 2 * invT * t * cp.y + t * t * p2.y;
    const d = distanceToSegment(px, py, prevX, prevY, curX, curY);
    if (d < minDist) {
      minDist = d;
    }
    prevX = curX;
    prevY = curY;
  }
  return minDist;
}

export function getArrowPoints(element: CanvasElement): {
  start: Point;
  mid: Point;
  end: Point;
  cp: Point;
  isCurved: boolean;
} {
  const start = { x: element.x, y: element.y };
  const end = { x: element.x + element.width, y: element.y + element.height };

  let mid: Point;
  let isCurved = false;

  if (element.midPoint) {
    mid = {
      x: element.x + element.midPoint.x,
      y: element.y + element.midPoint.y,
    };
    isCurved = true;
  } else if (element.arrowType === 'round') {
    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 5) {
      // Initial curve routes upwards (yukarıdan alacak şekilde ayarlandı)
      let nx = dy / dist;
      let ny = -dx / dist;
      if (ny > 0) {
        nx = -nx;
        ny = -ny;
      }
      mid = {
        x: midX + nx * dist * 0.22,
        y: midY + ny * dist * 0.22,
      };
      isCurved = true;
    } else {
      mid = { x: midX, y: midY - 20 };
      isCurved = true;
    }
  } else {
    // Straight arrow
    mid = {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
    };
  }

  // Calculate Bezier control point such that B(0.5) = mid
  const cp = {
    x: 2 * mid.x - 0.5 * start.x - 0.5 * end.x,
    y: 2 * mid.y - 0.5 * start.y - 0.5 * end.y,
  };

  return { start, mid, end, cp, isCurved };
}

export function getArrowMidpoint(element: CanvasElement): Point {
  if (element.arrowType === 'elbow') {
    const pts = getElbowPoints(element);
    if (pts.length <= 2) {
      return {
        x: element.x + (pts[0].x + pts[pts.length - 1].x) / 2,
        y: element.y + (pts[0].y + pts[pts.length - 1].y) / 2,
      };
    }
    // Calculate total length of all segments
    let totalLength = 0;
    const segLengths: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segLengths.push(len);
      totalLength += len;
    }
    const halfLength = totalLength / 2;
    let accumulated = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = segLengths[i];
      if (accumulated + len >= halfLength || i === pts.length - 2) {
        const remaining = halfLength - accumulated;
        const ratio = len > 0 ? Math.max(0, Math.min(1, remaining / len)) : 0.5;
        return {
          x: element.x + pts[i].x + (pts[i + 1].x - pts[i].x) * ratio,
          y: element.y + pts[i].y + (pts[i + 1].y - pts[i].y) * ratio,
        };
      }
      accumulated += len;
    }
    return {
      x: element.x + pts[Math.floor(pts.length / 2)].x,
      y: element.y + pts[Math.floor(pts.length / 2)].y,
    };
  }

  const { mid } = getArrowPoints(element);
  return mid;
}

export type ArrowHandleType = 'start' | 'mid' | 'end' | string;

export function getElbowPoints(
  element: CanvasElement,
  allElements?: CanvasElement[]
): Point[] {
  if (element.elbowPoints && element.elbowPoints.length >= 2 && !allElements) {
    return element.elbowPoints;
  }
  const w = element.width;
  const h = element.height;
  if (Math.abs(w) < 10 && Math.abs(h) < 10) {
    return [
      { x: 0, y: 0 },
      { x: w, y: h },
    ];
  }
  if (Math.abs(w) < 15) {
    return [
      { x: 0, y: 0 },
      { x: 0, y: h },
    ];
  }
  if (Math.abs(h) < 15) {
    return [
      { x: 0, y: 0 },
      { x: w, y: 0 },
    ];
  }

  const startAnchor = element.startBinding?.anchor ||
    (element.startBinding?.anchorRatio ? getAnchorPositionFromRatio(element.startBinding.anchorRatio) : undefined);
  const endAnchor = element.endBinding?.anchor ||
    (element.endBinding?.anchorRatio ? getAnchorPositionFromRatio(element.endBinding.anchorRatio) : undefined);

  if (allElements && allElements.length > 0 && element.avoidObstacles !== false) {
    const excludeIds: string[] = [element.id];
    let sourceBox: ObstacleBox | undefined;
    let targetBox: ObstacleBox | undefined;

    if (element.startBinding?.elementId) {
      excludeIds.push(element.startBinding.elementId);
      const src = allElements.find((item) => item.id === element.startBinding!.elementId);
      if (src) {
        const b = getElementBoundingBox(src);
        sourceBox = { id: src.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
      }
    } else {
      const startPt = { x: element.x, y: element.y };
      const touchingSrc = findNearbySnapElement(startPt, allElements, 14, element.id);
      if (touchingSrc) {
        excludeIds.push(touchingSrc.id);
        const b = getElementBoundingBox(touchingSrc);
        sourceBox = { id: touchingSrc.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
      }
    }

    if (element.endBinding?.elementId) {
      excludeIds.push(element.endBinding.elementId);
      const tgt = allElements.find((item) => item.id === element.endBinding!.elementId);
      if (tgt) {
        const b = getElementBoundingBox(tgt);
        targetBox = { id: tgt.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
      }
    } else {
      const endPt = { x: element.x + w, y: element.y + h };
      const touchingTgt = findNearbySnapElement(endPt, allElements, 14, element.id);
      if (touchingTgt) {
        excludeIds.push(touchingTgt.id);
        const b = getElementBoundingBox(touchingTgt);
        targetBox = { id: touchingTgt.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
      }
    }

    const startPt = { x: element.x, y: element.y };
    const endPt = { x: element.x + w, y: element.y + h };
    const obstacles = getObstaclesFromElements(allElements, excludeIds, startPt, endPt);

    return calculateSmartObstacleAvoidanceRoute(
      startPt,
      endPt,
      obstacles,
      startAnchor,
      endAnchor,
      sourceBox,
      targetBox
    );
  }

  if (element.elbowPoints && element.elbowPoints.length >= 2) {
    return element.elbowPoints;
  }

  return calculateSmartOrthogonalRoute(w, h, startAnchor, endAnchor);
}


/**
 * Calculates the exact point along an arrow's spline/path for its text box,
 * according to textPositionRatio (0.0 to 1.0, default 0.5).
 */
export function getArrowTextPosition(element: CanvasElement): Point {
  const rawRatio = element.textPositionRatio !== undefined ? element.textPositionRatio : 0.5;
  const t = Math.max(0.04, Math.min(0.96, rawRatio));

  if (element.arrowType === 'elbow') {
    const pts = getElbowPoints(element);
    if (pts.length < 2) {
      return { x: element.x, y: element.y };
    }
    let totalLength = 0;
    const segLengths: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segLengths.push(len);
      totalLength += len;
    }
    if (totalLength === 0) {
      return { x: element.x + pts[0].x, y: element.y + pts[0].y };
    }
    const targetDist = totalLength * t;
    let accumulated = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = segLengths[i];
      if (accumulated + len >= targetDist || i === pts.length - 2) {
        const remaining = targetDist - accumulated;
        const ratio = len > 0 ? Math.max(0, Math.min(1, remaining / len)) : 0.5;
        return {
          x: element.x + pts[i].x + (pts[i + 1].x - pts[i].x) * ratio,
          y: element.y + pts[i].y + (pts[i + 1].y - pts[i].y) * ratio,
        };
      }
      accumulated += len;
    }
    const last = pts[pts.length - 1];
    return { x: element.x + last.x, y: element.y + last.y };
  }

  const { start, end, cp, isCurved } = getArrowPoints(element);

  if (isCurved) {
    // Quadratic Bezier B(t) = (1 - t)^2 * start + 2 * (1 - t) * t * cp + t^2 * end
    const oneMinusT = 1 - t;
    return {
      x: oneMinusT * oneMinusT * start.x + 2 * oneMinusT * t * cp.x + t * t * end.x,
      y: oneMinusT * oneMinusT * start.y + 2 * oneMinusT * t * cp.y + t * t * end.y,
    };
  }

  // Straight line
  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t,
  };
}

/**
 * Projects a 2D world point (px, py) onto the arrow's spline or path
 * and returns the normalized parameter t in [0.04, 0.96].
 */
export function projectPointOntoArrow(
  element: CanvasElement,
  px: number,
  py: number
): number {
  if (element.arrowType === 'elbow') {
    const pts = getElbowPoints(element);
    if (pts.length < 2) return 0.5;

    let totalLength = 0;
    const segLengths: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segLengths.push(len);
      totalLength += len;
    }
    if (totalLength === 0) return 0.5;

    let bestDistSq = Infinity;
    let bestDistFromStart = totalLength * 0.5;
    let accumulated = 0;

    for (let i = 0; i < pts.length - 1; i++) {
      const p1x = element.x + pts[i].x;
      const p1y = element.y + pts[i].y;
      const p2x = element.x + pts[i + 1].x;
      const p2y = element.y + pts[i + 1].y;
      const vx = p2x - p1x;
      const vy = p2y - p1y;
      const segLenSq = vx * vx + vy * vy;
      let u = 0;
      if (segLenSq > 0) {
        u = Math.max(0, Math.min(1, ((px - p1x) * vx + (py - p1y) * vy) / segLenSq));
      }
      const projX = p1x + u * vx;
      const projY = p1y + u * vy;
      const dSq = (px - projX) * (px - projX) + (py - projY) * (py - projY);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestDistFromStart = accumulated + u * segLengths[i];
      }
      accumulated += segLengths[i];
    }

    return Math.max(0.04, Math.min(0.96, bestDistFromStart / totalLength));
  }

  const { start, end, cp, isCurved } = getArrowPoints(element);

  if (isCurved) {
    // Quadratic Bezier projection
    // Sample 50 steps along curve
    let bestT = 0.5;
    let bestDistSq = Infinity;
    const steps = 50;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const oneMinusT = 1 - t;
      const bx = oneMinusT * oneMinusT * start.x + 2 * oneMinusT * t * cp.x + t * t * end.x;
      const by = oneMinusT * oneMinusT * start.y + 2 * oneMinusT * t * cp.y + t * t * end.y;
      const dSq = (px - bx) * (px - bx) + (py - by) * (py - by);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestT = t;
      }
    }

    // Micro-refinement around bestT
    const delta = 1 / steps;
    const minFineT = Math.max(0, bestT - delta);
    const maxFineT = Math.min(1, bestT + delta);
    const fineSteps = 12;
    for (let j = 0; j <= fineSteps; j++) {
      const t = minFineT + (j / fineSteps) * (maxFineT - minFineT);
      const oneMinusT = 1 - t;
      const bx = oneMinusT * oneMinusT * start.x + 2 * oneMinusT * t * cp.x + t * t * end.x;
      const by = oneMinusT * oneMinusT * start.y + 2 * oneMinusT * t * cp.y + t * t * end.y;
      const dSq = (px - bx) * (px - bx) + (py - by) * (py - by);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestT = t;
      }
    }

    return Math.max(0.04, Math.min(0.96, bestT));
  }

  // Straight line projection
  const vx = end.x - start.x;
  const vy = end.y - start.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) return 0.5;
  const t = ((px - start.x) * vx + (py - start.y) * vy) / lenSq;
  return Math.max(0.04, Math.min(0.96, t));
}

export function isElbowSegmentVertical(
  element: CanvasElement,
  segmentIndex: number
): boolean {
  const pts = getElbowPoints(element);
  if (segmentIndex < 0 || segmentIndex >= pts.length - 1) return false;
  const p1 = pts[segmentIndex];
  const p2 = pts[segmentIndex + 1];
  return Math.abs(p1.x - p2.x) < Math.abs(p1.y - p2.y);
}

export interface ElbowSegmentHandle {
  segmentIndex: number;
  worldPoint: Point;
  isVertical: boolean;
}

export function getElbowSegmentHandles(
  element: CanvasElement
): ElbowSegmentHandle[] {
  const pts = getElbowPoints(element);
  const handles: ElbowSegmentHandle[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const isVert = Math.abs(p1.x - p2.x) < Math.abs(p1.y - p2.y);
    const midX = element.x + (p1.x + p2.x) / 2;
    const midY = element.y + (p1.y + p2.y) / 2;
    handles.push({
      segmentIndex: i,
      worldPoint: { x: midX, y: midY },
      isVertical: isVert,
    });
  }
  return handles;
}

export function updateElbowSegment(
  origElement: CanvasElement,
  segIndex: number,
  worldPos: Point
): CanvasElement {
  const origPts = getElbowPoints(origElement);
  const pts = origPts.map((p) => ({ ...p }));
  if (segIndex < 0 || segIndex >= pts.length - 1) return origElement;

  const pA = pts[segIndex];
  const pB = pts[segIndex + 1];
  const isVert = Math.abs(pA.x - pB.x) < Math.abs(pA.y - pB.y);

  if (isVert) {
    const newRelX = Math.round(worldPos.x - origElement.x);
    if (segIndex > 0) {
      pts[segIndex].x = newRelX;
    } else {
      // First segment is vertical: start stays at (0, 0), insert horizontal corner
      if (origPts[0].x === origPts[1].x) {
        pts.splice(1, 0, { x: newRelX, y: pts[0].y });
        pts[2].x = newRelX;
      } else {
        pts[0].x = newRelX;
      }
    }

    if (segIndex < pts.length - 2) {
      pts[segIndex + 1].x = newRelX;
    } else {
      // Last segment
      pts[pts.length - 2].x = newRelX;
    }
  } else {
    // Horizontal segment: adjust Y
    const newRelY = Math.round(worldPos.y - origElement.y);
    if (segIndex > 0) {
      pts[segIndex].y = newRelY;
    } else {
      // First segment is horizontal: start stays at (0, 0), insert vertical corner
      if (origPts[0].y === origPts[1].y) {
        pts.splice(1, 0, { x: pts[0].x, y: newRelY });
        pts[2].y = newRelY;
      } else {
        pts[0].y = newRelY;
      }
    }

    if (segIndex < pts.length - 2) {
      pts[segIndex + 1].y = newRelY;
    } else {
      // Last segment
      pts[pts.length - 2].y = newRelY;
    }
  }

  return {
    ...origElement,
    elbowPoints: pts,
  };
}

export function cleanAndSimplifyElbowPoints(
  pts: Point[],
  w: number,
  h: number
): Point[] {
  if (pts.length <= 2) {
    return [
      { x: 0, y: 0 },
      { x: w, y: h },
    ];
  }

  // Ensure first point is (0, 0) and last point is (w, h)
  pts[0] = { x: 0, y: 0 };
  pts[pts.length - 1] = { x: w, y: h };

  // 1. Remove duplicate adjacent points (within 2px)
  const filtered: Point[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = filtered[filtered.length - 1];
    const curr = pts[i];
    if (i === pts.length - 1) {
      filtered.push({ x: w, y: h });
    } else if (Math.hypot(curr.x - prev.x, curr.y - prev.y) > 2) {
      filtered.push({ ...curr });
    }
  }

  if (filtered.length <= 2) {
    return [
      { x: 0, y: 0 },
      { x: w, y: h },
    ];
  }

  // 2. Remove collinear points (three consecutive points in a horizontal or vertical line)
  const simplified: Point[] = [filtered[0]];
  for (let i = 1; i < filtered.length - 1; i++) {
    const prev = simplified[simplified.length - 1];
    const curr = filtered[i];
    const next = filtered[i + 1];

    const isCollinearX = Math.abs(prev.x - curr.x) < 2 && Math.abs(curr.x - next.x) < 2;
    const isCollinearY = Math.abs(prev.y - curr.y) < 2 && Math.abs(curr.y - next.y) < 2;

    if (!isCollinearX && !isCollinearY) {
      simplified.push(curr);
    }
  }
  simplified.push({ x: w, y: h });

  if (simplified.length < 2) {
    return [
      { x: 0, y: 0 },
      { x: w, y: h },
    ];
  }

  simplified[0] = { x: 0, y: 0 };
  simplified[simplified.length - 1] = { x: w, y: h };
  return simplified;
}

export function getAnchorPositionFromRatio(ratio: { x: number; y: number }): AnchorPosition {
  if (ratio.y <= 0.15) return 'top';
  if (ratio.x >= 0.85) return 'right';
  if (ratio.y >= 0.85) return 'bottom';
  if (ratio.x <= 0.15) return 'left';
  return 'center';
}

/**
 * Calculates a smart orthogonal (Manhattan) route between start and end relative points.
 * Produces crisp 90-degree elbows taking departure and arrival directions into account.
 * Relative coordinate space: start is (0, 0), end is (w, h).
 */
export function calculateSmartOrthogonalRoute(
  w: number,
  h: number,
  startAnchor?: AnchorPosition,
  endAnchor?: AnchorPosition,
  offset = 24
): Point[] {
  if (Math.abs(w) < 5 && Math.abs(h) < 5) {
    return [{ x: 0, y: 0 }, { x: w, y: h }];
  }

  // If anchors are not given, infer from dx and dy
  const effectiveStart = startAnchor && startAnchor !== 'center'
    ? startAnchor
    : Math.abs(w) >= Math.abs(h)
      ? (w >= 0 ? 'right' : 'left')
      : (h >= 0 ? 'bottom' : 'top');

  const effectiveEnd = endAnchor && endAnchor !== 'center'
    ? endAnchor
    : Math.abs(w) >= Math.abs(h)
      ? (w >= 0 ? 'left' : 'right')
      : (h >= 0 ? 'top' : 'bottom');

  const pts: Point[] = [{ x: 0, y: 0 }];
  const isStartHorizontal = effectiveStart === 'left' || effectiveStart === 'right';
  const isEndHorizontal = effectiveEnd === 'left' || effectiveEnd === 'right';

  const depOffset = Math.min(offset, Math.max(12, Math.abs(isStartHorizontal ? w : h) * 0.35));
  const arrOffset = Math.min(offset, Math.max(12, Math.abs(isEndHorizontal ? w : h) * 0.35));

  let depX = 0;
  let depY = 0;
  if (effectiveStart === 'right') depX = depOffset;
  else if (effectiveStart === 'left') depX = -depOffset;
  else if (effectiveStart === 'bottom') depY = depOffset;
  else if (effectiveStart === 'top') depY = -depOffset;

  let arrX = w;
  let arrY = h;
  if (effectiveEnd === 'right') arrX = w + arrOffset;
  else if (effectiveEnd === 'left') arrX = w - arrOffset;
  else if (effectiveEnd === 'bottom') arrY = h + arrOffset;
  else if (effectiveEnd === 'top') arrY = h - arrOffset;

  if (isStartHorizontal && isEndHorizontal) {
    const midX = Math.round(w / 2);
    if ((effectiveStart === 'right' && w > 0 && effectiveEnd === 'left') ||
        (effectiveStart === 'left' && w < 0 && effectiveEnd === 'right')) {
      pts.push({ x: midX, y: 0 });
      pts.push({ x: midX, y: h });
    } else {
      pts.push({ x: depX, y: 0 });
      const midY = Math.round(h / 2);
      pts.push({ x: depX, y: midY });
      pts.push({ x: arrX, y: midY });
      pts.push({ x: arrX, y: h });
    }
  } else if (!isStartHorizontal && !isEndHorizontal) {
    const midY = Math.round(h / 2);
    if ((effectiveStart === 'bottom' && h > 0 && effectiveEnd === 'top') ||
        (effectiveStart === 'top' && h < 0 && effectiveEnd === 'bottom')) {
      pts.push({ x: 0, y: midY });
      pts.push({ x: w, y: midY });
    } else {
      pts.push({ x: 0, y: depY });
      const midX = Math.round(w / 2);
      pts.push({ x: midX, y: depY });
      pts.push({ x: midX, y: arrY });
      pts.push({ x: w, y: arrY });
    }
  } else if (isStartHorizontal && !isEndHorizontal) {
    pts.push({ x: w, y: 0 });
  } else {
    pts.push({ x: 0, y: h });
  }

  pts.push({ x: w, y: h });
  return cleanAndSimplifyElbowPoints(pts, w, h);
}

export interface ObstacleBox {
  id?: string;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Checks if two bounding boxes overlap with optional margin
 */
export function areShapesOverlapping(
  boxA?: ObstacleBox,
  boxB?: ObstacleBox,
  margin = 0
): boolean {
  if (!boxA || !boxB) return false;
  return (
    boxA.minX - margin < boxB.maxX + margin &&
    boxA.maxX + margin > boxB.minX - margin &&
    boxA.minY - margin < boxB.maxY + margin &&
    boxA.maxY + margin > boxB.minY - margin
  );
}

/**
 * Tests if an orthogonal segment (horizontal or vertical) intersects a bounding box with clearance
 */
export function segmentIntersectsBox(
  p1: Point,
  p2: Point,
  box: ObstacleBox,
  clearance = 10
): boolean {
  const bMinX = box.minX - clearance;
  const bMaxX = box.maxX + clearance;
  const bMinY = box.minY - clearance;
  const bMaxY = box.maxY + clearance;

  // Horizontal segment
  if (Math.abs(p1.y - p2.y) < 0.5) {
    const y = p1.y;
    if (y >= bMinY && y <= bMaxY) {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      if (maxX > bMinX && minX < bMaxX) {
        return true;
      }
    }
    return false;
  }

  // Vertical segment
  if (Math.abs(p1.x - p2.x) < 0.5) {
    const x = p1.x;
    if (x >= bMinX && x <= bMaxX) {
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      if (maxY > bMinY && minY < bMaxY) {
        return true;
      }
    }
    return false;
  }

  const minX = Math.min(p1.x, p2.x);
  const maxX = Math.max(p1.x, p2.x);
  const minY = Math.min(p1.y, p2.y);
  const maxY = Math.max(p1.y, p2.y);
  return maxX > bMinX && minX < bMaxX && maxY > bMinY && minY < bMaxY;
}

/**
 * Extracts obstacle bounding boxes from elements on canvas, excluding specific element IDs
 * If a frame contains both start and end points, it is excluded so it doesn't block the arrow inside.
 */
export function getObstaclesFromElements(
  allElements: CanvasElement[],
  excludeIds: string[] = [],
  startPoint?: Point,
  endPoint?: Point
): ObstacleBox[] {
  const excludeSet = new Set(excludeIds);
  const obstacles: ObstacleBox[] = [];

  for (const el of allElements) {
    if (excludeSet.has(el.id)) continue;
    if (el.type === 'arrow' || el.type === 'line' || el.type === 'freedraw') continue;
    const bbox = getElementBoundingBox(el);
    if (bbox.width <= 6 || bbox.height <= 6) continue;

    // If element is a frame and contains BOTH start and end points,
    // the shapes inside the frame are connected — the frame boundary must NOT block the arrow!
    if (el.type === 'frame' && startPoint && endPoint) {
      const containsStart =
        startPoint.x >= bbox.minX &&
        startPoint.x <= bbox.maxX &&
        startPoint.y >= bbox.minY &&
        startPoint.y <= bbox.maxY;
      const containsEnd =
        endPoint.x >= bbox.minX &&
        endPoint.x <= bbox.maxX &&
        endPoint.y >= bbox.minY &&
        endPoint.y <= bbox.maxY;
      if (containsStart && containsEnd) {
        continue;
      }
    }

    obstacles.push({
      id: el.id,
      minX: bbox.minX,
      minY: bbox.minY,
      maxX: bbox.maxX,
      maxY: bbox.maxY,
    });
  }

  return obstacles;
}

/**
 * Calculates a smart connector orthogonal route that automatically finds paths between two shapes
 * and cleanly avoids overlapping intermediate elements on the canvas.
 * Uses an Orthogonal Visibility Graph A* algorithm with corridor awareness and bend minimization.
 */
export function calculateSmartObstacleAvoidanceRoute(
  startWorld: Point,
  endWorld: Point,
  obstacles: ObstacleBox[] = [],
  startAnchor?: AnchorPosition,
  endAnchor?: AnchorPosition,
  sourceBox?: ObstacleBox,
  targetBox?: ObstacleBox,
  clearance = 20
): Point[] {
  const sx = startWorld.x;
  const sy = startWorld.y;
  const ex = endWorld.x;
  const ey = endWorld.y;
  const w = ex - sx;
  const h = ey - sy;

  if (Math.abs(w) < 4 && Math.abs(h) < 4) {
    return [{ x: 0, y: 0 }, { x: w, y: h }];
  }

  const c = Math.max(16, clearance);

  // 1. Determine Port / Face Directions
  const inferAnchor = (pt: Point, box?: ObstacleBox, fallbackAnchor?: AnchorPosition): AnchorPosition => {
    if (fallbackAnchor && fallbackAnchor !== 'center') return fallbackAnchor;
    if (box) {
      const dRight = Math.abs(pt.x - box.maxX);
      const dLeft = Math.abs(pt.x - box.minX);
      const dTop = Math.abs(pt.y - box.minY);
      const dBottom = Math.abs(pt.y - box.maxY);
      const minD = Math.min(dRight, dLeft, dTop, dBottom);
      if (minD === dRight) return 'right';
      if (minD === dLeft) return 'left';
      if (minD === dBottom) return 'bottom';
      return 'top';
    }
    return Math.abs(w) >= Math.abs(h) ? (w >= 0 ? 'right' : 'left') : (h >= 0 ? 'bottom' : 'top');
  };

  const effectiveStart = inferAnchor(startWorld, sourceBox, startAnchor);
  const effectiveEnd = inferAnchor(endWorld, targetBox, endAnchor);

  // 2. Overlapping Shapes (source & target tightly abutting or intersecting)
  if (sourceBox && targetBox && areShapesOverlapping(sourceBox, targetBox, 6)) {
    const unionMinX = Math.min(sourceBox.minX, targetBox.minX) - c;
    const unionMaxX = Math.max(sourceBox.maxX, targetBox.maxX) + c;
    const unionMinY = Math.min(sourceBox.minY, targetBox.minY) - c;
    const unionMaxY = Math.max(sourceBox.maxY, targetBox.maxY) + c;

    const pts: Point[] = [startWorld];
    if (effectiveStart === 'top' || effectiveEnd === 'top') {
      pts.push({ x: sx, y: unionMinY });
      pts.push({ x: ex, y: unionMinY });
    } else if (effectiveStart === 'bottom' || effectiveEnd === 'bottom') {
      pts.push({ x: sx, y: unionMaxY });
      pts.push({ x: ex, y: unionMaxY });
    } else if (effectiveStart === 'left' || effectiveEnd === 'left') {
      pts.push({ x: unionMinX, y: sy });
      pts.push({ x: unionMinX, y: ey });
    } else {
      pts.push({ x: unionMaxX, y: sy });
      pts.push({ x: unionMaxX, y: ey });
    }
    pts.push(endWorld);
    return cleanAndSimplifyElbowPoints(pts.map((p) => ({ x: p.x - sx, y: p.y - sy })), w, h);
  }

  // 3. Compute departure stub (dep) and arrival stub (arr)
  let depX = sx;
  let depY = sy;
  if (effectiveStart === 'right') depX = (sourceBox ? sourceBox.maxX : sx) + c;
  else if (effectiveStart === 'left') depX = (sourceBox ? sourceBox.minX : sx) - c;
  else if (effectiveStart === 'bottom') depY = (sourceBox ? sourceBox.maxY : sy) + c;
  else if (effectiveStart === 'top') depY = (sourceBox ? sourceBox.minY : sy) - c;

  let arrX = ex;
  let arrY = ey;
  if (effectiveEnd === 'left') arrX = (targetBox ? targetBox.minX : ex) - c;
  else if (effectiveEnd === 'right') arrX = (targetBox ? targetBox.maxX : ex) + c;
  else if (effectiveEnd === 'top') arrY = (targetBox ? targetBox.minY : ey) - c;
  else if (effectiveEnd === 'bottom') arrY = (targetBox ? targetBox.maxY : ey) + c;

  const depPoint: Point = { x: depX, y: depY };
  const arrPoint: Point = { x: arrX, y: arrY };

  // 4. Filter Relevant Obstacles
  const pad = 160;
  const boundMinX = Math.min(sx, ex, depX, arrX) - pad;
  const boundMaxX = Math.max(sx, ex, depX, arrX) + pad;
  const boundMinY = Math.min(sy, ey, depY, arrY) - pad;
  const boundMaxY = Math.max(sy, ey, depY, arrY) + pad;

  const relevantObstacles = obstacles.filter((obs) => {
    if (sourceBox && obs.id && obs.id === sourceBox.id) return false;
    if (targetBox && obs.id && obs.id === targetBox.id) return false;
    return (
      obs.maxX >= boundMinX &&
      obs.minX <= boundMaxX &&
      obs.maxY >= boundMinY &&
      obs.minY <= boundMaxY
    );
  });

  // Collision checking function with safety clearance
  const isSegmentBlocked = (p1: Point, p2: Point): boolean => {
    const margin = c * 0.75;
    for (const obs of relevantObstacles) {
      if (segmentIntersectsBox(p1, p2, obs, margin)) {
        return true;
      }
    }
    // Check collision with sourceBox (except initial departure from startWorld)
    if (sourceBox) {
      const isInitialDep =
        (Math.abs(p1.x - sx) < 1 && Math.abs(p1.y - sy) < 1) ||
        (Math.abs(p2.x - sx) < 1 && Math.abs(p2.y - sy) < 1);
      if (!isInitialDep && segmentIntersectsBox(p1, p2, sourceBox, margin * 0.5)) {
        return true;
      }
    }
    // Check collision with targetBox (except final arrival to endWorld)
    if (targetBox) {
      const isFinalArr =
        (Math.abs(p1.x - ex) < 1 && Math.abs(p1.y - ey) < 1) ||
        (Math.abs(p2.x - ex) < 1 && Math.abs(p2.y - ey) < 1);
      if (!isFinalArr && segmentIntersectsBox(p1, p2, targetBox, margin * 0.5)) {
        return true;
      }
    }
    return false;
  };

  // 5. Test Quick Candidate Routes (0 to 2 bends)
  // If a direct standard route is free of obstacles, use it!
  const isPathClear = (path: Point[]): boolean => {
    for (let i = 0; i < path.length - 1; i++) {
      if (isSegmentBlocked(path[i], path[i + 1])) return false;
    }
    return true;
  };

  const candidates: Point[][] = [];

  // Candidate A: Default orthogonal route
  const defaultRelRoute = calculateSmartOrthogonalRoute(w, h, effectiveStart, effectiveEnd, c);
  const defaultWorldRoute = defaultRelRoute.map((p) => ({ x: sx + p.x, y: sy + p.y }));
  candidates.push(defaultWorldRoute);

  // Candidate B: Mid-X channel
  candidates.push([
    startWorld,
    depPoint,
    { x: Math.round((depX + arrX) / 2), y: depY },
    { x: Math.round((depX + arrX) / 2), y: arrY },
    arrPoint,
    endWorld,
  ]);

  // Candidate C: Mid-Y channel
  candidates.push([
    startWorld,
    depPoint,
    { x: depX, y: Math.round((depY + arrY) / 2) },
    { x: arrX, y: Math.round((depY + arrY) / 2) },
    arrPoint,
    endWorld,
  ]);

  // Candidate D: Corner at (depX, arrY)
  candidates.push([startWorld, depPoint, { x: depX, y: arrY }, arrPoint, endWorld]);

  // Candidate E: Corner at (arrX, depY)
  candidates.push([startWorld, depPoint, { x: arrX, y: depY }, arrPoint, endWorld]);

  for (const cand of candidates) {
    if (isPathClear(cand)) {
      const relPts = cand.map((p) => ({ x: p.x - sx, y: p.y - sy }));
      return cleanAndSimplifyElbowPoints(relPts, w, h);
    }
  }

  // 6. Orthogonal Visibility Graph A* Search
  // If all direct candidates collide with intermediate elements, navigate channels around them.
  const rawX = [sx, ex, depX, arrX];
  const rawY = [sy, ey, depY, arrY];

  if (sourceBox) {
    rawX.push(sourceBox.minX - c, sourceBox.maxX + c);
    rawY.push(sourceBox.minY - c, sourceBox.maxY + c);
  }
  if (targetBox) {
    rawX.push(targetBox.minX - c, targetBox.maxX + c);
    rawY.push(targetBox.minY - c, targetBox.maxY + c);
  }

  for (const obs of relevantObstacles) {
    rawX.push(obs.minX - c, obs.maxX + c, Math.round((obs.minX + obs.maxX) / 2));
    rawY.push(obs.minY - c, obs.maxY + c, Math.round((obs.minY + obs.maxY) / 2));
  }

  // Midpoint channels between adjacent obstacle boundaries
  for (let i = 0; i < relevantObstacles.length; i++) {
    for (let j = i + 1; j < relevantObstacles.length; j++) {
      const o1 = relevantObstacles[i];
      const o2 = relevantObstacles[j];
      if (o2.minX > o1.maxX + 12) rawX.push(Math.round((o1.maxX + o2.minX) / 2));
      if (o1.minX > o2.maxX + 12) rawX.push(Math.round((o2.maxX + o1.minX) / 2));
      if (o2.minY > o1.maxY + 12) rawY.push(Math.round((o1.maxY + o2.minY) / 2));
      if (o1.minY > o2.maxY + 12) rawY.push(Math.round((o2.maxY + o1.minY) / 2));
    }
  }

  // Outer detour corridors guaranteed to bypass all obstacles
  const allMinX = Math.min(...rawX);
  const allMaxX = Math.max(...rawX);
  const allMinY = Math.min(...rawY);
  const allMaxY = Math.max(...rawY);

  rawX.push(allMinX - c * 1.5, allMaxX + c * 1.5);
  rawY.push(allMinY - c * 1.5, allMaxY + c * 1.5);

  const clusterCoords = (coords: number[], mergeDist = 5): number[] => {
    const sorted = [...new Set(coords)].sort((a, b) => a - b);
    const result: number[] = [];
    for (const val of sorted) {
      if (result.length === 0 || Math.abs(val - result[result.length - 1]) > mergeDist) {
        result.push(val);
      }
    }
    return result;
  };

  const xGrid = clusterCoords(rawX);
  const yGrid = clusterCoords(rawY);

  // Ensure exact coordinates for dep and arr are in the grid
  const ensureCoord = (grid: number[], targetVal: number) => {
    if (!grid.some((val) => Math.abs(val - targetVal) < 3)) {
      grid.push(targetVal);
      grid.sort((a, b) => a - b);
    }
  };
  ensureCoord(xGrid, depX);
  ensureCoord(xGrid, arrX);
  ensureCoord(yGrid, depY);
  ensureCoord(yGrid, arrY);

  interface VisNode {
    x: number;
    y: number;
    g: number;
    h: number;
    f: number;
    dir?: 'h' | 'v';
    parent?: VisNode;
  }

  const startNode: VisNode = {
    x: depX,
    y: depY,
    g: 0,
    h: Math.abs(arrX - depX) + Math.abs(arrY - depY),
    f: Math.abs(arrX - depX) + Math.abs(arrY - depY),
    dir: effectiveStart === 'left' || effectiveStart === 'right' ? 'h' : 'v',
  };

  const openList: VisNode[] = [startNode];
  const closedSet = new Set<string>();
  const makeKey = (x: number, y: number, dir?: string) =>
    `${Math.round(x)},${Math.round(y)},${dir || ''}`;

  let bestGoal: VisNode | null = null;
  let iters = 0;
  const maxIters = 700;

  while (openList.length > 0 && iters++ < maxIters) {
    openList.sort((a, b) => a.f - b.f);
    const curr = openList.shift()!;

    if (Math.abs(curr.x - arrX) < 4 && Math.abs(curr.y - arrY) < 4) {
      bestGoal = curr;
      break;
    }

    const key = makeKey(curr.x, curr.y, curr.dir);
    if (closedSet.has(key)) continue;
    closedSet.add(key);

    // Expand in 4 cardinal directions via Orthogonal Ray Marching
    const rayNeighbors: { x: number; y: number; dir: 'h' | 'v' }[] = [];

    // Horizontal Right (+X)
    for (const gx of xGrid) {
      if (gx <= curr.x + 2) continue;
      const targetPt = { x: gx, y: curr.y };
      if (isSegmentBlocked(curr, targetPt)) {
        break; // Obstacle blocks ray from going further right
      }
      rayNeighbors.push({ x: gx, y: curr.y, dir: 'h' });
    }

    // Horizontal Left (-X)
    for (let i = xGrid.length - 1; i >= 0; i--) {
      const gx = xGrid[i];
      if (gx >= curr.x - 2) continue;
      const targetPt = { x: gx, y: curr.y };
      if (isSegmentBlocked(curr, targetPt)) {
        break;
      }
      rayNeighbors.push({ x: gx, y: curr.y, dir: 'h' });
    }

    // Vertical Down (+Y)
    for (const gy of yGrid) {
      if (gy <= curr.y + 2) continue;
      const targetPt = { x: curr.x, y: gy };
      if (isSegmentBlocked(curr, targetPt)) {
        break;
      }
      rayNeighbors.push({ x: curr.x, y: gy, dir: 'v' });
    }

    // Vertical Up (-Y)
    for (let i = yGrid.length - 1; i >= 0; i--) {
      const gy = yGrid[i];
      if (gy >= curr.y - 2) continue;
      const targetPt = { x: curr.x, y: gy };
      if (isSegmentBlocked(curr, targetPt)) {
        break;
      }
      rayNeighbors.push({ x: curr.x, y: gy, dir: 'v' });
    }

    for (const nb of rayNeighbors) {
      const nbKey = makeKey(nb.x, nb.y, nb.dir);
      if (closedSet.has(nbKey)) continue;

      const dist = Math.abs(nb.x - curr.x) + Math.abs(nb.y - curr.y);
      const isTurn = curr.dir && curr.dir !== nb.dir;
      // Strong turn penalty: favors paths with 2-4 clean bends over erratic zig-zags
      const turnPenalty = isTurn ? 80 : 0;
      const g = curr.g + dist + turnPenalty;
      const h = Math.abs(arrX - nb.x) + Math.abs(arrY - nb.y);

      openList.push({
        x: nb.x,
        y: nb.y,
        g,
        h,
        f: g + h,
        dir: nb.dir,
        parent: curr,
      });
    }
  }

  if (bestGoal) {
    const rawPath: Point[] = [endWorld, arrPoint];
    let step: VisNode | undefined = bestGoal;
    while (step) {
      rawPath.push({ x: step.x, y: step.y });
      step = step.parent;
    }
    rawPath.push(startWorld);
    rawPath.reverse();

    // Collinear reduction
    const simplified: Point[] = [rawPath[0]];
    for (let i = 1; i < rawPath.length - 1; i++) {
      const prev = simplified[simplified.length - 1];
      const p = rawPath[i];
      const next = rawPath[i + 1];

      const isCollinearX = Math.abs(prev.x - p.x) < 2 && Math.abs(p.x - next.x) < 2;
      const isCollinearY = Math.abs(prev.y - p.y) < 2 && Math.abs(p.y - next.y) < 2;
      if (!isCollinearX && !isCollinearY) {
        simplified.push(p);
      }
    }
    simplified.push(rawPath[rawPath.length - 1]);

    const relPts = simplified.map((p) => ({ x: p.x - sx, y: p.y - sy }));
    return cleanAndSimplifyElbowPoints(relPts, w, h);
  }

  // 7. Outer Envelope Bypass Fallback (Guaranteed to avoid all obstacles)
  let detourMinX = Infinity;
  let detourMaxX = -Infinity;
  let detourMinY = Infinity;
  let detourMaxY = -Infinity;

  for (const obs of relevantObstacles) {
    if (obs.minX < detourMinX) detourMinX = obs.minX;
    if (obs.maxX > detourMaxX) detourMaxX = obs.maxX;
    if (obs.minY < detourMinY) detourMinY = obs.minY;
    if (obs.maxY > detourMaxY) detourMaxY = obs.maxY;
  }

  const detourTopY = detourMinY - c - sy;
  const detourBottomY = detourMaxY + c - sy;
  const detourLeftX = detourMinX - c - sx;
  const detourRightX = detourMaxX + c - sx;

  // Decide whether top/bottom or left/right bypass is shorter
  const distY = Math.min(Math.abs(detourTopY), Math.abs(detourBottomY));
  const distX = Math.min(Math.abs(detourLeftX), Math.abs(detourRightX));

  const fallbackDetour: Point[] = [{ x: 0, y: 0 }];

  if (distY <= distX) {
    const chosenY = Math.abs(detourTopY) <= Math.abs(detourBottomY) ? detourTopY : detourBottomY;
    fallbackDetour.push({ x: 0, y: chosenY });
    fallbackDetour.push({ x: w, y: chosenY });
  } else {
    const chosenX = Math.abs(detourLeftX) <= Math.abs(detourRightX) ? detourLeftX : detourRightX;
    fallbackDetour.push({ x: chosenX, y: 0 });
    fallbackDetour.push({ x: chosenX, y: h });
  }
  fallbackDetour.push({ x: w, y: h });

  return cleanAndSimplifyElbowPoints(fallbackDetour, w, h);
}

export function removeElbowSegment(
  origElement: CanvasElement,
  segIndex: number
): CanvasElement {
  const origPts = getElbowPoints(origElement);
  if (origPts.length <= 2) {
    return origElement;
  }
  const w = origElement.width;
  const h = origElement.height;
  const numSegs = origPts.length - 1;

  if (segIndex < 0 || segIndex >= numSegs) {
    return origElement;
  }

  // If there are 3 points (2 segments: L-shape), removing any segment makes it a straight line (2 points)
  if (origPts.length === 3) {
    return {
      ...origElement,
      elbowPoints: [
        { x: 0, y: 0 },
        { x: w, y: h },
      ],
    };
  }

  // If 4 points (3 segments)
  if (origPts.length === 4) {
    const p1 = origPts[1];
    const startsVertical = Math.abs(p1.x) < Math.abs(p1.y);

    if (segIndex === 0) {
      // Remove first segment: start in the other orientation
      const corner = startsVertical ? { x: w, y: 0 } : { x: 0, y: h };
      return {
        ...origElement,
        elbowPoints: [{ x: 0, y: 0 }, corner, { x: w, y: h }],
      };
    } else if (segIndex === 2) {
      // Remove last segment: end in the other orientation
      const corner = startsVertical ? { x: 0, y: h } : { x: w, y: 0 };
      return {
        ...origElement,
        elbowPoints: [{ x: 0, y: 0 }, corner, { x: w, y: h }],
      };
    } else {
      // segIndex === 1 (middle segment): collapse to L-shape
      const corner = startsVertical ? { x: 0, y: h } : { x: w, y: 0 };
      return {
        ...origElement,
        elbowPoints: [{ x: 0, y: 0 }, corner, { x: w, y: h }],
      };
    }
  }

  // 5 or more points (4 or more segments)
  let newPts = origPts.map((p) => ({ ...p }));
  const pA = newPts[segIndex];
  const pB = newPts[segIndex + 1];
  const isVert = Math.abs(pA.x - pB.x) < Math.abs(pA.y - pB.y);

  if (segIndex === 0) {
    // First segment removed
    if (isVert) {
      newPts[2].y = 0;
    } else {
      newPts[2].x = 0;
    }
    newPts.splice(1, 1);
  } else if (segIndex === numSegs - 1) {
    // Last segment removed
    const lastIdx = newPts.length - 1;
    if (isVert) {
      newPts[lastIdx - 2].y = h;
    } else {
      newPts[lastIdx - 2].x = w;
    }
    newPts.splice(lastIdx - 1, 1);
  } else {
    // Intermediate segment removed
    if (isVert) {
      if (segIndex + 2 < newPts.length - 1) {
        const targetY = newPts[segIndex - 1].y;
        newPts[segIndex + 2].y = targetY;
        newPts.splice(segIndex, 2);
      } else {
        newPts[segIndex - 1].y = h;
        newPts.splice(segIndex, 2);
      }
    } else {
      if (segIndex + 2 < newPts.length - 1) {
        const targetX = newPts[segIndex - 1].x;
        newPts[segIndex + 2].x = targetX;
        newPts.splice(segIndex, 2);
      } else {
        newPts[segIndex - 1].x = w;
        newPts.splice(segIndex, 2);
      }
    }
  }

  newPts = cleanAndSimplifyElbowPoints(newPts, w, h);

  return {
    ...origElement,
    elbowPoints: newPts,
  };
}

export function getArrowHandleAtPoint(
  element: CanvasElement,
  point: Point,
  zoom: number,
  isElementSelected?: boolean
): ArrowHandleType | null {
  if (element.type !== 'arrow' && element.type !== 'line') return null;

  const hitRadius = Math.max(18, 18 / zoom);

  if (element.arrowType === 'elbow') {
    const pts = getElbowPoints(element);
    const start = { x: element.x + pts[0].x, y: element.y + pts[0].y };
    const end = {
      x: element.x + pts[pts.length - 1].x,
      y: element.y + pts[pts.length - 1].y,
    };

    if (distance(point.x, point.y, start.x, start.y) <= hitRadius) {
      return 'start';
    }
    if (distance(point.x, point.y, end.x, end.y) <= hitRadius) {
      return 'end';
    }

    // Check segment midpoint handles (purple circles)
    const segHandles = getElbowSegmentHandles(element);
    for (const sh of segHandles) {
      if (distance(point.x, point.y, sh.worldPoint.x, sh.worldPoint.y) <= hitRadius) {
        return `segment-${sh.segmentIndex}`;
      }
    }

    return null;
  }

  const { start, mid, end } = getArrowPoints(element);

  // Check middle curvature handle (the circle on the curve) with generous hit area
  const midHitRadius = Math.max(22, 22 / zoom);
  if (distance(point.x, point.y, mid.x, mid.y) <= midHitRadius) {
    return 'mid';
  }
  if (distance(point.x, point.y, start.x, start.y) <= hitRadius) {
    return 'start';
  }
  if (distance(point.x, point.y, end.x, end.y) <= hitRadius) {
    return 'end';
  }

  return null;
}

export function findArrowHandleUnderPoint(
  elements: CanvasElement[],
  point: Point,
  zoom: number,
  selectedId?: string | null
): { element: CanvasElement; handle: ArrowHandleType } | null {
  // If an element is currently selected and is an arrow/line, check it FIRST!
  if (selectedId) {
    const selectedEl = elements.find((el) => el.id === selectedId);
    if (selectedEl && !selectedEl.locked && (selectedEl.type === 'arrow' || selectedEl.type === 'line')) {
      const handle = getArrowHandleAtPoint(selectedEl, point, zoom, true);
      if (handle) {
        return { element: selectedEl, handle };
      }
    }
  }

  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.locked) continue;
    if (el.type === 'arrow' || el.type === 'line') {
      const isSel = el.id === selectedId;
      const handle = getArrowHandleAtPoint(el, point, zoom, isSel);
      if (handle) {
        return { element: el, handle };
      }
    }
  }
  return null;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function getElementBoundingBox(element: CanvasElement): BoundingBox {
  const baseBox = getElementBaseBoundingBox(element);
  if (
    element.angle &&
    element.angle !== 0 &&
    element.type !== 'arrow' &&
    element.type !== 'line'
  ) {
    const cx = baseBox.minX + baseBox.width / 2;
    const cy = baseBox.minY + baseBox.height / 2;
    const corners = [
      rotatePoint({ x: baseBox.minX, y: baseBox.minY }, { x: cx, y: cy }, element.angle),
      rotatePoint({ x: baseBox.maxX, y: baseBox.minY }, { x: cx, y: cy }, element.angle),
      rotatePoint({ x: baseBox.maxX, y: baseBox.maxY }, { x: cx, y: cy }, element.angle),
      rotatePoint({ x: baseBox.minX, y: baseBox.maxY }, { x: cx, y: cy }, element.angle),
    ];
    const minX = Math.min(...corners.map((c) => c.x));
    const maxX = Math.max(...corners.map((c) => c.x));
    const minY = Math.min(...corners.map((c) => c.y));
    const maxY = Math.max(...corners.map((c) => c.y));
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(maxX - minX, 5),
      height: Math.max(maxY - minY, 5),
    };
  }
  return baseBox;
}

export function getElementBaseBoundingBox(element: CanvasElement): BoundingBox {
  if (element.type === 'freedraw' && element.points && element.points.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const pt of element.points) {
      const px = element.x + pt.x;
      const py = element.y + pt.y;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    if (minX === Infinity) {
      minX = element.x;
      maxX = element.x + (element.width || 10);
      minY = element.y;
      maxY = element.y + (element.height || 10);
    }

    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(maxX - minX, 10),
      height: Math.max(maxY - minY, 10),
    };
  }

  if (element.type === 'text') {
    const minX = element.x;
    const minY = element.y;
    const fontSize = element.fontSize || 22;
    const fontStr = getFontFamilyString(element.fontFamily);
    const text = element.text || '';

    const dims = calculateSmartTextDimensions(
      text,
      fontSize,
      fontStr,
      element.width,
      element.autoWidth,
      element.bold,
      element.italic,
      element.underline
    );

    return {
      minX,
      minY,
      maxX: minX + dims.width,
      maxY: minY + dims.height,
      width: dims.width,
      height: dims.height,
    };
  }

  if (element.type === 'arrow' || element.type === 'line') {
    if (element.arrowType === 'elbow') {
      const pts = getElbowPoints(element);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        const wx = element.x + p.x;
        const wy = element.y + p.y;
        if (wx < minX) minX = wx;
        if (wx > maxX) maxX = wx;
        if (wy < minY) minY = wy;
        if (wy > maxY) maxY = wy;
      }
      return {
        minX,
        minY,
        maxX,
        maxY,
        width: Math.max(maxX - minX, 10),
        height: Math.max(maxY - minY, 10),
      };
    }

    const { start, mid, end, cp, isCurved } = getArrowPoints(element);
    let minX = Math.min(start.x, end.x);
    let maxX = Math.max(start.x, end.x);
    let minY = Math.min(start.y, end.y);
    let maxY = Math.max(start.y, end.y);

    if (isCurved) {
      minX = Math.min(minX, mid.x, cp.x);
      maxX = Math.max(maxX, mid.x, cp.x);
      minY = Math.min(minY, mid.y, cp.y);
      maxY = Math.max(maxY, mid.y, cp.y);
    }

    if (element.text && element.text.trim().length > 0) {
      const textPos = getArrowTextPosition(element);
      const fontSize = element.fontSize || 20;
      const fontStr = getFontFamilyString(element.fontFamily);
      const dims = measureTextDimensions(element.text, fontSize, fontStr);
      const halfW = dims.width / 2 + 6;
      const halfH = dims.height / 2 + 4;
      minX = Math.min(minX, textPos.x - halfW);
      maxX = Math.max(maxX, textPos.x + halfW);
      minY = Math.min(minY, textPos.y - halfH);
      maxY = Math.max(maxY, textPos.y + halfH);
    }

    return {
      minX,
      minY,
      maxX,
      maxY,
      width: Math.max(maxX - minX, 10),
      height: Math.max(maxY - minY, 10),
    };
  }

  const minX = Math.min(element.x, element.x + element.width);
  const maxX = Math.max(element.x, element.x + element.width);
  const minY = Math.min(element.y, element.y + element.height);
  const maxY = Math.max(element.y, element.y + element.height);

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(maxX - minX, 5),
    height: Math.max(maxY - minY, 5),
  };
}

export function doesElementIntersectBox(
  element: CanvasElement,
  box: { minX: number; minY: number; maxX: number; maxY: number }
): boolean {
  const bbox = getElementBoundingBox(element);
  return (
    bbox.minX <= box.maxX &&
    bbox.maxX >= box.minX &&
    bbox.minY <= box.maxY &&
    bbox.maxY >= box.minY
  );
}

export function isPointInElement(
  point: Point,
  element: CanvasElement,
  threshold = 8,
  hitFill = false
): boolean {
  let testPoint = point;
  const isRotated = !!(
    element.angle &&
    element.angle !== 0 &&
    element.type !== 'arrow' &&
    element.type !== 'line'
  );
  const baseBox = getElementBaseBoundingBox(element);
  if (isRotated) {
    const cx = baseBox.minX + baseBox.width / 2;
    const cy = baseBox.minY + baseBox.height / 2;
    testPoint = rotatePoint(point, { x: cx, y: cy }, -element.angle!);
  }
  const { x: px, y: py } = testPoint;
  const bbox = baseBox;

  // Quick bounding box rejection test with threshold
  const topThreshold = element.type === 'frame' ? 28 : threshold;
  if (
    px < bbox.minX - threshold ||
    px > bbox.maxX + threshold ||
    py < bbox.minY - topThreshold ||
    py > bbox.maxY + threshold
  ) {
    return false;
  }

  switch (element.type) {
    case 'frame': {
      // 1. Check title area at top-left:
      const inTitle =
        px >= bbox.minX - 4 &&
        px <= bbox.minX + 220 &&
        py >= bbox.minY - 28 &&
        py <= bbox.minY + 4;
      if (inTitle) return true;

      // 2. Check inside the frame body or border
      return (
        px >= bbox.minX - threshold &&
        px <= bbox.maxX + threshold &&
        py >= bbox.minY - threshold &&
        py <= bbox.maxY + threshold
      );
    }

    case 'rectangle':
    case 'image':
    case 'sticky':
    case 'checklist': {
      if (
        hitFill ||
        element.type === 'image' ||
        element.type === 'sticky' ||
        element.type === 'checklist' ||
        (element.backgroundColor && element.backgroundColor !== 'transparent') ||
        bbox.width < 30 ||
        bbox.height < 30
      ) {
        return (
          px >= bbox.minX - threshold &&
          px <= bbox.maxX + threshold &&
          py >= bbox.minY - threshold &&
          py <= bbox.maxY + threshold
        );
      }
      const onLeft =
        Math.abs(px - bbox.minX) <= threshold && py >= bbox.minY - threshold && py <= bbox.maxY + threshold;
      const onRight =
        Math.abs(px - bbox.maxX) <= threshold && py >= bbox.minY - threshold && py <= bbox.maxY + threshold;
      const onTop =
        Math.abs(py - bbox.minY) <= threshold && px >= bbox.minX - threshold && px <= bbox.maxX + threshold;
      const onBottom =
        Math.abs(py - bbox.maxY) <= threshold && px >= bbox.minX - threshold && px <= bbox.maxX + threshold;

      return onLeft || onRight || onTop || onBottom;
    }

    case 'diamond': {
      const rx = bbox.width / 2;
      const ry = bbox.height / 2;
      if (rx === 0 || ry === 0) return false;
      const cx = bbox.minX + rx;
      const cy = bbox.minY + ry;
      const isFilled =
        hitFill ||
        (element.backgroundColor && element.backgroundColor !== 'transparent') ||
        bbox.width < 30 ||
        bbox.height < 30;
      const normalizedDist =
        Math.abs(px - cx) / (rx + threshold) +
        Math.abs(py - cy) / (ry + threshold);
      if (isFilled) {
        return normalizedDist <= 1.05;
      }
      const innerDist =
        Math.abs(px - cx) / Math.max(1, rx - threshold) +
        Math.abs(py - cy) / Math.max(1, ry - threshold);
      return normalizedDist <= 1.05 && innerDist >= 0.8;
    }

    case 'ellipse': {
      const rx = bbox.width / 2;
      const ry = bbox.height / 2;
      if (rx === 0 || ry === 0) return false;
      const cx = bbox.minX + rx;
      const cy = bbox.minY + ry;
      const isFilled =
        hitFill ||
        (element.backgroundColor && element.backgroundColor !== 'transparent') ||
        bbox.width < 30 ||
        bbox.height < 30;
      const outerDist =
        ((px - cx) / (rx + threshold)) ** 2 +
        ((py - cy) / (ry + threshold)) ** 2;
      if (isFilled) {
        return outerDist <= 1.0;
      }
      const innerDist =
        ((px - cx) / Math.max(1, rx - threshold)) ** 2 +
        ((py - cy) / Math.max(1, ry - threshold)) ** 2;
      return outerDist <= 1.0 && innerDist >= 0.65;
    }

    case 'line':
    case 'arrow': {
      const effThreshold = threshold + (element.strokeWidth || 2) / 2;
      // Check if point hits arrow text box
      if (element.text && element.text.trim().length > 0) {
        const textPos = getArrowTextPosition(element);
        const fontSize = element.fontSize || 20;
        const fontStr = getFontFamilyString(element.fontFamily);
        const dims = measureTextDimensions(element.text, fontSize, fontStr);
        const padX = effThreshold + 6;
        const padY = effThreshold + 4;
        if (
          px >= textPos.x - dims.width / 2 - padX &&
          px <= textPos.x + dims.width / 2 + padX &&
          py >= textPos.y - dims.height / 2 - padY &&
          py <= textPos.y + dims.height / 2 + padY
        ) {
          return true;
        }
      }

      if (element.arrowType === 'elbow') {
        const pts = getElbowPoints(element);
        for (let i = 0; i < pts.length - 1; i++) {
          const p1x = element.x + pts[i].x;
          const p1y = element.y + pts[i].y;
          const p2x = element.x + pts[i + 1].x;
          const p2y = element.y + pts[i + 1].y;
          if (distanceToSegment(px, py, p1x, p1y, p2x, p2y) <= effThreshold) {
            return true;
          }
        }
        return false;
      }
      const { start, mid, end, cp, isCurved } = getArrowPoints(element);
      if (isCurved) {
        return distanceToQuadraticBezier(px, py, start, cp, end) <= effThreshold;
      }
      return distanceToSegment(px, py, start.x, start.y, end.x, end.y) <= effThreshold;
    }

    case 'freedraw': {
      const effThreshold = threshold + (element.strokeWidth || 2) / 2;
      if (!element.points || element.points.length === 0) {
        return distance(px, py, element.x, element.y) <= effThreshold;
      }
      if (element.points.length === 1) {
        return (
          distance(
            px,
            py,
            element.x + element.points[0].x,
            element.y + element.points[0].y
          ) <= effThreshold
        );
      }
      for (let i = 0; i < element.points.length - 1; i++) {
        const p1 = element.points[i];
        const p2 = element.points[i + 1];
        const dist = distanceToSegment(
          px,
          py,
          element.x + p1.x,
          element.y + p1.y,
          element.x + p2.x,
          element.y + p2.y
        );
        if (dist <= effThreshold) {
          return true;
        }
      }
      return false;
    }

    case 'text': {
      return (
        px >= bbox.minX - threshold &&
        px <= bbox.maxX + threshold &&
        py >= bbox.minY - threshold &&
        py <= bbox.maxY + threshold
      );
    }

    default:
      return false;
  }
}

export type ResizeHandle = 'nw' | 'ne' | 'se' | 'sw' | 'e' | 'w';

/**
 * Calculates proportional resize for image elements, locking the aspect ratio
 * so that resizing from any corner preserves original image proportions.
 */
export function calculateImageProportionalResize(
  orig: CanvasElement,
  handle: ResizeHandle,
  worldPos: Point
): { x: number; y: number; width: number; height: number } {
  // Normalize original dimensions
  const origW = Math.abs(orig.width) || 10;
  const origH = Math.abs(orig.height) || 10;
  const origX = orig.width < 0 ? orig.x + orig.width : orig.x;
  const origY = orig.height < 0 ? orig.y + orig.height : orig.y;

  const minDim = 20;
  const minScale = minDim / Math.min(origW, origH);

  let anchorX = origX;
  let anchorY = origY;
  let vx = origW;
  let vy = origH;

  if (handle === 'se' || handle === 'e') {
    anchorX = origX;
    anchorY = origY;
    vx = origW;
    vy = origH;
  } else if (handle === 'sw' || handle === 'w') {
    anchorX = origX + origW;
    anchorY = origY;
    vx = -origW;
    vy = origH;
  } else if (handle === 'ne') {
    anchorX = origX;
    anchorY = origY + origH;
    vx = origW;
    vy = -origH;
  } else if (handle === 'nw') {
    anchorX = origX + origW;
    anchorY = origY + origH;
    vx = -origW;
    vy = -origH;
  }

  const ux = worldPos.x - anchorX;
  const uy = worldPos.y - anchorY;

  const vLenSq = vx * vx + vy * vy;
  const rawScale = vLenSq > 0 ? (ux * vx + uy * vy) / vLenSq : 1;
  const scale = Math.max(minScale, rawScale);

  let newWidth: number;
  let newHeight: number;

  if (origW >= origH) {
    newWidth = Math.max(minDim, Math.round(origW * scale));
    newHeight = Math.max(10, Math.round(newWidth * (origH / origW)));
  } else {
    newHeight = Math.max(minDim, Math.round(origH * scale));
    newWidth = Math.max(10, Math.round(newHeight * (origW / origH)));
  }

  let newX = origX;
  let newY = origY;

  if (handle === 'se' || handle === 'e') {
    newX = anchorX;
    newY = anchorY;
  } else if (handle === 'sw' || handle === 'w') {
    newX = anchorX - newWidth;
    newY = anchorY;
  } else if (handle === 'ne') {
    newX = anchorX;
    newY = anchorY - newHeight;
  } else if (handle === 'nw') {
    newX = anchorX - newWidth;
    newY = anchorY - newHeight;
  }

  return {
    x: newX,
    y: newY,
    width: newWidth,
    height: newHeight,
  };
}

export function getResizeHandleAtPoint(
  element: CanvasElement,
  point: Point,
  zoom: number
): ResizeHandle | null {
  if (element.locked) return null;
  const bbox = getElementBoundingBox(element);
  const padding = element.type === 'frame' ? 0 : 6 / zoom;
  const minX = bbox.minX - padding;
  const minY = bbox.minY - padding;
  const width = bbox.width + padding * 2;
  const height = bbox.height + padding * 2;

  const handleHitRadius = 10 / zoom;
  const edgeHitX = 12 / zoom;
  const edgeHitY = 16 / zoom;
  const midY = minY + height / 2;

  // Check middle-right (e) and middle-left (w) edge handles first
  if (
    Math.abs(point.x - (minX + width)) <= edgeHitX &&
    Math.abs(point.y - midY) <= edgeHitY
  ) {
    return 'e';
  }
  if (
    Math.abs(point.x - minX) <= edgeHitX &&
    Math.abs(point.y - midY) <= edgeHitY
  ) {
    return 'w';
  }

  const handles: { handle: ResizeHandle; x: number; y: number }[] = [
    { handle: 'nw', x: minX, y: minY },
    { handle: 'ne', x: minX + width, y: minY },
    { handle: 'se', x: minX + width, y: minY + height },
    { handle: 'sw', x: minX, y: minY + height },
  ];

  for (const h of handles) {
    if (
      Math.abs(point.x - h.x) <= handleHitRadius &&
      Math.abs(point.y - h.y) <= handleHitRadius
    ) {
      return h.handle;
    }
  }

  return null;
}

export function getFontFamilyString(fontFamily?: string): string {
  if (!fontFamily) return "'Caveat', cursive, sans-serif";
  switch (fontFamily) {
    case 'caveat':
      return "'Caveat', cursive, sans-serif";
    case 'comic-neue':
    case 'comic-shanns':
      return "'Comic Neue', cursive, monospace";
    case 'roboto-mono':
      return "'Roboto Mono', monospace";
    case 'nunito':
      return "'Nunito', sans-serif";
    case 'plus-jakarta-sans':
      return "'Plus Jakarta Sans', sans-serif";
    case 'lilita-one':
      return "'Lilita One', cursive, sans-serif";
    case 'playfair-display':
      return "'Playfair Display', serif";
    case 'sans-serif':
      return "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    case 'monospace':
      return "'Roboto Mono', ui-monospace, monospace";
    case 'serif':
      return "'Playfair Display', Georgia, serif";
    case 'excalifont':
      return "'Caveat', cursive, sans-serif";
    default: {
      if (fontFamily.includes(',') || fontFamily.includes("'") || fontFamily.includes('"')) {
        return fontFamily;
      }
      const customCss = getCustomFontCss(fontFamily);
      if (customCss) return customCss;

      if (fontFamily.startsWith('custom-')) {
        const cleanName = fontFamily.replace(/^custom-/, '').replace(/-/g, ' ');
        return `'${cleanName}', sans-serif`;
      }
      return `'${fontFamily}', sans-serif`;
    }
  }
}

export function measureTextDimensions(
  text: string,
  fontSize: number,
  fontFamily?: string
): { width: number; height: number } {
  const fontCss = fontFamily
    ? (fontFamily.includes(',') || fontFamily.includes("'")
        ? fontFamily
        : getFontFamilyString(fontFamily))
    : getFontFamilyString();

  if (typeof document === 'undefined') {
    return { width: Math.max(40, text.length * fontSize * 0.6), height: fontSize * 1.35 };
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const lines = text.split('\n');
  const lineHeight = fontSize * 1.35;
  const height = Math.max(lineHeight, lines.length * lineHeight);

  if (ctx) {
    ctx.font = `${fontSize}px ${fontCss}`;
    let maxWidth = 0;
    for (const line of lines) {
      const metrics = ctx.measureText(line || ' ');
      if (metrics.width > maxWidth) {
        maxWidth = metrics.width;
      }
    }
    return {
      width: Math.max(30, Math.ceil(maxWidth) + 12),
      height: Math.ceil(height),
    };
  }

  const maxLen = lines.reduce((max, l) => Math.max(max, l.length), 0);
  return {
    width: Math.max(30, maxLen * fontSize * 0.6 + 12),
    height: Math.ceil(height),
  };
}

/**
 * Checks whether a given point (px, py) is inside or directly on the text box of an arrow/line.
 */
export function isPointInArrowText(
  element: CanvasElement,
  point: Point,
  threshold: number = 8
): boolean {
  if (!element.text || element.text.trim().length === 0) return false;
  if (element.type !== 'arrow' && element.type !== 'line') return false;

  const textPos = getArrowTextPosition(element);
  const fontSize = element.fontSize || 20;
  const fontStr = getFontFamilyString(element.fontFamily);
  const dims = measureTextDimensions(element.text, fontSize, fontStr);
  const padX = threshold + 8;
  const padY = threshold + 6;

  return (
    point.x >= textPos.x - dims.width / 2 - padX &&
    point.x <= textPos.x + dims.width / 2 + padX &&
    point.y >= textPos.y - dims.height / 2 - padY &&
    point.y <= textPos.y + dims.height / 2 + padY
  );
}

export interface ShapeSnapPoint {
  id: string;
  elementId: string;
  point: Point;
  anchorRatio: { x: number; y: number };
  name: string;
  anchor?: AnchorPosition;
  isPrimary?: boolean;
}

export function isBindableElement(element: CanvasElement): boolean {
  // rectangle, diamond, ellipse, text, sticky, checklist, and custom flowchart shapes
  return (
    element.type === 'rectangle' ||
    element.type === 'diamond' ||
    element.type === 'ellipse' ||
    element.type === 'text' ||
    element.type === 'sticky' ||
    element.type === 'checklist' ||
    Boolean(element.customShape)
  );
}

export function getElementSnapPoints(element: CanvasElement): ShapeSnapPoint[] {
  if (!isBindableElement(element)) return [];
  const bbox = getElementBoundingBox(element);
  const { minX, minY, maxX, maxY, width, height } = bbox;
  const midX = minX + width / 2;
  const midY = minY + height / 2;

  // 1. RECTANGLE (2) & TEXT (8) & STICKY & CHECKLIST: Corners & Edge Middles (8 outer points)
  if (element.type === 'rectangle' || element.type === 'text' || element.type === 'sticky' || element.type === 'checklist') {
    return [
      // 4 Corners (köşede)
      {
        id: `${element.id}-tl`,
        elementId: element.id,
        point: { x: minX, y: minY },
        anchorRatio: { x: 0, y: 0 },
        name: 'tl',
        isPrimary: true,
      },
      {
        id: `${element.id}-tr`,
        elementId: element.id,
        point: { x: maxX, y: minY },
        anchorRatio: { x: 1, y: 0 },
        name: 'tr',
        isPrimary: true,
      },
      {
        id: `${element.id}-br`,
        elementId: element.id,
        point: { x: maxX, y: maxY },
        anchorRatio: { x: 1, y: 1 },
        name: 'br',
        isPrimary: true,
      },
      {
        id: `${element.id}-bl`,
        elementId: element.id,
        point: { x: minX, y: maxY },
        anchorRatio: { x: 0, y: 1 },
        name: 'bl',
        isPrimary: true,
      },
      // 4 Edge Middles (ortada)
      {
        id: `${element.id}-tc`,
        elementId: element.id,
        point: { x: midX, y: minY },
        anchorRatio: { x: 0.5, y: 0 },
        name: 'tc',
        isPrimary: true,
      },
      {
        id: `${element.id}-mr`,
        elementId: element.id,
        point: { x: maxX, y: midY },
        anchorRatio: { x: 1, y: 0.5 },
        name: 'mr',
        isPrimary: true,
      },
      {
        id: `${element.id}-bc`,
        elementId: element.id,
        point: { x: midX, y: maxY },
        anchorRatio: { x: 0.5, y: 1 },
        name: 'bc',
        isPrimary: true,
      },
      {
        id: `${element.id}-ml`,
        elementId: element.id,
        point: { x: minX, y: midY },
        anchorRatio: { x: 0, y: 0.5 },
        name: 'ml',
        isPrimary: true,
      },
    ];
  }

  // 2. DIAMOND (3): Vertices & Edge Middles on perimeter
  if (element.type === 'diamond') {
    return [
      // 4 Vertices (köşede)
      {
        id: `${element.id}-tc`,
        elementId: element.id,
        point: { x: midX, y: minY },
        anchorRatio: { x: 0.5, y: 0 },
        name: 'tc',
        isPrimary: true,
      },
      {
        id: `${element.id}-mr`,
        elementId: element.id,
        point: { x: maxX, y: midY },
        anchorRatio: { x: 1, y: 0.5 },
        name: 'mr',
        isPrimary: true,
      },
      {
        id: `${element.id}-bc`,
        elementId: element.id,
        point: { x: midX, y: maxY },
        anchorRatio: { x: 0.5, y: 1 },
        name: 'bc',
        isPrimary: true,
      },
      {
        id: `${element.id}-ml`,
        elementId: element.id,
        point: { x: minX, y: midY },
        anchorRatio: { x: 0, y: 0.5 },
        name: 'ml',
        isPrimary: true,
      },
      // 4 Edge Midpoints along sides (ortada)
      {
        id: `${element.id}-edge-tl`,
        elementId: element.id,
        point: { x: minX + width * 0.25, y: minY + height * 0.25 },
        anchorRatio: { x: 0.25, y: 0.25 },
        name: 'edge-tl',
        isPrimary: false,
      },
      {
        id: `${element.id}-edge-tr`,
        elementId: element.id,
        point: { x: minX + width * 0.75, y: minY + height * 0.25 },
        anchorRatio: { x: 0.75, y: 0.25 },
        name: 'edge-tr',
        isPrimary: false,
      },
      {
        id: `${element.id}-edge-br`,
        elementId: element.id,
        point: { x: minX + width * 0.75, y: minY + height * 0.75 },
        anchorRatio: { x: 0.75, y: 0.75 },
        name: 'edge-br',
        isPrimary: false,
      },
      {
        id: `${element.id}-edge-bl`,
        elementId: element.id,
        point: { x: minX + width * 0.25, y: minY + height * 0.75 },
        anchorRatio: { x: 0.25, y: 0.75 },
        name: 'edge-bl',
        isPrimary: false,
      },
    ];
  }

  // 3. ELLIPSE (4): Cardinals & Diagonals along perimeter
  if (element.type === 'ellipse') {
    const rx = width / 2;
    const ry = height / 2;
    const diagFactor = 0.5 * Math.SQRT1_2;

    return [
      // 4 Cardinal Boundary Points (ortada)
      {
        id: `${element.id}-tc`,
        elementId: element.id,
        point: { x: midX, y: minY },
        anchorRatio: { x: 0.5, y: 0 },
        name: 'tc',
        isPrimary: true,
      },
      {
        id: `${element.id}-mr`,
        elementId: element.id,
        point: { x: maxX, y: midY },
        anchorRatio: { x: 1, y: 0.5 },
        name: 'mr',
        isPrimary: true,
      },
      {
        id: `${element.id}-bc`,
        elementId: element.id,
        point: { x: midX, y: maxY },
        anchorRatio: { x: 0.5, y: 1 },
        name: 'bc',
        isPrimary: true,
      },
      {
        id: `${element.id}-ml`,
        elementId: element.id,
        point: { x: minX, y: midY },
        anchorRatio: { x: 0, y: 0.5 },
        name: 'ml',
        isPrimary: true,
      },
      // 4 Diagonal Boundary Points (köşede)
      {
        id: `${element.id}-diag-tl`,
        elementId: element.id,
        point: { x: midX - rx * Math.SQRT1_2, y: midY - ry * Math.SQRT1_2 },
        anchorRatio: { x: 0.5 - diagFactor, y: 0.5 - diagFactor },
        name: 'diag-tl',
        isPrimary: false,
      },
      {
        id: `${element.id}-diag-tr`,
        elementId: element.id,
        point: { x: midX + rx * Math.SQRT1_2, y: midY - ry * Math.SQRT1_2 },
        anchorRatio: { x: 0.5 + diagFactor, y: 0.5 - diagFactor },
        name: 'diag-tr',
        isPrimary: false,
      },
      {
        id: `${element.id}-diag-br`,
        elementId: element.id,
        point: { x: midX + rx * Math.SQRT1_2, y: midY + ry * Math.SQRT1_2 },
        anchorRatio: { x: 0.5 + diagFactor, y: 0.5 + diagFactor },
        name: 'diag-br',
        isPrimary: false,
      },
      {
        id: `${element.id}-diag-bl`,
        elementId: element.id,
        point: { x: midX - rx * Math.SQRT1_2, y: midY + ry * Math.SQRT1_2 },
        anchorRatio: { x: 0.5 - diagFactor, y: 0.5 + diagFactor },
        name: 'diag-bl',
        isPrimary: false,
      },
    ];
  }

  // Fallback for other elements: 4 corners + 4 edge middles
  return [
    {
      id: `${element.id}-tl`,
      elementId: element.id,
      point: { x: minX, y: minY },
      anchorRatio: { x: 0, y: 0 },
      name: 'tl',
      isPrimary: true,
    },
    {
      id: `${element.id}-tr`,
      elementId: element.id,
      point: { x: maxX, y: minY },
      anchorRatio: { x: 1, y: 0 },
      name: 'tr',
      isPrimary: true,
    },
    {
      id: `${element.id}-br`,
      elementId: element.id,
      point: { x: maxX, y: maxY },
      anchorRatio: { x: 1, y: 1 },
      name: 'br',
      isPrimary: true,
    },
    {
      id: `${element.id}-bl`,
      elementId: element.id,
      point: { x: minX, y: maxY },
      anchorRatio: { x: 0, y: 1 },
      name: 'bl',
      isPrimary: true,
    },
    {
      id: `${element.id}-tc`,
      elementId: element.id,
      point: { x: midX, y: minY },
      anchorRatio: { x: 0.5, y: 0 },
      name: 'tc',
      isPrimary: true,
    },
    {
      id: `${element.id}-mr`,
      elementId: element.id,
      point: { x: maxX, y: midY },
      anchorRatio: { x: 1, y: 0.5 },
      name: 'mr',
      isPrimary: true,
    },
    {
      id: `${element.id}-bc`,
      elementId: element.id,
      point: { x: midX, y: maxY },
      anchorRatio: { x: 0.5, y: 1 },
      name: 'bc',
      isPrimary: true,
    },
    {
      id: `${element.id}-ml`,
      elementId: element.id,
      point: { x: minX, y: midY },
      anchorRatio: { x: 0, y: 0.5 },
      name: 'ml',
      isPrimary: true,
    },
  ];
}

export function getPointFromAnchorRatio(
  element: CanvasElement,
  anchorRatio: { x: number; y: number }
): Point {
  const bbox = getElementBoundingBox(element);
  return {
    x: bbox.minX + bbox.width * anchorRatio.x,
    y: bbox.minY + bbox.height * anchorRatio.y,
  };
}

/**
 * Calculates continuous snap point on the perimeter line connecting the shape's corner and middle points.
 * Allows arrows/lines to snap anywhere along the outer boundary.
 */
export function getPerimeterSnapPoint(
  targetPos: Point,
  element: CanvasElement,
  threshold: number
): { snapPoint: ShapeSnapPoint; targetElement: CanvasElement; distance: number } | null {
  if (!isBindableElement(element)) return null;

  const bbox = getElementBoundingBox(element);
  const { minX, minY, maxX, maxY, width, height } = bbox;
  if (width <= 0 || height <= 0) return null;

  const midX = minX + width / 2;
  const midY = minY + height / 2;

  let bestPoint: Point | null = null;
  let bestDist = Infinity;
  let bestAnchor: { x: number; y: number } = { x: 0.5, y: 0.5 };
  let edgeName = 'perimeter';

  if (element.type === 'rectangle' || element.type === 'text' || element.type === 'sticky' || element.type === 'checklist') {
    // 4 edges of the rectangle/box
    // Top edge
    const topClampedX = Math.max(minX, Math.min(maxX, targetPos.x));
    const dTop = Math.hypot(targetPos.x - topClampedX, targetPos.y - minY);
    if (dTop < bestDist) {
      bestDist = dTop;
      bestPoint = { x: topClampedX, y: minY };
      bestAnchor = { x: (topClampedX - minX) / width, y: 0 };
      edgeName = 'edge-top';
    }

    // Bottom edge
    const botClampedX = Math.max(minX, Math.min(maxX, targetPos.x));
    const dBot = Math.hypot(targetPos.x - botClampedX, targetPos.y - maxY);
    if (dBot < bestDist) {
      bestDist = dBot;
      bestPoint = { x: botClampedX, y: maxY };
      bestAnchor = { x: (botClampedX - minX) / width, y: 1 };
      edgeName = 'edge-bottom';
    }

    // Left edge
    const leftClampedY = Math.max(minY, Math.min(maxY, targetPos.y));
    const dLeft = Math.hypot(targetPos.x - minX, targetPos.y - leftClampedY);
    if (dLeft < bestDist) {
      bestDist = dLeft;
      bestPoint = { x: minX, y: leftClampedY };
      bestAnchor = { x: 0, y: (leftClampedY - minY) / height };
      edgeName = 'edge-left';
    }

    // Right edge
    const rightClampedY = Math.max(minY, Math.min(maxY, targetPos.y));
    const dRight = Math.hypot(targetPos.x - maxX, targetPos.y - rightClampedY);
    if (dRight < bestDist) {
      bestDist = dRight;
      bestPoint = { x: maxX, y: rightClampedY };
      bestAnchor = { x: 1, y: (rightClampedY - minY) / height };
      edgeName = 'edge-right';
    }
  } else if (element.type === 'diamond') {
    // 4 edges connecting vertices:
    const verts: Point[] = [
      { x: midX, y: minY },
      { x: maxX, y: midY },
      { x: midX, y: maxY },
      { x: minX, y: midY },
    ];

    for (let i = 0; i < 4; i++) {
      const p1 = verts[i];
      const p2 = verts[(i + 1) % 4];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) continue;

      const t = Math.max(0, Math.min(1, ((targetPos.x - p1.x) * dx + (targetPos.y - p1.y) * dy) / lenSq));
      const projX = p1.x + t * dx;
      const projY = p1.y + t * dy;
      const d = Math.hypot(targetPos.x - projX, targetPos.y - projY);

      if (d < bestDist) {
        bestDist = d;
        bestPoint = { x: projX, y: projY };
        bestAnchor = {
          x: Math.max(0, Math.min(1, (projX - minX) / width)),
          y: Math.max(0, Math.min(1, (projY - minY) / height)),
        };
        edgeName = `edge-diamond-${i}`;
      }
    }
  } else if (element.type === 'ellipse') {
    const rx = width / 2;
    const ry = height / 2;
    const angle = Math.atan2((targetPos.y - midY) / ry, (targetPos.x - midX) / rx);
    const projX = midX + rx * Math.cos(angle);
    const projY = midY + ry * Math.sin(angle);
    const d = Math.hypot(targetPos.x - projX, targetPos.y - projY);

    bestDist = d;
    bestPoint = { x: projX, y: projY };
    bestAnchor = {
      x: Math.max(0, Math.min(1, (projX - minX) / width)),
      y: Math.max(0, Math.min(1, (projY - minY) / height)),
    };
    edgeName = 'edge-ellipse';
  } else {
    // Fallback for general bounding box
    const topClampedX = Math.max(minX, Math.min(maxX, targetPos.x));
    const dTop = Math.hypot(targetPos.x - topClampedX, targetPos.y - minY);
    if (dTop < bestDist) {
      bestDist = dTop;
      bestPoint = { x: topClampedX, y: minY };
      bestAnchor = { x: (topClampedX - minX) / width, y: 0 };
    }
    const botClampedX = Math.max(minX, Math.min(maxX, targetPos.x));
    const dBot = Math.hypot(targetPos.x - botClampedX, targetPos.y - maxY);
    if (dBot < bestDist) {
      bestDist = dBot;
      bestPoint = { x: botClampedX, y: maxY };
      bestAnchor = { x: (botClampedX - minX) / width, y: 1 };
    }
    const leftClampedY = Math.max(minY, Math.min(maxY, targetPos.y));
    const dLeft = Math.hypot(targetPos.x - minX, targetPos.y - leftClampedY);
    if (dLeft < bestDist) {
      bestDist = dLeft;
      bestPoint = { x: minX, y: leftClampedY };
      bestAnchor = { x: 0, y: (leftClampedY - minY) / height };
    }
    const rightClampedY = Math.max(minY, Math.min(maxY, targetPos.y));
    const dRight = Math.hypot(targetPos.x - maxX, targetPos.y - rightClampedY);
    if (dRight < bestDist) {
      bestDist = dRight;
      bestPoint = { x: maxX, y: rightClampedY };
      bestAnchor = { x: 1, y: (rightClampedY - minY) / height };
    }
  }

  if (bestPoint && bestDist <= threshold) {
    return {
      snapPoint: {
        id: `${element.id}-${edgeName}`,
        elementId: element.id,
        point: bestPoint,
        anchorRatio: bestAnchor,
        name: edgeName,
        isPrimary: false,
      },
      targetElement: element,
      distance: bestDist,
    };
  }

  return null;
}

export function findClosestSnapPoint(
  targetPos: Point,
  elements: CanvasElement[],
  threshold: number,
  excludeElementId?: string
): { snapPoint: ShapeSnapPoint; targetElement: CanvasElement; distance: number } | null {
  // Search elements from top to bottom (z-index order)
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (excludeElementId && el.id === excludeElementId) continue;
    if (!isBindableElement(el)) continue;

    const bbox = getElementBoundingBox(el);
    const inRange =
      targetPos.x >= bbox.minX - threshold &&
      targetPos.x <= bbox.maxX + threshold &&
      targetPos.y >= bbox.minY - threshold &&
      targetPos.y <= bbox.maxY + threshold;

    if (!inRange) continue;

    const snapPoints = getElementSnapPoints(el);

    // 1. Magnetic snap to discrete corners and edge middles if close (within magnetic radius)
    const magneticRadius = Math.min(threshold * 0.45, 12);
    let closestDiscrete: ShapeSnapPoint | null = null;
    let minDiscreteD = magneticRadius;

    for (const sp of snapPoints) {
      const d = Math.hypot(sp.point.x - targetPos.x, sp.point.y - targetPos.y);
      if (d < minDiscreteD) {
        minDiscreteD = d;
        closestDiscrete = sp;
      }
    }

    if (closestDiscrete) {
      return {
        snapPoint: closestDiscrete,
        targetElement: el,
        distance: minDiscreteD,
      };
    }

    // 2. Otherwise, snap to the connecting perimeter line ("o snap noktalarını birleştir ve o birleştirdiğim kısımada istediğim gibi arrowlarımın baş kısımların snap edebileyim")
    const perimSnap = getPerimeterSnapPoint(targetPos, el, threshold);
    if (perimSnap) {
      return perimSnap;
    }
  }

  return null;
}

export function findNearbySnapElement(
  targetPos: Point,
  elements: CanvasElement[],
  threshold: number,
  excludeElementId?: string
): CanvasElement | null {
  let closestElement: CanvasElement | null = null;
  let minDistance = threshold;

  // Search from top-most element down
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (excludeElementId && el.id === excludeElementId) continue;
    if (!isBindableElement(el)) continue;

    const bbox = getElementBoundingBox(el);
    const inBox =
      targetPos.x >= bbox.minX - threshold &&
      targetPos.x <= bbox.maxX + threshold &&
      targetPos.y >= bbox.minY - threshold &&
      targetPos.y <= bbox.maxY + threshold;

    if (inBox) {
      if (isPointInElement(targetPos, el, threshold)) {
        return el;
      }
      const centerX = bbox.minX + bbox.width / 2;
      const centerY = bbox.minY + bbox.height / 2;
      const dist = Math.hypot(targetPos.x - centerX, targetPos.y - centerY);
      if (dist < minDistance || closestElement === null) {
        minDistance = dist;
        closestElement = el;
      }
    }
  }

  return closestElement;
}

export function updateArrowGeometry(
  arrow: CanvasElement,
  newStart: Point,
  newEnd: Point
): CanvasElement {
  const newWidth = newEnd.x - newStart.x;
  const newHeight = newEnd.y - newStart.y;
  const origW = arrow.width;
  const origH = arrow.height;

  let newMidPoint = arrow.midPoint;
  if (arrow.midPoint && (Math.abs(origW) > 1 || Math.abs(origH) > 1)) {
    const scaleX = Math.abs(origW) > 1 ? newWidth / origW : 1;
    const scaleY = Math.abs(origH) > 1 ? newHeight / origH : 1;
    newMidPoint = {
      x: arrow.midPoint.x * scaleX,
      y: arrow.midPoint.y * scaleY,
    };
  }

  let newElbowPoints = arrow.elbowPoints;
  if (arrow.arrowType === 'elbow') {
    if (arrow.elbowPoints && arrow.elbowPoints.length > 2 && Math.abs(origW) > 5 && Math.abs(origH) > 5) {
      const scaleX = newWidth / origW;
      const scaleY = newHeight / origH;
      const scaled = arrow.elbowPoints.map((pt, idx) => {
        if (idx === 0) return { x: 0, y: 0 };
        if (idx === arrow.elbowPoints!.length - 1) return { x: newWidth, y: newHeight };
        return {
          x: Math.round(pt.x * scaleX),
          y: Math.round(pt.y * scaleY),
        };
      });
      newElbowPoints = cleanAndSimplifyElbowPoints(scaled, newWidth, newHeight);
    } else {
      newElbowPoints = getElbowPoints({
        ...arrow,
        width: newWidth,
        height: newHeight,
        elbowPoints: undefined,
      });
    }
  }

  return {
    ...arrow,
    x: newStart.x,
    y: newStart.y,
    width: newWidth,
    height: newHeight,
    midPoint: newMidPoint,
    elbowPoints: newElbowPoints,
  };
}

export function updateBoundArrows(
  allElements: CanvasElement[],
  updatedElementsMap: Map<string, CanvasElement>
): CanvasElement[] {
  if (updatedElementsMap.size === 0) {
    return allElements;
  }

  const effectiveAllElements = allElements.map(
    (el) => updatedElementsMap.get(el.id) || el
  );

  // Collect bounding boxes of moved solid elements (obstacles)
  const movedObstacleBoxes: ObstacleBox[] = [];
  for (const movedEl of updatedElementsMap.values()) {
    if (movedEl.type !== 'arrow' && movedEl.type !== 'line' && movedEl.type !== 'freedraw') {
      const bbox = getElementBoundingBox(movedEl);
      if (bbox.width > 8 && bbox.height > 8) {
        movedObstacleBoxes.push({
          id: movedEl.id,
          minX: bbox.minX,
          minY: bbox.minY,
          maxX: bbox.maxX,
          maxY: bbox.maxY,
        });
      }
    }
  }

  const result = effectiveAllElements.map((el) => {
    // If this element was directly moved/updated in map
    if (updatedElementsMap.has(el.id)) {
      return updatedElementsMap.get(el.id)!;
    }

    // If this is an arrow or line
    if (el.type === 'arrow' || el.type === 'line') {
      const hasStartBinding = Boolean(el.startBinding && updatedElementsMap.has(el.startBinding.elementId));
      const hasEndBinding = Boolean(el.endBinding && updatedElementsMap.has(el.endBinding.elementId));

      let shouldRecalculateElbow = false;
      if (el.arrowType === 'elbow' && el.avoidObstacles !== false) {
        if (hasStartBinding || hasEndBinding) {
          shouldRecalculateElbow = true;
        } else if (movedObstacleBoxes.length > 0) {
          // Check if any moved obstacle intersects this connector's current path or is within its bounding corridor
          const currentPts = getElbowPoints(el);
          const worldPts = currentPts.map((p) => ({ x: el.x + p.x, y: el.y + p.y }));
          const arrowBbox = getElementBoundingBox(el);
          const expandedArrowBox: ObstacleBox = {
            minX: arrowBbox.minX - 30,
            minY: arrowBbox.minY - 30,
            maxX: arrowBbox.maxX + 30,
            maxY: arrowBbox.maxY + 30,
          };
          for (const box of movedObstacleBoxes) {
            if (areShapesOverlapping(expandedArrowBox, box, 10)) {
              for (let i = 0; i < worldPts.length - 1; i++) {
                if (segmentIntersectsBox(worldPts[i], worldPts[i + 1], box, 16)) {
                  shouldRecalculateElbow = true;
                  break;
                }
              }
              if (shouldRecalculateElbow) break;
            }
          }
        }
      }

      if (hasStartBinding || hasEndBinding || shouldRecalculateElbow) {
        let startPoint = { x: el.x, y: el.y };
        let startAnchor = el.startBinding?.anchor;
        let sourceBox: ObstacleBox | undefined;

        if (el.startBinding) {
          const target = effectiveAllElements.find((item) => item.id === el.startBinding!.elementId);
          if (target) {
            startPoint = getPointFromAnchorRatio(target, el.startBinding.anchorRatio);
            if (!startAnchor) {
              startAnchor = getAnchorPositionFromRatio(el.startBinding.anchorRatio);
            }
            const b = getElementBoundingBox(target);
            sourceBox = { id: target.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
          }
        } else {
          const touchingSrc = findNearbySnapElement(startPoint, effectiveAllElements, 14, el.id);
          if (touchingSrc) {
            const b = getElementBoundingBox(touchingSrc);
            sourceBox = { id: touchingSrc.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
          }
        }

        let endPoint = { x: el.x + el.width, y: el.y + el.height };
        let endAnchor = el.endBinding?.anchor;
        let targetBox: ObstacleBox | undefined;

        if (el.endBinding) {
          const target = effectiveAllElements.find((item) => item.id === el.endBinding!.elementId);
          if (target) {
            endPoint = getPointFromAnchorRatio(target, el.endBinding.anchorRatio);
            if (!endAnchor) {
              endAnchor = getAnchorPositionFromRatio(el.endBinding.anchorRatio);
            }
            const b = getElementBoundingBox(target);
            targetBox = { id: target.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
          }
        } else {
          const touchingTgt = findNearbySnapElement(endPoint, effectiveAllElements, 14, el.id);
          if (touchingTgt) {
            const b = getElementBoundingBox(touchingTgt);
            targetBox = { id: touchingTgt.id, minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
          }
        }

        if (el.arrowType === 'elbow') {
          const excludeIds: string[] = [el.id];
          if (el.startBinding?.elementId) excludeIds.push(el.startBinding.elementId);
          if (el.endBinding?.elementId) excludeIds.push(el.endBinding.elementId);
          if (sourceBox?.id && !excludeIds.includes(sourceBox.id)) excludeIds.push(sourceBox.id);
          if (targetBox?.id && !excludeIds.includes(targetBox.id)) excludeIds.push(targetBox.id);

          const obstacles = getObstaclesFromElements(effectiveAllElements, excludeIds, startPoint, endPoint);
          const newElbow = calculateSmartObstacleAvoidanceRoute(
            startPoint,
            endPoint,
            obstacles,
            startAnchor,
            endAnchor,
            sourceBox,
            targetBox
          );

          const newW = endPoint.x - startPoint.x;
          const newH = endPoint.y - startPoint.y;

          return {
            ...el,
            x: startPoint.x,
            y: startPoint.y,
            width: newW,
            height: newH,
            elbowPoints: newElbow,
          };
        }

        return updateArrowGeometry(el, startPoint, endPoint);
      }
    }

    return el;
  });

  return result;
}

/**
 * Determines whether an element is inside the bounds of a frame.
 */
export function isElementInsideFrame(el: CanvasElement, frame: CanvasElement): boolean {
  if (el.id === frame.id || el.type === 'frame') return false;
  const fMinX = Math.min(frame.x, frame.x + frame.width);
  const fMaxX = Math.max(frame.x, frame.x + frame.width);
  const fMinY = Math.min(frame.y, frame.y + frame.height);
  const fMaxY = Math.max(frame.y, frame.y + frame.height);

  const elBbox = getElementBoundingBox(el);
  const cx = elBbox.minX + elBbox.width / 2;
  const cy = elBbox.minY + elBbox.height / 2;

  return cx >= fMinX && cx <= fMaxX && cy >= fMinY && cy <= fMaxY;
}

/**
 * Returns all elements enclosed within a frame container.
 */
export function getElementsInsideFrame(
  frame: CanvasElement,
  allElements: CanvasElement[]
): CanvasElement[] {
  if (frame.type !== 'frame') return [];
  return allElements.filter((el) => isElementInsideFrame(el, frame));
}

/**
 * Calculates the bounding box that tightly encloses a list of elements.
 */
export function getGroupBoundingBox(elements: CanvasElement[]): BoundingBox {
  if (elements.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    const box = getElementBoundingBox(el);
    if (box.minX < minX) minX = box.minX;
    if (box.minY < minY) minY = box.minY;
    if (box.maxX > maxX) maxX = box.maxX;
    if (box.maxY > maxY) maxY = box.maxY;
  }

  if (minX === Infinity) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(maxX - minX, 5),
    height: Math.max(maxY - minY, 5),
  };
}

/**
 * Checks if a point hits any of the 4 corner resize handles of a group bounding box.
 */
export function getGroupResizeHandleAtPoint(
  box: BoundingBox,
  point: Point,
  zoom: number,
  padding = 6 / zoom
): ResizeHandle | null {
  const minX = box.minX - padding;
  const minY = box.minY - padding;
  const width = box.width + padding * 2;
  const height = box.height + padding * 2;
  const maxX = minX + width;
  const maxY = minY + height;
  const hitRadius = 12 / zoom;

  const handles: { handle: ResizeHandle; x: number; y: number }[] = [
    { handle: 'nw', x: minX, y: minY },
    { handle: 'ne', x: maxX, y: minY },
    { handle: 'se', x: maxX, y: maxY },
    { handle: 'sw', x: minX, y: maxY },
  ];

  for (const h of handles) {
    if (Math.hypot(point.x - h.x, point.y - h.y) <= hitRadius) {
      return h.handle;
    }
  }
  return null;
}

/**
 * Returns the world position of the rotate handle for a given bounding box.
 */
export function getRotateHandlePoint(box: BoundingBox, zoom: number, angle = 0): Point {
  const cx = box.minX + box.width / 2;
  const cy = box.minY + box.height / 2;
  const stemDist = 24 / zoom;
  const unrotatedY = box.minY - 6 / zoom - stemDist;

  if (angle === 0) {
    return { x: cx, y: unrotatedY };
  }
  return rotatePoint({ x: cx, y: unrotatedY }, { x: cx, y: cy }, angle);
}

/**
 * Checks if a point hits the rotate handle.
 */
export function isPointNearRotateHandle(
  box: BoundingBox,
  point: Point,
  zoom: number,
  angle = 0
): boolean {
  const rPoint = getRotateHandlePoint(box, zoom, angle);
  const hitRadius = 14 / zoom;
  return Math.hypot(point.x - rPoint.x, point.y - rPoint.y) <= hitRadius;
}

