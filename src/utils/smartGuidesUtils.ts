import { CanvasElement, Point } from '../types';
import { BoundingBox, getElementBoundingBox } from './mathUtils';

export interface SmartGuide {
  type: 'vertical' | 'horizontal';
  coordinate: number; // The x (for vertical) or y (for horizontal) coordinate where alignment happens
  start: number; // Start coordinate of line (y for vertical, x for horizontal)
  end: number; // End coordinate of line (y for vertical, x for horizontal)
  sourceEdge?: 'min' | 'center' | 'max';
  targetEdge?: 'min' | 'center' | 'max';
  targetElementId?: string;
}

export interface SmartSnapResult {
  effectiveDx: number;
  effectiveDy: number;
  guides: SmartGuide[];
}

/**
 * Calculates smart guide snapping when dragging/moving one or multiple elements.
 */
export function calculateMovingSmartSnap(
  movingBoxes: BoundingBox[],
  dx: number,
  dy: number,
  candidateElements: CanvasElement[],
  zoom: number,
  excludedIds: Set<string>
): SmartSnapResult {
  if (movingBoxes.length === 0 || candidateElements.length === 0) {
    return { effectiveDx: dx, effectiveDy: dy, guides: [] };
  }

  // Combined bounding box of all elements being moved (at start position)
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const b of movingBoxes) {
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  const movingWidth = maxX - minX;
  const movingHeight = maxY - minY;
  const movingCenterX = minX + movingWidth / 2;
  const movingCenterY = minY + movingHeight / 2;

  // Threshold in world units (around 7-8 screen pixels)
  const threshold = Math.max(3, Math.min(24, 7.5 / zoom));

  // Pre-calculate target bounding boxes, skipping excluded or invisible elements
  const targetBoxes: { box: BoundingBox; element: CanvasElement }[] = [];
  for (const el of candidateElements) {
    if (excludedIds.has(el.id)) continue;
    const box = getElementBoundingBox(el);
    if (box.width > 0 && box.height > 0) {
      targetBoxes.push({ box, element: el });
    }
  }

  if (targetBoxes.length === 0) {
    return { effectiveDx: dx, effectiveDy: dy, guides: [] };
  }

  // Proposed current positions with raw dx/dy
  const proposedLeft = minX + dx;
  const proposedCenter = movingCenterX + dx;
  const proposedRight = maxX + dx;

  const proposedTop = minY + dy;
  const proposedMiddle = movingCenterY + dy;
  const proposedBottom = maxY + dy;

  // --- X-AXIS (VERTICAL GUIDES) SNAPPING ---
  let bestDiffX = Infinity;
  let snappedDx = dx;
  let activeGuideX: SmartGuide | null = null;

  for (const { box: targetBox, element: targetEl } of targetBoxes) {
    const targetLeft = targetBox.minX;
    const targetCenter = targetBox.minX + targetBox.width / 2;
    const targetRight = targetBox.maxX;

    const xPairs: Array<{
      sourceVal: number;
      targetVal: number;
      sEdge: 'min' | 'center' | 'max';
      tEdge: 'min' | 'center' | 'max';
    }> = [
      // Left edge to target edges
      { sourceVal: proposedLeft, targetVal: targetLeft, sEdge: 'min', tEdge: 'min' },
      { sourceVal: proposedLeft, targetVal: targetCenter, sEdge: 'min', tEdge: 'center' },
      { sourceVal: proposedLeft, targetVal: targetRight, sEdge: 'min', tEdge: 'max' },
      // Center to target edges
      { sourceVal: proposedCenter, targetVal: targetLeft, sEdge: 'center', tEdge: 'min' },
      { sourceVal: proposedCenter, targetVal: targetCenter, sEdge: 'center', tEdge: 'center' },
      { sourceVal: proposedCenter, targetVal: targetRight, sEdge: 'center', tEdge: 'max' },
      // Right edge to target edges
      { sourceVal: proposedRight, targetVal: targetLeft, sEdge: 'max', tEdge: 'min' },
      { sourceVal: proposedRight, targetVal: targetCenter, sEdge: 'max', tEdge: 'center' },
      { sourceVal: proposedRight, targetVal: targetRight, sEdge: 'max', tEdge: 'max' },
    ];

    for (const pair of xPairs) {
      const diff = pair.targetVal - pair.sourceVal;
      const absDiff = Math.abs(diff);

      if (absDiff <= threshold && absDiff < bestDiffX) {
        bestDiffX = absDiff;
        snappedDx = dx + diff;

        const currentY1 = proposedTop;
        const currentY2 = proposedBottom;
        const startY = Math.min(currentY1, targetBox.minY) - 12 / zoom;
        const endY = Math.max(currentY2, targetBox.maxY) + 12 / zoom;

        activeGuideX = {
          type: 'vertical',
          coordinate: pair.targetVal,
          start: startY,
          end: endY,
          sourceEdge: pair.sEdge,
          targetEdge: pair.tEdge,
          targetElementId: targetEl.id,
        };
      }
    }
  }

  // --- Y-AXIS (HORIZONTAL GUIDES) SNAPPING ---
  let bestDiffY = Infinity;
  let snappedDy = dy;
  let activeGuideY: SmartGuide | null = null;

  for (const { box: targetBox, element: targetEl } of targetBoxes) {
    const targetTop = targetBox.minY;
    const targetMiddle = targetBox.minY + targetBox.height / 2;
    const targetBottom = targetBox.maxY;

    const yPairs: Array<{
      sourceVal: number;
      targetVal: number;
      sEdge: 'min' | 'center' | 'max';
      tEdge: 'min' | 'center' | 'max';
    }> = [
      // Top edge to target edges
      { sourceVal: proposedTop, targetVal: targetTop, sEdge: 'min', tEdge: 'min' },
      { sourceVal: proposedTop, targetVal: targetMiddle, sEdge: 'min', tEdge: 'center' },
      { sourceVal: proposedTop, targetVal: targetBottom, sEdge: 'min', tEdge: 'max' },
      // Middle to target edges
      { sourceVal: proposedMiddle, targetVal: targetTop, sEdge: 'center', tEdge: 'min' },
      { sourceVal: proposedMiddle, targetVal: targetMiddle, sEdge: 'center', tEdge: 'center' },
      { sourceVal: proposedMiddle, targetVal: targetBottom, sEdge: 'center', tEdge: 'max' },
      // Bottom edge to target edges
      { sourceVal: proposedBottom, targetVal: targetTop, sEdge: 'max', tEdge: 'min' },
      { sourceVal: proposedBottom, targetVal: targetMiddle, sEdge: 'max', tEdge: 'center' },
      { sourceVal: proposedBottom, targetVal: targetBottom, sEdge: 'max', tEdge: 'max' },
    ];

    for (const pair of yPairs) {
      const diff = pair.targetVal - pair.sourceVal;
      const absDiff = Math.abs(diff);

      if (absDiff <= threshold && absDiff < bestDiffY) {
        bestDiffY = absDiff;
        snappedDy = dy + diff;

        const currentX1 = proposedLeft;
        const currentX2 = proposedRight;
        const startX = Math.min(currentX1, targetBox.minX) - 12 / zoom;
        const endX = Math.max(currentX2, targetBox.maxX) + 12 / zoom;

        activeGuideY = {
          type: 'horizontal',
          coordinate: pair.targetVal,
          start: startX,
          end: endX,
          sourceEdge: pair.sEdge,
          targetEdge: pair.tEdge,
          targetElementId: targetEl.id,
        };
      }
    }
  }

  const guides: SmartGuide[] = [];
  if (activeGuideX) guides.push(activeGuideX);
  if (activeGuideY) guides.push(activeGuideY);

  return {
    effectiveDx: snappedDx,
    effectiveDy: snappedDy,
    guides,
  };
}

/**
 * Calculates smart guide snapping when drawing a new shape or dragging an endpoint.
 */
export function calculateDrawingSmartSnap(
  startPos: Point,
  currentPos: Point,
  candidateElements: CanvasElement[],
  zoom: number,
  excludedId?: string
): { snappedPos: Point; guides: SmartGuide[] } {
  const threshold = Math.max(3, Math.min(24, 7.5 / zoom));
  let snappedX = currentPos.x;
  let snappedY = currentPos.y;

  const guides: SmartGuide[] = [];

  // Filter candidates
  const targetBoxes: { box: BoundingBox; element: CanvasElement }[] = [];
  for (const el of candidateElements) {
    if (excludedId && el.id === excludedId) continue;
    const box = getElementBoundingBox(el);
    if (box.width > 0 && box.height > 0) {
      targetBoxes.push({ box, element: el });
    }
  }

  if (targetBoxes.length === 0) {
    return { snappedPos: currentPos, guides: [] };
  }

  // --- X-Axis Snapping for Drawing Pointer ---
  let bestDiffX = Infinity;
  let activeGuideX: SmartGuide | null = null;

  for (const { box: targetBox, element: targetEl } of targetBoxes) {
    const targetPoints = [
      { val: targetBox.minX, edge: 'min' as const },
      { val: targetBox.minX + targetBox.width / 2, edge: 'center' as const },
      { val: targetBox.maxX, edge: 'max' as const },
    ];

    // Check direct point alignment (current drawing corner)
    for (const tp of targetPoints) {
      const diff = Math.abs(currentPos.x - tp.val);
      if (diff <= threshold && diff < bestDiffX) {
        bestDiffX = diff;
        snappedX = tp.val;
        const startY = Math.min(startPos.y, currentPos.y, targetBox.minY) - 12 / zoom;
        const endY = Math.max(startPos.y, currentPos.y, targetBox.maxY) + 12 / zoom;
        activeGuideX = {
          type: 'vertical',
          coordinate: tp.val,
          start: startY,
          end: endY,
          targetElementId: targetEl.id,
        };
      }
    }

    // Also check if shape center aligns with target center
    const shapeCenterCandidate = (startPos.x + currentPos.x) / 2;
    const centerDiff = Math.abs(shapeCenterCandidate - (targetBox.minX + targetBox.width / 2));
    if (centerDiff <= threshold && centerDiff < bestDiffX) {
      const targetCenter = targetBox.minX + targetBox.width / 2;
      bestDiffX = centerDiff;
      snappedX = 2 * targetCenter - startPos.x;
      const startY = Math.min(startPos.y, currentPos.y, targetBox.minY) - 12 / zoom;
      const endY = Math.max(startPos.y, currentPos.y, targetBox.maxY) + 12 / zoom;
      activeGuideX = {
        type: 'vertical',
        coordinate: targetCenter,
        start: startY,
        end: endY,
        targetElementId: targetEl.id,
      };
    }
  }

  // --- Y-Axis Snapping for Drawing Pointer ---
  let bestDiffY = Infinity;
  let activeGuideY: SmartGuide | null = null;

  for (const { box: targetBox, element: targetEl } of targetBoxes) {
    const targetPoints = [
      { val: targetBox.minY, edge: 'min' as const },
      { val: targetBox.minY + targetBox.height / 2, edge: 'center' as const },
      { val: targetBox.maxY, edge: 'max' as const },
    ];

    // Check direct point alignment (current drawing corner)
    for (const tp of targetPoints) {
      const diff = Math.abs(currentPos.y - tp.val);
      if (diff <= threshold && diff < bestDiffY) {
        bestDiffY = diff;
        snappedY = tp.val;
        const startX = Math.min(startPos.x, currentPos.x, targetBox.minX) - 12 / zoom;
        const endX = Math.max(startPos.x, currentPos.x, targetBox.maxX) + 12 / zoom;
        activeGuideY = {
          type: 'horizontal',
          coordinate: tp.val,
          start: startX,
          end: endX,
          targetElementId: targetEl.id,
        };
      }
    }

    // Also check if shape center aligns with target center
    const shapeCenterCandidate = (startPos.y + currentPos.y) / 2;
    const centerDiff = Math.abs(shapeCenterCandidate - (targetBox.minY + targetBox.height / 2));
    if (centerDiff <= threshold && centerDiff < bestDiffY) {
      const targetCenter = targetBox.minY + targetBox.height / 2;
      bestDiffY = centerDiff;
      snappedY = 2 * targetCenter - startPos.y;
      const startX = Math.min(startPos.x, currentPos.x, targetBox.minX) - 12 / zoom;
      const endX = Math.max(startPos.x, currentPos.x, targetBox.maxX) + 12 / zoom;
      activeGuideY = {
        type: 'horizontal',
        coordinate: targetCenter,
        start: startX,
        end: endX,
        targetElementId: targetEl.id,
      };
    }
  }

  if (activeGuideX) guides.push(activeGuideX);
  if (activeGuideY) guides.push(activeGuideY);

  return {
    snappedPos: { x: snappedX, y: snappedY },
    guides,
  };
}

/**
 * Renders sleek, modern smart guide lines and alignment crosshair indicators.
 */
export function renderSmartGuides(
  context: CanvasRenderingContext2D,
  guides: SmartGuide[],
  currentZoom: number,
  isDark: boolean
) {
  if (!guides || guides.length === 0) return;

  context.save();

  // Vibrant, professional alignment color:
  // Using pink/rose (#f43f5e / #e11d48) like modern design tools (Figma, Miro, Adobe XD)
  const strokeColor = isDark ? '#fb7185' : '#e11d48'; // Rose-400 / Rose-600
  const capColor = isDark ? '#ffffff' : '#be123c';

  context.strokeStyle = strokeColor;
  context.lineWidth = 1.3 / currentZoom;
  context.setLineDash([5 / currentZoom, 3.5 / currentZoom]);

  for (const guide of guides) {
    context.beginPath();

    if (guide.type === 'vertical') {
      const x = guide.coordinate;
      context.moveTo(x, guide.start);
      context.lineTo(x, guide.end);
      context.stroke();

      // End caps and crosshair notches
      context.save();
      context.setLineDash([]);
      context.strokeStyle = capColor;
      context.lineWidth = 1.6 / currentZoom;
      const notch = 5 / currentZoom;

      context.beginPath();
      // Start cross notch
      context.moveTo(x - notch, guide.start);
      context.lineTo(x + notch, guide.start);
      // End cross notch
      context.moveTo(x - notch, guide.end);
      context.lineTo(x + notch, guide.end);
      context.stroke();

      context.restore();
    } else {
      const y = guide.coordinate;
      context.moveTo(guide.start, y);
      context.lineTo(guide.end, y);
      context.stroke();

      // End caps and crosshair notches
      context.save();
      context.setLineDash([]);
      context.strokeStyle = capColor;
      context.lineWidth = 1.6 / currentZoom;
      const notch = 5 / currentZoom;

      context.beginPath();
      // Start cross notch
      context.moveTo(guide.start, y - notch);
      context.lineTo(guide.start, y + notch);
      // End cross notch
      context.moveTo(guide.end, y - notch);
      context.lineTo(guide.end, y + notch);
      context.stroke();

      context.restore();
    }
  }

  context.restore();
}
