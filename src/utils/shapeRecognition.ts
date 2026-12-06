import { Point } from '../types';

/**
 * Applies Chaikin's corner-cutting algorithm to smooth jagged freehand stroke points.
 */
export function smoothPoints(points: Point[], iterations: number = 2): Point[] {
  if (points.length <= 2) return points;

  let current = points;
  for (let it = 0; it < iterations; it++) {
    const smoothed: Point[] = [];
    smoothed.push(current[0]);

    for (let i = 0; i < current.length - 1; i++) {
      const p0 = current[i];
      const p1 = current[i + 1];

      // 25% and 75% interpolation
      const q: Point = {
        x: 0.75 * p0.x + 0.25 * p1.x,
        y: 0.75 * p0.y + 0.25 * p1.y,
      };
      const r: Point = {
        x: 0.25 * p0.x + 0.75 * p1.x,
        y: 0.25 * p0.y + 0.75 * p1.y,
      };

      smoothed.push(q);
      smoothed.push(r);
    }

    smoothed.push(current[current.length - 1]);
    current = smoothed;
  }

  return current;
}

export interface RecognizedShape {
  type: 'rectangle' | 'ellipse' | 'diamond' | 'line';
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Analyzes a series of freehand stroke points and detects if the user intended
 * to draw a geometric shape (Rectangle, Ellipse/Circle, Diamond, or Straight Line).
 */
export function detectGeometricShape(points: Point[]): RecognizedShape | null {
  if (points.length < 8) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  let totalLength = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;

    if (i > 0) {
      totalLength += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
    }
  }

  const width = maxX - minX;
  const height = maxY - minY;

  // Ignore tiny scribbles
  if (width < 25 && height < 25) return null;

  const startPt = points[0];
  const endPt = points[points.length - 1];
  const startEndDist = Math.hypot(startPt.x - endPt.x, startPt.y - endPt.y);
  const diagonal = Math.hypot(width, height);

  // 1. STRAIGHT LINE CHECK: If start and end are far apart and path is very direct
  if (startEndDist > diagonal * 0.85 && totalLength < startEndDist * 1.15) {
    return {
      type: 'line',
      x: startPt.x,
      y: startPt.y,
      width: endPt.x - startPt.x,
      height: endPt.y - startPt.y,
    };
  }

  // Check if stroke is closed (start and end close together)
  const isClosed = startEndDist < Math.max(35, diagonal * 0.22);
  if (!isClosed) return null;

  const cx = minX + width / 2;
  const cy = minY + height / 2;

  // 2. ELLIPSE / CIRCLE CHECK
  // Calculate average radius distance and variance
  const rx = width / 2;
  const ry = height / 2;
  if (rx <= 0 || ry <= 0) return null;

  let ellipseErrorSum = 0;
  for (const p of points) {
    const normX = (p.x - cx) / rx;
    const normY = (p.y - cy) / ry;
    const distFromPerimeter = Math.abs(Math.hypot(normX, normY) - 1.0);
    ellipseErrorSum += distFromPerimeter;
  }
  const avgEllipseError = ellipseErrorSum / points.length;

  // 3. RECTANGLE CHECK
  let rectErrorSum = 0;
  for (const p of points) {
    const distToLeft = Math.abs(p.x - minX);
    const distToRight = Math.abs(p.x - maxX);
    const distToTop = Math.abs(p.y - minY);
    const distToBottom = Math.abs(p.y - maxY);
    const minBorderDist = Math.min(distToLeft, distToRight, distToTop, distToBottom);
    rectErrorSum += minBorderDist;
  }
  const avgRectError = rectErrorSum / points.length / (Math.min(width, height) || 1);

  // 4. DIAMOND CHECK (rhombus with vertices at midpoints of bounding box)
  let diamondErrorSum = 0;
  for (const p of points) {
    // Equation of normalized diamond: |x - cx|/rx + |y - cy|/ry = 1
    const distFromDiamond = Math.abs(Math.abs(p.x - cx) / rx + Math.abs(p.y - cy) / ry - 1.0);
    diamondErrorSum += distFromDiamond;
  }
  const avgDiamondError = diamondErrorSum / points.length;

  // Compare errors to pick best matching shape
  if (avgEllipseError < 0.16 && avgEllipseError < avgRectError && avgEllipseError < avgDiamondError) {
    return {
      type: 'ellipse',
      x: minX,
      y: minY,
      width,
      height,
    };
  }

  if (avgDiamondError < 0.18 && avgDiamondError < avgRectError) {
    return {
      type: 'diamond',
      x: minX,
      y: minY,
      width,
      height,
    };
  }

  if (avgRectError < 0.18) {
    return {
      type: 'rectangle',
      x: minX,
      y: minY,
      width,
      height,
    };
  }

  return null;
}
