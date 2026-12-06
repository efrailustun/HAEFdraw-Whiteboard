import { RoughCanvas } from 'roughjs/bin/canvas';
import { Options } from 'roughjs/bin/core';
import { CanvasElement, Arrowhead } from '../types';
import {
  getElementBoundingBox,
  getElementBaseBoundingBox,
  getGroupBoundingBox,
  getArrowPoints,
  getElbowPoints,
  getElbowSegmentHandles,
  getElementSnapPoints,
  isBindableElement,
  ShapeSnapPoint,
  getFontFamilyString,
  getArrowMidpoint,
  getArrowTextPosition,
  measureTextDimensions,
  ArrowHandleType,
} from './mathUtils';
import { renderChecklistCard } from './checklistUtils';

export { getFontFamilyString };

export function isColorDark(color: string | undefined): boolean {
  if (!color || color === 'transparent') return false;
  const c = color.trim().toLowerCase();
  if (
    c === '#121212' ||
    c === '#1e1e1e' ||
    c === '#1a202c' ||
    c === '#272315' ||
    c === '#271818' ||
    c === '#000000' ||
    c === '#0f172a' ||
    c === '#18181b'
  ) {
    return true;
  }
  if (c.startsWith('#')) {
    let hex = c.slice(1);
    if (hex.length === 3) {
      hex = hex.split('').map((ch) => ch + ch).join('');
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16) || 0;
      const g = parseInt(hex.slice(2, 4), 16) || 0;
      const b = parseInt(hex.slice(4, 6), 16) || 0;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      return lum < 128;
    }
  }
  return false;
}

export function getHighContrastTextColor(
  color: string | undefined,
  canvasBgColor: string | undefined
): string {
  const isCanvasDark = isColorDark(canvasBgColor || '#ffffff');
  if (!color || color === 'transparent') {
    return isCanvasDark ? '#f8fafc' : '#1e293b';
  }
  const c = color.trim().toLowerCase();
  // Only override default opposing monochrome text that would be completely invisible
  if (isCanvasDark) {
    if (
      c === '#1e293b' ||
      c === '#000000' ||
      c === '#121212' ||
      c === '#1e1e1e' ||
      c === '#334155' ||
      c === '#0f172a' ||
      c === '#18181b'
    ) {
      return '#f8fafc';
    }
  } else {
    if (
      c === '#f8fafc' ||
      c === '#ffffff' ||
      c === '#fff'
    ) {
      return '#1e293b';
    }
  }
  return color;
}

// Cache loaded HTMLImageElement objects for fast render
const imageCache = new Map<string, HTMLImageElement>();

function renderArrowhead(
  rc: RoughCanvas,
  tip: { x: number; y: number },
  angle: number,
  type: Arrowhead | undefined,
  baseOptions: Options,
  canvasBgColor: string
): void {
  if (!type || type === 'none') return;

  const strokeWidth = baseOptions.strokeWidth || 2;
  const strokeColor = (baseOptions.stroke as string) || '#1e293b';
  const len = Math.max(14, strokeWidth * 5.5);
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const px = -Math.sin(angle); // Perpendicular unit vector
  const py = Math.cos(angle);

  const headOptions: Options = {
    ...baseOptions,
    strokeLineDash: undefined,
  };

  switch (type) {
    case 'arrow': {
      const spread = Math.PI / 6; // 30 degrees
      const p1 = {
        x: tip.x - len * Math.cos(angle - spread),
        y: tip.y - len * Math.sin(angle - spread),
      };
      const p2 = {
        x: tip.x - len * Math.cos(angle + spread),
        y: tip.y - len * Math.sin(angle + spread),
      };
      rc.line(tip.x, tip.y, p1.x, p1.y, headOptions);
      rc.line(tip.x, tip.y, p2.x, p2.y, headOptions);
      break;
    }

    case 'triangle': {
      const b = len * 1.1;
      const w = len * 0.9;
      const p1: [number, number] = [
        tip.x - b * ux + (w / 2) * px,
        tip.y - b * uy + (w / 2) * py,
      ];
      const p2: [number, number] = [
        tip.x - b * ux - (w / 2) * px,
        tip.y - b * uy - (w / 2) * py,
      ];
      rc.polygon([[tip.x, tip.y], p1, p2], {
        ...headOptions,
        fill: strokeColor,
        fillStyle: 'solid',
      });
      break;
    }

    case 'triangle-outline': {
      const b = len * 1.1;
      const w = len * 0.9;
      const p1: [number, number] = [
        tip.x - b * ux + (w / 2) * px,
        tip.y - b * uy + (w / 2) * py,
      ];
      const p2: [number, number] = [
        tip.x - b * ux - (w / 2) * px,
        tip.y - b * uy - (w / 2) * py,
      ];
      rc.polygon([[tip.x, tip.y], p1, p2], {
        ...headOptions,
        fill: canvasBgColor,
        fillStyle: 'solid',
      });
      break;
    }

    case 'dot': {
      const r = Math.max(4.5, strokeWidth * 2.2);
      const cx = tip.x - r * ux;
      const cy = tip.y - r * uy;
      rc.circle(cx, cy, r * 2, {
        ...headOptions,
        fill: strokeColor,
        fillStyle: 'solid',
      });
      break;
    }

    case 'circle': {
      const r = Math.max(4.5, strokeWidth * 2.2);
      const cx = tip.x - r * ux;
      const cy = tip.y - r * uy;
      rc.circle(cx, cy, r * 2, {
        ...headOptions,
        fill: canvasBgColor,
        fillStyle: 'solid',
      });
      break;
    }

    case 'diamond': {
      const dLen = len * 0.65;
      const dWidth = len * 0.45;
      const cx = tip.x - dLen * ux;
      const cy = tip.y - dLen * uy;
      const pTop: [number, number] = [tip.x, tip.y];
      const pLeft: [number, number] = [cx + dWidth * px, cy + dWidth * py];
      const pBack: [number, number] = [tip.x - 2 * dLen * ux, tip.y - 2 * dLen * uy];
      const pRight: [number, number] = [cx - dWidth * px, cy - dWidth * py];
      rc.polygon([pTop, pLeft, pBack, pRight], {
        ...headOptions,
        fill: strokeColor,
        fillStyle: 'solid',
      });
      break;
    }

    case 'diamond-outline': {
      const dLen = len * 0.65;
      const dWidth = len * 0.45;
      const cx = tip.x - dLen * ux;
      const cy = tip.y - dLen * uy;
      const pTop: [number, number] = [tip.x, tip.y];
      const pLeft: [number, number] = [cx + dWidth * px, cy + dWidth * py];
      const pBack: [number, number] = [tip.x - 2 * dLen * ux, tip.y - 2 * dLen * uy];
      const pRight: [number, number] = [cx - dWidth * px, cy - dWidth * py];
      rc.polygon([pTop, pLeft, pBack, pRight], {
        ...headOptions,
        fill: canvasBgColor,
        fillStyle: 'solid',
      });
      break;
    }

    case 'bar': {
      const barLen = Math.max(14, strokeWidth * 5.5);
      rc.line(
        tip.x + (barLen / 2) * px,
        tip.y + (barLen / 2) * py,
        tip.x - (barLen / 2) * px,
        tip.y - (barLen / 2) * py,
        headOptions
      );
      break;
    }

    case 'crowfoot-one': {
      const barLen = Math.max(14, strokeWidth * 5);
      const offset = 8;
      const bx = tip.x - offset * ux;
      const by = tip.y - offset * uy;
      rc.line(
        bx + (barLen / 2) * px,
        by + (barLen / 2) * py,
        bx - (barLen / 2) * px,
        by - (barLen / 2) * py,
        headOptions
      );
      break;
    }

    case 'crowfoot-many': {
      const forkLen = Math.max(14, strokeWidth * 5);
      const forkSpread = Math.max(9, strokeWidth * 3.5);
      const baseX = tip.x - forkLen * ux;
      const baseY = tip.y - forkLen * uy;
      rc.line(baseX, baseY, tip.x, tip.y, headOptions);
      rc.line(baseX, baseY, tip.x + forkSpread * px, tip.y + forkSpread * py, headOptions);
      rc.line(baseX, baseY, tip.x - forkSpread * px, tip.y - forkSpread * py, headOptions);
      break;
    }

    case 'crowfoot-one-or-many': {
      const forkLen = Math.max(14, strokeWidth * 5);
      const forkSpread = Math.max(9, strokeWidth * 3.5);
      const baseX = tip.x - forkLen * ux;
      const baseY = tip.y - forkLen * uy;
      rc.line(baseX, baseY, tip.x, tip.y, headOptions);
      rc.line(baseX, baseY, tip.x + forkSpread * px, tip.y + forkSpread * py, headOptions);
      rc.line(baseX, baseY, tip.x - forkSpread * px, tip.y - forkSpread * py, headOptions);

      const barLen = Math.max(14, strokeWidth * 5);
      const bx = tip.x - (forkLen + 7) * ux;
      const by = tip.y - (forkLen + 7) * uy;
      rc.line(
        bx + (barLen / 2) * px,
        by + (barLen / 2) * py,
        bx - (barLen / 2) * px,
        by - (barLen / 2) * py,
        headOptions
      );
      break;
    }

    case 'crowfoot-only-one': {
      const barLen = Math.max(14, strokeWidth * 5);
      const b1x = tip.x - 6 * ux;
      const b1y = tip.y - 6 * uy;
      const b2x = tip.x - 14 * ux;
      const b2y = tip.y - 14 * uy;
      rc.line(
        b1x + (barLen / 2) * px,
        b1y + (barLen / 2) * py,
        b1x - (barLen / 2) * px,
        b1y - (barLen / 2) * py,
        headOptions
      );
      rc.line(
        b2x + (barLen / 2) * px,
        b2y + (barLen / 2) * py,
        b2x - (barLen / 2) * px,
        b2y - (barLen / 2) * py,
        headOptions
      );
      break;
    }

    case 'crowfoot-zero-or-one': {
      const barLen = Math.max(14, strokeWidth * 5);
      const bx = tip.x - 6 * ux;
      const by = tip.y - 6 * uy;
      rc.line(
        bx + (barLen / 2) * px,
        by + (barLen / 2) * py,
        bx - (barLen / 2) * px,
        by - (barLen / 2) * py,
        headOptions
      );

      const r = Math.max(4.5, strokeWidth * 2);
      const cx = tip.x - (14 + r) * ux;
      const cy = tip.y - (14 + r) * uy;
      rc.circle(cx, cy, r * 2, {
        ...headOptions,
        fill: canvasBgColor,
        fillStyle: 'solid',
      });
      break;
    }

    case 'crowfoot-zero-or-many': {
      const forkLen = Math.max(14, strokeWidth * 5);
      const forkSpread = Math.max(9, strokeWidth * 3.5);
      const baseX = tip.x - forkLen * ux;
      const baseY = tip.y - forkLen * uy;
      rc.line(baseX, baseY, tip.x, tip.y, headOptions);
      rc.line(baseX, baseY, tip.x + forkSpread * px, tip.y + forkSpread * py, headOptions);
      rc.line(baseX, baseY, tip.x - forkSpread * px, tip.y - forkSpread * py, headOptions);

      const r = Math.max(4.5, strokeWidth * 2);
      const cx = tip.x - (forkLen + 6 + r) * ux;
      const cy = tip.y - (forkLen + 6 + r) * uy;
      rc.circle(cx, cy, r * 2, {
        ...headOptions,
        fill: canvasBgColor,
        fillStyle: 'solid',
      });
      break;
    }
  }
}

export interface ActiveInlineTextInfo {
  elementId?: string;
  worldX: number;
  worldY: number;
  text: string;
  fontSize?: number;
  fontFamily?: string;
  isArrowText?: boolean;
  isStickyText?: boolean;
  isFrameTitle?: boolean;
  isShapeText?: boolean;
  shapeWidth?: number;
  shapeHeight?: number;
}

import {
  parseMarkdownSpans,
  renderFormattedMarkdownText,
  measureFormattedMarkdownDimensions,
  layoutMarkdownContent,
  calculateSmartTextDimensions,
} from './markdownCanvasUtils';
export type { TextSpan, MarkdownRenderOptions } from './markdownCanvasUtils';
export {
  parseMarkdownSpans,
  renderFormattedMarkdownText,
  measureFormattedMarkdownDimensions,
  layoutMarkdownContent,
  calculateSmartTextDimensions,
};



export function renderElement(
  rc: RoughCanvas,
  context: CanvasRenderingContext2D,
  element: CanvasElement,
  canvasBgColor = '#ffffff',
  isEditingText = false,
  allElements?: CanvasElement[],
  activeInlineText?: ActiveInlineTextInfo | null
): void {
  const opacity =
    element.opacity !== undefined
      ? Math.max(0, Math.min(100, element.opacity)) / 100
      : 1;

  context.save();
  context.globalAlpha = context.globalAlpha * opacity;
  context.lineCap = 'round';
  context.lineJoin = 'round';

  if (
    element.angle &&
    element.angle !== 0 &&
    element.type !== 'arrow' &&
    element.type !== 'line'
  ) {
    const baseBox = getElementBaseBoundingBox(element);
    const cx = baseBox.minX + baseBox.width / 2;
    const cy = baseBox.minY + baseBox.height / 2;
    context.translate(cx, cy);
    context.rotate(element.angle);
    context.translate(-cx, -cy);
  }

  let strokeLineDash: number[] | undefined = undefined;
  if (element.strokeStyle === 'dashed') {
    strokeLineDash = [8, 8];
  } else if (element.strokeStyle === 'dotted') {
    strokeLineDash = [3, 6];
  }

  const options: Options = {
    seed: element.seed,
    stroke: element.strokeColor,
    strokeWidth: element.strokeWidth,
    roughness: element.roughness,
    strokeLineDash,
    bowing: 1,
    preserveVertices: true,
    fill:
      element.type !== 'arrow' &&
      element.type !== 'line' &&
      element.backgroundColor &&
      element.backgroundColor !== 'transparent'
        ? element.backgroundColor
        : undefined,
    fillStyle: element.fillStyle || 'hachure',
    fillWeight: Math.max(1, element.strokeWidth / 1.5),
    hachureGap: Math.max(4, element.strokeWidth * 2),
  };

  switch (element.type) {
    case 'frame': {
      const minX = Math.min(element.x, element.x + element.width);
      const minY = Math.min(element.y, element.y + element.height);
      const width = Math.abs(element.width);
      const height = Math.abs(element.height);

      if (width > 0 && height > 0) {
        context.save();
        const r = Math.min(14, Math.min(width, height) / 4);
        const strokeCol =
          element.strokeColor && element.strokeColor !== 'transparent'
            ? element.strokeColor
            : '#3b82f6';
        const strokeW = element.strokeWidth || 1.5;

        // Path for rounded rectangle frame cage
        context.beginPath();
        context.moveTo(minX + r, minY);
        context.lineTo(minX + width - r, minY);
        context.quadraticCurveTo(minX + width, minY, minX + width, minY + r);
        context.lineTo(minX + width, minY + height - r);
        context.quadraticCurveTo(minX + width, minY + height, minX + width - r, minY + height);
        context.lineTo(minX + r, minY + height);
        context.quadraticCurveTo(minX, minY + height, minX, minY + height - r);
        context.lineTo(minX, minY + r);
        context.quadraticCurveTo(minX, minY, minX + r, minY);
        context.closePath();

        // 1. Fill if background is set
        if (element.backgroundColor && element.backgroundColor !== 'transparent') {
          context.fillStyle = element.backgroundColor;
          context.fill();
        }

        // 2. Stroke frame boundary
        context.strokeStyle = strokeCol;
        context.lineWidth = strokeW;
        if (element.strokeStyle === 'dashed') {
          context.setLineDash([8, 6]);
        } else if (element.strokeStyle === 'dotted') {
          context.setLineDash([3, 5]);
        } else {
          context.setLineDash([]);
        }
        context.stroke();

        // 3. Render Frame Title header above top-left
        const isEditingFrameTitle = Boolean(
          activeInlineText &&
            activeInlineText.elementId === element.id &&
            activeInlineText.isFrameTitle
        );

        if (!isEditingFrameTitle) {
          const title = (element.frameTitle || 'Frame').trim();
          context.font = "bold 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          const titleMetrics = context.measureText(title);
          const textW = titleMetrics.width;
          const badgeH = 20;
          const badgeW = textW + 16;
          const badgeX = minX;
          const badgeY = minY - badgeH - 4;

          // Draw small rounded title badge
          const br = 5;
          context.setLineDash([]);
          context.beginPath();
          context.moveTo(badgeX + br, badgeY);
          context.lineTo(badgeX + badgeW - br, badgeY);
          context.quadraticCurveTo(badgeX + badgeW, badgeY, badgeX + badgeW, badgeY + br);
          context.lineTo(badgeX + badgeW, badgeY + badgeH - br);
          context.quadraticCurveTo(badgeX + badgeW, badgeY + badgeH, badgeX + badgeW - br, badgeY + badgeH);
          context.lineTo(badgeX + br, badgeY + badgeH);
          context.quadraticCurveTo(badgeX, badgeY + badgeH, badgeX, badgeY + badgeH - br);
          context.lineTo(badgeX, badgeY + br);
          context.quadraticCurveTo(badgeX, badgeY, badgeX + br, badgeY);
          context.closePath();

          context.fillStyle = strokeCol;
          context.fill();

          context.fillStyle = '#ffffff';
          context.textAlign = 'left';
          context.textBaseline = 'middle';
          context.fillText(title, badgeX + 8, badgeY + badgeH / 2 + 0.5);
        }

        context.restore();
      }
      break;
    }

    case 'rectangle': {
      const minX = Math.min(element.x, element.x + element.width);
      const minY = Math.min(element.y, element.y + element.height);
      const width = Math.abs(element.width);
      const height = Math.abs(element.height);

      if (width > 0 && height > 0) {
        if (element.customShape === 'cylinder') {
          // Render cylinder (database / persistent storage)
          const rx = width / 2;
          const ry = Math.min(height * 0.22, 28);
          rc.ellipse(minX + rx, minY + ry, width, ry * 2, options);
          rc.line(minX, minY + ry, minX, minY + height - ry, options);
          rc.line(minX + width, minY + ry, minX + width, minY + height - ry, options);
          rc.arc(minX + rx, minY + height - ry, width, ry * 2, 0, Math.PI, false, options);
          if (height > 60) {
            rc.arc(minX + rx, minY + height * 0.5, width, ry * 1.5, 0, Math.PI, false, {
              ...options,
              fill: undefined,
            });
          }
        } else if (element.customShape === 'parallelogram') {
          // Render parallelogram (input / output data)
          const offset = Math.min(width * 0.22, 26);
          const pts: [number, number][] = [
            [minX + offset, minY],
            [minX + width, minY],
            [minX + width - offset, minY + height],
            [minX, minY + height],
          ];
          rc.polygon(pts, options);
        } else if (element.customShape === 'document') {
          // Render document with wavy bottom
          const waveHeight = Math.min(height * 0.16, 18);
          const bottomY = minY + height - waveHeight;
          const pathData =
            `M ${minX} ${minY} ` +
            `L ${minX + width} ${minY} ` +
            `L ${minX + width} ${bottomY} ` +
            `Q ${minX + width * 0.75} ${minY + height + waveHeight * 0.4} ${minX + width * 0.5} ${bottomY} ` +
            `Q ${minX + width * 0.25} ${minY + height - waveHeight * 1.8} ${minX} ${bottomY} ` +
            `Z`;
          rc.path(pathData, options);
        } else if (element.customShape === 'cloud') {
          // Render cloud symbol
          const w = width;
          const h = height;
          const pathData =
            `M ${minX + w * 0.2} ${minY + h * 0.7} ` +
            `C ${minX - w * 0.05} ${minY + h * 0.65}, ${minX - w * 0.05} ${minY + h * 0.35}, ${minX + w * 0.2} ${minY + h * 0.3} ` +
            `C ${minX + w * 0.15} ${minY + h * 0.05}, ${minX + w * 0.5} ${minY - h * 0.05}, ${minX + w * 0.55} ${minY + h * 0.2} ` +
            `C ${minX + w * 0.75} ${minY + h * 0.05}, ${minX + w * 0.95} ${minY + h * 0.2}, ${minX + w * 0.9} ${minY + h * 0.45} ` +
            `C ${minX + w * 1.05} ${minY + h * 0.6}, ${minX + w * 0.95} ${minY + h * 0.85}, ${minX + w * 0.75} ${minY + h * 0.85} ` +
            `C ${minX + w * 0.6} ${minY + h * 0.95}, ${minX + w * 0.35} ${minY + h * 0.95}, ${minX + w * 0.2} ${minY + h * 0.7} Z`;
          rc.path(pathData, options);
        } else if (element.customShape === 'hexagon') {
          // Hexagon (preparation / loop)
          const offset = Math.min(width * 0.2, 28);
          const pts: [number, number][] = [
            [minX + offset, minY],
            [minX + width - offset, minY],
            [minX + width, minY + height / 2],
            [minX + width - offset, minY + height],
            [minX + offset, minY + height],
            [minX, minY + height / 2],
          ];
          rc.polygon(pts, options);
        } else if (element.customShape === 'trapezoid') {
          // Manual operation trapezoid (wider at top)
          const offset = Math.min(width * 0.18, 24);
          const pts: [number, number][] = [
            [minX, minY],
            [minX + width, minY],
            [minX + width - offset, minY + height],
            [minX + offset, minY + height],
          ];
          rc.polygon(pts, options);
        } else if (element.customShape === 'subroutine') {
          // Predefined process with double vertical side borders
          rc.rectangle(minX, minY, width, height, options);
          const sideW = Math.min(width * 0.14, 18);
          rc.line(minX + sideW, minY, minX + sideW, minY + height, options);
          rc.line(minX + width - sideW, minY, minX + width - sideW, minY + height, options);
        } else if (element.customShape === 'delay') {
          // Delay / buffer (D shape)
          const rx = Math.min(width * 0.45, height / 2);
          const pathData =
            `M ${minX} ${minY} ` +
            `L ${minX + width - rx} ${minY} ` +
            `A ${rx} ${height / 2} 0 0 1 ${minX + width - rx} ${minY + height} ` +
            `L ${minX} ${minY + height} ` +
            `Z`;
          rc.path(pathData, options);
        } else if (element.customShape === 'capsule') {
          // Capsule / stadium (Terminator Start / End)
          const r = height / 2;
          const pathData =
            `M ${minX + r} ${minY} ` +
            `L ${minX + width - r} ${minY} ` +
            `A ${r} ${r} 0 0 1 ${minX + width - r} ${minY + height} ` +
            `L ${minX + r} ${minY + height} ` +
            `A ${r} ${r} 0 0 1 ${minX + r} ${minY} Z`;
          rc.path(pathData, options);
        } else if (element.customShape === 'server') {
          // Server rack / compute node
          rc.rectangle(minX, minY, width, height, options);
          const slotCount = Math.max(2, Math.min(4, Math.floor(height / 26)));
          const slotH = height / slotCount;
          for (let i = 1; i < slotCount; i++) {
            rc.line(minX, minY + i * slotH, minX + width, minY + i * slotH, options);
            rc.circle(minX + width - 12, minY + i * slotH - slotH / 2, 2.5, {
              ...options,
              fill: element.strokeColor,
              fillStyle: 'solid',
            });
            rc.circle(minX + width - 20, minY + i * slotH - slotH / 2, 2.5, {
              ...options,
              fill: element.strokeColor,
              fillStyle: 'solid',
            });
          }
        } else if (element.customShape === 'queue') {
          // Queue / Buffer symbol
          const rx = Math.min(width * 0.15, 18);
          rc.rectangle(minX + rx, minY, width - rx * 2, height, options);
          rc.ellipse(minX + rx, minY + height / 2, rx * 2, height, options);
          rc.arc(minX + width - rx, minY + height / 2, rx * 2, height, -Math.PI / 2, Math.PI / 2, false, options);
          const slotW = (width - rx * 2) / 3;
          rc.line(minX + rx + slotW, minY, minX + rx + slotW, minY + height, options);
          rc.line(minX + rx + slotW * 2, minY, minX + rx + slotW * 2, minY + height, options);
        } else if (element.customShape === 'actor') {
          // Actor / stick figure
          const headR = Math.min(width * 0.18, height * 0.18);
          const headCenterY = minY + headR + 2;
          rc.circle(minX + width / 2, headCenterY, headR * 2, options);
          const neckY = headCenterY + headR;
          const hipY = minY + height * 0.65;
          rc.line(minX + width / 2, neckY, minX + width / 2, hipY, options);
          const armY = neckY + (hipY - neckY) * 0.3;
          rc.line(minX + width * 0.15, armY, minX + width * 0.85, armY, options);
          rc.line(minX + width / 2, hipY, minX + width * 0.2, minY + height, options);
          rc.line(minX + width / 2, hipY, minX + width * 0.8, minY + height, options);
        } else if (element.customShape === 'checkmark') {
          // Checkmark / "Okey" işareti (✓)
          const p1: [number, number] = [minX + width * 0.14, minY + height * 0.52];
          const p2: [number, number] = [minX + width * 0.40, minY + height * 0.86];
          const p3: [number, number] = [minX + width * 0.88, minY + height * 0.18];
          const strokeW = Math.max(element.strokeWidth * 1.6, 3.5);
          rc.linearPath([p1, p2, p3], {
            ...options,
            strokeWidth: strokeW,
            roughness: Math.max(0.6, element.roughness * 0.8),
          });
        } else if (element.customShape === 'cross') {
          // Cross / "X" işareti (✗)
          const padX = width * 0.16;
          const padY = height * 0.16;
          const strokeW = Math.max(element.strokeWidth * 1.6, 3.5);
          rc.line(minX + padX, minY + padY, minX + width - padX, minY + height - padY, {
            ...options,
            strokeWidth: strokeW,
            roughness: Math.max(0.6, element.roughness * 0.8),
          });
          rc.line(minX + width - padX, minY + padY, minX + padX, minY + height - padY, {
            ...options,
            strokeWidth: strokeW,
            roughness: Math.max(0.6, element.roughness * 0.8),
          });
        } else if (element.customShape === 'badge-check') {
          // Badge circle with checkmark inside
          const r = Math.min(width, height) / 2;
          const cx = minX + width / 2;
          const cy = minY + height / 2;
          rc.circle(cx, cy, r * 2, options);

          const p1: [number, number] = [cx - r * 0.46, cy + r * 0.05];
          const p2: [number, number] = [cx - r * 0.10, cy + r * 0.42];
          const p3: [number, number] = [cx + r * 0.50, cy - r * 0.38];
          rc.linearPath([p1, p2, p3], {
            ...options,
            fill: undefined,
            strokeWidth: Math.max(element.strokeWidth * 1.4, 3),
          });
        } else if (element.customShape === 'badge-cross') {
          // Badge circle with X inside
          const r = Math.min(width, height) / 2;
          const cx = minX + width / 2;
          const cy = minY + height / 2;
          rc.circle(cx, cy, r * 2, options);

          const offset = r * 0.40;
          rc.line(cx - offset, cy - offset, cx + offset, cy + offset, {
            ...options,
            fill: undefined,
            strokeWidth: Math.max(element.strokeWidth * 1.4, 3),
          });
          rc.line(cx + offset, cy - offset, cx - offset, cy + offset, {
            ...options,
            fill: undefined,
            strokeWidth: Math.max(element.strokeWidth * 1.4, 3),
          });
        } else if (element.customShape === 'star') {
          // 5-pointed star
          const cx = minX + width / 2;
          const cy = minY + height / 2;
          const outerR = Math.min(width, height) / 2;
          const innerR = outerR * 0.42;
          const pts: [number, number][] = [];
          for (let i = 0; i < 10; i++) {
            const angle = (i * Math.PI) / 5 - Math.PI / 2;
            const radius = i % 2 === 0 ? outerR : innerR;
            pts.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
          }
          rc.polygon(pts, options);
        } else if (element.customShape === 'heart') {
          // Heart shape
          const w = width;
          const h = height;
          const pathData =
            `M ${minX + w * 0.5} ${minY + h * 0.85} ` +
            `C ${minX + w * 0.15} ${minY + h * 0.6}, ${minX} ${minY + h * 0.35}, ${minX + w * 0.25} ${minY + h * 0.12} ` +
            `C ${minX + w * 0.4} ${minY + h * 0.12}, ${minX + w * 0.5} ${minY + h * 0.28}, ${minX + w * 0.5} ${minY + h * 0.28} ` +
            `C ${minX + w * 0.5} ${minY + h * 0.28}, ${minX + w * 0.6} ${minY + h * 0.12}, ${minX + w * 0.75} ${minY + h * 0.12} ` +
            `C ${minX + w * 1.0} ${minY + h * 0.35}, ${minX + w * 0.85} ${minY + h * 0.6}, ${minX + w * 0.5} ${minY + h * 0.85} Z`;
          rc.path(pathData, options);
        } else if (element.customShape === 'question') {
          // Question mark
          const cx = minX + width / 2;
          const dotR = Math.max(2, Math.min(width, height) * 0.07);
          rc.circle(cx, minY + height - dotR - 2, dotR * 2, {
            ...options,
            fill: element.strokeColor,
            fillStyle: 'solid',
          });
          const pathData =
            `M ${minX + width * 0.28} ${minY + height * 0.3} ` +
            `C ${minX + width * 0.28} ${minY + height * 0.1}, ${minX + width * 0.72} ${minY + height * 0.1}, ${minX + width * 0.72} ${minY + height * 0.32} ` +
            `C ${minX + width * 0.72} ${minY + height * 0.5}, ${cx} ${minY + height * 0.52}, ${cx} ${minY + height * 0.72}`;
          rc.path(pathData, {
            ...options,
            fill: undefined,
            strokeWidth: Math.max(element.strokeWidth * 1.4, 3),
          });
        } else if (element.customShape === 'exclamation') {
          // Exclamation mark
          const cx = minX + width / 2;
          const dotR = Math.max(2, Math.min(width, height) * 0.07);
          rc.circle(cx, minY + height - dotR - 2, dotR * 2, {
            ...options,
            fill: element.strokeColor,
            fillStyle: 'solid',
          });
          rc.line(cx, minY + height * 0.12, cx, minY + height * 0.68, {
            ...options,
            strokeWidth: Math.max(element.strokeWidth * 1.6, 3.5),
          });
        } else {
          const isRound = element.edgeType !== 'sharp';
          const r = Math.min(16, Math.min(width, height) / 4);

          if (isRound && r > 1) {
            const pathData =
              `M ${minX + r} ${minY} ` +
              `L ${minX + width - r} ${minY} ` +
              `Q ${minX + width} ${minY} ${minX + width} ${minY + r} ` +
              `L ${minX + width} ${minY + height - r} ` +
              `Q ${minX + width} ${minY + height} ${minX + width - r} ${minY + height} ` +
              `L ${minX + r} ${minY + height} ` +
              `Q ${minX} ${minY + height} ${minX} ${minY + height - r} ` +
              `L ${minX} ${minY + r} ` +
              `Q ${minX} ${minY} ${minX + r} ${minY} Z`;
            rc.path(pathData, options);
          } else {
            rc.rectangle(minX, minY, width, height, options);
          }
        }
      }
      break;
    }

    case 'diamond': {
      const minX = Math.min(element.x, element.x + element.width);
      const minY = Math.min(element.y, element.y + element.height);
      const width = Math.abs(element.width);
      const height = Math.abs(element.height);

      if (width > 0 && height > 0) {
        const cx = minX + width / 2;
        const cy = minY + height / 2;
        const points: [number, number][] = [
          [cx, minY],
          [minX + width, cy],
          [cx, minY + height],
          [minX, cy],
        ];

        const isRound = element.edgeType !== 'sharp';
        const sideLen = Math.hypot(width / 2, height / 2);
        const r = Math.min(14, sideLen / 4);

        if (isRound && r > 1) {
          let pathData = '';
          for (let i = 0; i < 4; i++) {
            const prev = points[(i + 3) % 4];
            const curr = points[i];
            const next = points[(i + 1) % 4];

            const v1x = prev[0] - curr[0];
            const v1y = prev[1] - curr[1];
            const d1 = Math.hypot(v1x, v1y);

            const v2x = next[0] - curr[0];
            const v2y = next[1] - curr[1];
            const d2 = Math.hypot(v2x, v2y);

            const bx = curr[0] + (v1x / d1) * r;
            const by = curr[1] + (v1y / d1) * r;
            const ax = curr[0] + (v2x / d2) * r;
            const ay = curr[1] + (v2y / d2) * r;

            if (i === 0) {
              pathData += `M ${bx} ${by} Q ${curr[0]} ${curr[1]} ${ax} ${ay}`;
            } else {
              pathData += ` L ${bx} ${by} Q ${curr[0]} ${curr[1]} ${ax} ${ay}`;
            }
          }
          pathData += ' Z';
          rc.path(pathData, options);
        } else {
          rc.polygon(points, options);
        }
      }
      break;
    }

    case 'ellipse': {
      const minX = Math.min(element.x, element.x + element.width);
      const minY = Math.min(element.y, element.y + element.height);
      const width = Math.abs(element.width);
      const height = Math.abs(element.height);

      if (width > 0 && height > 0) {
        const cx = minX + width / 2;
        const cy = minY + height / 2;
        rc.ellipse(cx, cy, width, height, options);
      }
      break;
    }

    case 'line':
    case 'arrow': {
      const { start, mid, end, cp, isCurved } = getArrowPoints(element);
      let x1 = start.x;
      let y1 = start.y;
      let x2 = end.x;
      let y2 = end.y;
      const arrowType = element.arrowType || 'sharp';
      const isArrow = element.type === 'arrow';
      const endHeadType: Arrowhead =
        element.arrowheadEnd !== undefined
          ? element.arrowheadEnd
          : isArrow
          ? 'arrow'
          : 'none';
      const startHeadType: Arrowhead = element.arrowheadStart || 'none';

      let startAngle = Math.atan2(y1 - y2, x1 - x2);
      let endAngle = Math.atan2(y2 - y1, x2 - x1);

      if (arrowType === 'elbow') {
        const pts =
          element.elbowPoints && element.elbowPoints.length >= 2
            ? element.elbowPoints
            : getElbowPoints(element, allElements);
        const worldPts = pts.map((p) => ({
          x: element.x + p.x,
          y: element.y + p.y,
        }));

        if (worldPts.length >= 2) {
          x1 = worldPts[0].x;
          y1 = worldPts[0].y;
          x2 = worldPts[worldPts.length - 1].x;
          y2 = worldPts[worldPts.length - 1].y;

          if (worldPts.length === 2) {
            startAngle = Math.atan2(worldPts[0].y - worldPts[1].y, worldPts[0].x - worldPts[1].x);
            endAngle = Math.atan2(worldPts[1].y - worldPts[0].y, worldPts[1].x - worldPts[0].x);
          } else {
            const first = worldPts[0];
            const second = worldPts[1];
            const secondToLast = worldPts[worldPts.length - 2];
            const last = worldPts[worldPts.length - 1];

            startAngle = Math.atan2(first.y - second.y, first.x - second.x);
            endAngle = Math.atan2(last.y - secondToLast.y, last.x - secondToLast.x);
          }
        }
      } else if (isCurved) {
        startAngle = Math.atan2(y1 - cp.y, x1 - cp.x);
        endAngle = Math.atan2(y2 - cp.y, x2 - cp.x);
      }

      // Collect all text regions that should clip out the arrow line
      const knockoutBoxes: { x: number; y: number; width: number; height: number }[] = [];

      // 1. Arrow's own text (or actively editing text on this arrow)
      if (isEditingText && activeInlineText && activeInlineText.elementId === element.id) {
        const textPos = getArrowTextPosition(element);
        const fSize = activeInlineText.fontSize || element.fontSize || 20;
        const fStr = getFontFamilyString(activeInlineText.fontFamily || element.fontFamily);
        const txt = activeInlineText.text || '';
        const dims = measureTextDimensions(txt, fSize, fStr);
        const w = Math.max(dims.width, 60);
        const h = Math.max(dims.height, fSize * 1.35);
        const padX = 8;
        const padY = 5;
        knockoutBoxes.push({
          x: textPos.x - w / 2 - padX,
          y: textPos.y - h / 2 - padY,
          width: w + padX * 2,
          height: h + padY * 2,
        });
      } else if (element.text && element.text.trim().length > 0) {
        const textPos = getArrowTextPosition(element);
        const fSize = element.fontSize || 20;
        const fStr = getFontFamilyString(element.fontFamily);
        const dims = measureTextDimensions(element.text, fSize, fStr);
        const padX = 8;
        const padY = 5;
        knockoutBoxes.push({
          x: textPos.x - dims.width / 2 - padX,
          y: textPos.y - dims.height / 2 - padY,
          width: dims.width + padX * 2,
          height: dims.height + padY * 2,
        });
      }

      // 2. Overlapping standalone text elements
      if (allElements) {
        const arrowBbox = getElementBoundingBox(element);
        const expMinX = arrowBbox.minX - 10;
        const expMaxX = arrowBbox.maxX + 10;
        const expMinY = arrowBbox.minY - 10;
        const expMaxY = arrowBbox.maxY + 10;

        for (const el of allElements) {
          if (
            el.id !== element.id &&
            el.type === 'text' &&
            el.text &&
            el.text.trim().length > 0 &&
            !(activeInlineText && activeInlineText.elementId === el.id)
          ) {
            const tBbox = getElementBoundingBox(el);
            if (
              tBbox.minX <= expMaxX &&
              tBbox.maxX >= expMinX &&
              tBbox.minY <= expMaxY &&
              tBbox.maxY >= expMinY
            ) {
              const padX = 6;
              const padY = 4;
              knockoutBoxes.push({
                x: tBbox.minX - padX,
                y: tBbox.minY - padY,
                width: tBbox.width + padX * 2,
                height: tBbox.height + padY * 2,
              });
            }
          }
        }
      }

      // 3. Active inline standalone text being typed that overlaps this arrow
      if (
        activeInlineText &&
        !activeInlineText.isArrowText &&
        !activeInlineText.isStickyText &&
        activeInlineText.text.trim().length > 0
      ) {
        const fSize = activeInlineText.fontSize || 20;
        const fStr = getFontFamilyString(activeInlineText.fontFamily);
        const dims = measureTextDimensions(activeInlineText.text, fSize, fStr);
        const tX = activeInlineText.worldX;
        const tY = activeInlineText.worldY;
        const tW = dims.width;
        const tH = dims.height;
        const arrowBbox = getElementBoundingBox(element);
        if (
          tX <= arrowBbox.maxX + 10 &&
          tX + tW >= arrowBbox.minX - 10 &&
          tY <= arrowBbox.maxY + 10 &&
          tY + tH >= arrowBbox.minY - 10
        ) {
          const padX = 6;
          const padY = 4;
          knockoutBoxes.push({
            x: tX - padX,
            y: tY - padY,
            width: tW + padX * 2,
            height: tH + padY * 2,
          });
        }
      }

      // Function to render the arrow shaft
      const renderArrowShaft = () => {
        if (arrowType === 'elbow') {
          const pts =
            element.elbowPoints && element.elbowPoints.length >= 2
              ? element.elbowPoints
              : getElbowPoints(element, allElements);
          const worldPts = pts.map((p) => ({
            x: element.x + p.x,
            y: element.y + p.y,
          }));

          if (worldPts.length >= 2) {
            if (worldPts.length === 2) {
              rc.line(worldPts[0].x, worldPts[0].y, worldPts[1].x, worldPts[1].y, options);
            } else {
              const isSharp = element.edgeType === 'sharp';
              const cornerRadius = isSharp ? 0 : 12;
              let pathData = `M ${worldPts[0].x} ${worldPts[0].y}`;

              for (let i = 1; i < worldPts.length - 1; i++) {
                const prev = worldPts[i - 1];
                const curr = worldPts[i];
                const next = worldPts[i + 1];

                const v1x = prev.x - curr.x;
                const v1y = prev.y - curr.y;
                const d1 = Math.hypot(v1x, v1y);

                const v2x = next.x - curr.x;
                const v2y = next.y - curr.y;
                const d2 = Math.hypot(v2x, v2y);

                const r = Math.max(0, Math.min(cornerRadius, d1 / 2, d2 / 2));
                if (r < 1 || d1 < 1 || d2 < 1) {
                  pathData += ` L ${curr.x} ${curr.y}`;
                } else {
                  const bx = curr.x + (v1x / d1) * r;
                  const by = curr.y + (v1y / d1) * r;
                  const ax = curr.x + (v2x / d2) * r;
                  const ay = curr.y + (v2y / d2) * r;
                  pathData += ` L ${bx} ${by} Q ${curr.x} ${curr.y} ${ax} ${ay}`;
                }
              }

              const last = worldPts[worldPts.length - 1];
              pathData += ` L ${last.x} ${last.y}`;
              rc.path(pathData, options);
            }
          }
        } else if (isCurved) {
          const pathData = `M ${x1} ${y1} Q ${cp.x} ${cp.y} ${x2} ${y2}`;
          rc.path(pathData, options);
        } else {
          rc.line(x1, y1, x2, y2, options);
        }
      };

      if (knockoutBoxes.length > 0) {
        context.save();
        context.beginPath();
        // Clockwise outer rectangle covering world bounds
        context.moveTo(-1000000, -1000000);
        context.lineTo(1000000, -1000000);
        context.lineTo(1000000, 1000000);
        context.lineTo(-1000000, 1000000);
        context.closePath();

        // Counter-clockwise holes for each knockout box
        for (const box of knockoutBoxes) {
          context.moveTo(box.x, box.y);
          context.lineTo(box.x, box.y + box.height);
          context.lineTo(box.x + box.width, box.y + box.height);
          context.lineTo(box.x + box.width, box.y);
          context.closePath();
        }

        context.clip();
        renderArrowShaft();
        context.restore();
      } else {
        renderArrowShaft();
      }

      renderArrowhead(
        rc,
        { x: x2, y: y2 },
        endAngle,
        endHeadType,
        options,
        canvasBgColor
      );

      renderArrowhead(
        rc,
        { x: x1, y: y1 },
        startAngle,
        startHeadType,
        options,
        canvasBgColor
      );

      // Render text on arrow at middle snap point if present and not actively being edited
      if (element.text && element.text.trim().length > 0 && !isEditingText) {
        const textPos = getArrowTextPosition(element);
        const fontSize = element.fontSize || 20;
        const fontStr = getFontFamilyString(element.fontFamily);

        context.save();
        // Render text with 100% transparent background (no fillRect or roundRect)
        context.font = `${fontSize}px ${fontStr}`;
        context.fillStyle = getHighContrastTextColor(element.strokeColor, canvasBgColor);
        context.textAlign = 'center';
        context.textBaseline = 'middle';

        const lines = element.text.split('\n');
        const lineHeight = fontSize * 1.35;
        const startY = textPos.y - ((lines.length - 1) * lineHeight) / 2;

        lines.forEach((line, index) => {
          context.fillText(line, textPos.x, startY + index * lineHeight);
        });
        context.restore();
      }

      break;
    }

    case 'freedraw': {
      if (!element.points || element.points.length < 2) {
        rc.circle(element.x, element.y, element.strokeWidth, options);
        break;
      }

      const pointsArray: [number, number][] = element.points.map((p) => [
        element.x + p.x,
        element.y + p.y,
      ]);

      rc.linearPath(pointsArray, options);
      break;
    }

    case 'text': {
      if (!element.text || isEditingText || (activeInlineText && activeInlineText.elementId === element.id)) break;
      const fontSize = element.fontSize || 22;
      const isDarkBg = isColorDark(canvasBgColor);
      const textCol = getHighContrastTextColor(element.strokeColor, canvasBgColor);
      const bbox = getElementBoundingBox(element);

      renderFormattedMarkdownText(
        context,
        element.text,
        element.x,
        element.y,
        bbox.width,
        bbox.height,
        {
          baseFontSize: fontSize,
          fontFamily: element.fontFamily || 'sans-serif',
          defaultColor: textCol,
          isDarkCanvas: isDarkBg,
          textAlign: element.textAlign || 'left',
          isShapeCenter: false,
          defaultBold: element.bold,
          defaultItalic: element.italic,
          defaultUnderline: element.underline,
          maxWidth: bbox.width,
        }
      );
      break;
    }

    case 'image': {
      if (!element.imageUrl) break;
      const minX = Math.min(element.x, element.x + element.width);
      const minY = Math.min(element.y, element.y + element.height);
      const width = Math.abs(element.width);
      const height = Math.abs(element.height);

      let img = imageCache.get(element.imageUrl);
      if (!img) {
        img = new Image();
        img.src = element.imageUrl;
        img.crossOrigin = 'anonymous';
        imageCache.set(element.imageUrl, img);
      }

      if (img.complete && img.naturalWidth > 0) {
        context.save();
        // Optional subtle border
        context.drawImage(img, minX, minY, width, height);
        rc.rectangle(minX, minY, width, height, {
          seed: element.seed,
          stroke: element.strokeColor,
          strokeWidth: Math.max(1, element.strokeWidth / 2),
          roughness: 0.5,
          preserveVertices: true,
        });
        context.restore();
      } else {
        // Placeholder outline while loading
        rc.rectangle(minX, minY, width, height, options);
      }
      break;
    }

    case 'sticky': {
      const minX = Math.min(element.x, element.x + element.width);
      const minY = Math.min(element.y, element.y + element.height);
      const width = Math.abs(element.width);
      const height = Math.abs(element.height);

      if (width <= 0 || height <= 0) break;

      const cornerRadius = 8;
      const stickyBg =
        element.backgroundColor && element.backgroundColor !== 'transparent'
          ? element.backgroundColor
          : '#fed85d'; // Warm sunny yellow sticky note matching image

      context.save();

      // 1. Soft realistic drop-shadow (just like in the reference image)
      context.save();
      context.shadowColor = 'rgba(0, 0, 0, 0.16)';
      context.shadowBlur = 10;
      context.shadowOffsetX = 3;
      context.shadowOffsetY = 4;
      context.fillStyle = stickyBg;

      if (typeof context.roundRect === 'function') {
        context.beginPath();
        context.roundRect(minX, minY, width, height, cornerRadius);
        context.fill();
      } else {
        context.beginPath();
        context.moveTo(minX + cornerRadius, minY);
        context.lineTo(minX + width - cornerRadius, minY);
        context.quadraticCurveTo(minX + width, minY, minX + width, minY + cornerRadius);
        context.lineTo(minX + width, minY + height - cornerRadius);
        context.quadraticCurveTo(minX + width, minY + height, minX + width - cornerRadius, minY + height);
        context.lineTo(minX + cornerRadius, minY + height);
        context.quadraticCurveTo(minX, minY + height, minX, minY + height - cornerRadius);
        context.lineTo(minX, minY + cornerRadius);
        context.quadraticCurveTo(minX, minY, minX + cornerRadius, minY);
        context.closePath();
        context.fill();
      }
      context.restore();

      // 2. Solid post-it body
      context.save();
      context.fillStyle = stickyBg;
      if (typeof context.roundRect === 'function') {
        context.beginPath();
        context.roundRect(minX, minY, width, height, cornerRadius);
        context.fill();
      } else {
        context.beginPath();
        context.rect(minX, minY, width, height);
        context.fill();
      }

      if (element.strokeColor && element.strokeColor !== 'transparent' && element.strokeWidth > 0) {
        context.strokeStyle = element.strokeColor;
        context.lineWidth = Math.min(1.5, element.strokeWidth);
        if (typeof context.roundRect === 'function') {
          context.beginPath();
          context.roundRect(minX, minY, width, height, cornerRadius);
          context.stroke();
        }
      }
      context.restore();

      // 3. User text rendered inside
      if (element.text && !isEditingText) {
        const fontSize = element.fontSize || 18;
        const fontStr = getFontFamilyString(element.fontFamily);
        const textAlign = element.textAlign || 'left';
        const padX = 14;
        const padTop = 14;
        const padBottom = 32; // Reserve space for date
        const availableWidth = width - padX * 2;

        context.save();
        context.font = `${fontSize}px ${fontStr}`;
        context.fillStyle =
          element.strokeColor && element.strokeColor !== 'transparent'
            ? element.strokeColor
            : '#1f2937';
        context.textBaseline = 'top';
        context.textAlign = textAlign;

        // Clip text to stay within sticky note area
        context.beginPath();
        context.rect(minX + padX, minY + padTop, availableWidth, Math.max(10, height - padTop - padBottom));
        context.clip();

        const lines = wrapStickyText(context, element.text, availableWidth);
        const lineHeight = fontSize * 1.35;
        lines.forEach((line, index) => {
          let lineX = minX + padX;
          if (textAlign === 'center') {
            lineX = minX + width / 2;
          } else if (textAlign === 'right') {
            lineX = minX + width - padX;
          }
          context.fillText(line, lineX, minY + padTop + index * lineHeight);
        });
        context.restore();
      }

      // 4. Date badge in bottom-right corner ("13 Sep") matching reference image
      const dateText = element.dateText || getFormattedDateText();
      if (dateText) {
        context.save();
        const dateFontSize = Math.max(11, Math.min(13, Math.round(width * 0.07)));
        context.font = `500 ${dateFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        context.fillStyle = 'rgba(30, 41, 59, 0.70)';
        context.textAlign = 'right';
        context.textBaseline = 'bottom';
        context.fillText(dateText, minX + width - 14, minY + height - 12);
        context.restore();
      }

      context.restore();
      break;
    }

    case 'checklist': {
      renderChecklistCard(context, element, canvasBgColor, isEditingText);
      break;
    }
  }

  // Render centered text inside container shapes (rectangle, diamond, ellipse, customShape)
  if (
    element.text &&
    element.text.trim().length > 0 &&
    !isEditingText &&
    (!activeInlineText || activeInlineText.elementId !== element.id) &&
    element.type !== 'text' &&
    element.type !== 'sticky' &&
    element.type !== 'checklist' &&
    element.type !== 'arrow' &&
    element.type !== 'line' &&
    element.type !== 'frame'
  ) {
    const minX = Math.min(element.x, element.x + element.width);
    const minY = Math.min(element.y, element.y + element.height);
    const width = Math.abs(element.width);
    const height = Math.abs(element.height);

    if (width > 20 && height > 16) {
      const fontSize = element.fontSize || (width < 90 || height < 50 ? 14 : 17);
      const isDarkBg = isColorDark(canvasBgColor);
      const textCol = getHighContrastTextColor(element.strokeColor, canvasBgColor);

      renderFormattedMarkdownText(
        context,
        element.text,
        minX,
        minY,
        width,
        height,
        {
          baseFontSize: fontSize,
          fontFamily: element.fontFamily || 'sans-serif',
          defaultColor: textCol,
          isDarkCanvas: isDarkBg,
          textAlign: element.textAlign || 'center',
          isShapeCenter: true,
          defaultBold: element.bold,
          defaultItalic: element.italic,
          defaultUnderline: element.underline,
        }
      );
    }
  }

  context.restore();
}

export function renderSelectionOverlay(
  context: CanvasRenderingContext2D,
  element: CanvasElement,
  zoom: number,
  hoveredHandle?: ArrowHandleType | null
): void {
  context.save();

  // For arrows and lines: render dedicated endpoint, curvature, and segment handles
  // without the rectangular bounding box or corner resize boxes (matching Excalidraw)
  if (element.type === 'arrow' || element.type === 'line') {
    const endRadius = 5.5 / zoom;

    if (element.arrowType === 'elbow') {
      const pts =
        element.elbowPoints && element.elbowPoints.length >= 2
          ? element.elbowPoints
          : getElbowPoints(element);
      const start = { x: element.x + pts[0].x, y: element.y + pts[0].y };
      const end = {
        x: element.x + pts[pts.length - 1].x,
        y: element.y + pts[pts.length - 1].y,
      };

      // Start handle
      context.beginPath();
      context.arc(start.x, start.y, endRadius, 0, Math.PI * 2);
      context.fillStyle = '#ffffff';
      context.fill();
      context.strokeStyle = '#6366f1';
      context.lineWidth = 1.5 / zoom;
      context.stroke();

      // End handle
      context.beginPath();
      context.arc(end.x, end.y, endRadius, 0, Math.PI * 2);
      context.fillStyle = '#ffffff';
      context.fill();
      context.strokeStyle = '#6366f1';
      context.lineWidth = 1.5 / zoom;
      context.stroke();

      // Draggable Segment Handles (Signature Purple Circles like in video!)
      const segHandles = getElbowSegmentHandles(element);
      const segRadius = 6.5 / zoom;

      for (const sh of segHandles) {
        const isHovered = hoveredHandle === `segment-${sh.segmentIndex}`;
        const currentRadius = isHovered ? 8.5 / zoom : segRadius;

        if (isHovered) {
          context.beginPath();
          context.arc(sh.worldPoint.x, sh.worldPoint.y, currentRadius + 5 / zoom, 0, Math.PI * 2);
          context.fillStyle = 'rgba(99, 102, 241, 0.28)';
          context.fill();
          context.strokeStyle = '#6366f1';
          context.lineWidth = 1.5 / zoom;
          context.stroke();
        }

        // Outer purple circle
        context.beginPath();
        context.arc(sh.worldPoint.x, sh.worldPoint.y, currentRadius, 0, Math.PI * 2);
        context.fillStyle = '#6366f1';
        context.fill();
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2 / zoom;
        context.stroke();

        // Inner white dot
        context.beginPath();
        context.arc(sh.worldPoint.x, sh.worldPoint.y, 2.2 / zoom, 0, Math.PI * 2);
        context.fillStyle = '#ffffff';
        context.fill();
      }

      // Draggable Text Box Outline if arrow has text
      if (element.text && element.text.trim().length > 0) {
        const textPos = getArrowTextPosition(element);
        const fontSize = element.fontSize || 20;
        const fontStr = getFontFamilyString(element.fontFamily);
        const dims = measureTextDimensions(element.text, fontSize, fontStr);
        const padX = 6 / zoom;
        const padY = 4 / zoom;
        const boxW = dims.width + padX * 2;
        const boxH = dims.height + padY * 2;
        const boxX = textPos.x - boxW / 2;
        const boxY = textPos.y - boxH / 2;

        context.save();
        context.beginPath();
        context.setLineDash([4 / zoom, 3 / zoom]);
        context.strokeStyle = '#6366f1';
        context.lineWidth = 1.2 / zoom;
        context.strokeRect(boxX, boxY, boxW, boxH);

        // Slide indicator pills/dots on left & right of text box
        context.fillStyle = '#6366f1';
        context.beginPath();
        context.arc(boxX, textPos.y, 2.5 / zoom, 0, Math.PI * 2);
        context.arc(boxX + boxW, textPos.y, 2.5 / zoom, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      context.restore();
      return;
    }

    // Curved or straight arrow
    const { start, mid, end, isCurved } = getArrowPoints(element);

    // Start handle
    const isStartHovered = hoveredHandle === 'start';
    if (isStartHovered) {
      context.beginPath();
      context.arc(start.x, start.y, endRadius + 4 / zoom, 0, Math.PI * 2);
      context.fillStyle = 'rgba(99, 102, 241, 0.25)';
      context.fill();
    }
    context.beginPath();
    context.arc(start.x, start.y, isStartHovered ? endRadius + 1 / zoom : endRadius, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
    context.strokeStyle = '#6366f1';
    context.lineWidth = 1.5 / zoom;
    context.stroke();

    // End handle
    const isEndHovered = hoveredHandle === 'end';
    if (isEndHovered) {
      context.beginPath();
      context.arc(end.x, end.y, endRadius + 4 / zoom, 0, Math.PI * 2);
      context.fillStyle = 'rgba(99, 102, 241, 0.25)';
      context.fill();
    }
    context.beginPath();
    context.arc(end.x, end.y, isEndHovered ? endRadius + 1 / zoom : endRadius, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
    context.strokeStyle = '#6366f1';
    context.lineWidth = 1.5 / zoom;
    context.stroke();

    // Middle handle / snap point (orta kavis yuvarlağı) for curved or straight arrow
    const midPoint = getArrowMidpoint(element);
    const isMidHovered = hoveredHandle === 'mid';
    const baseMidRadius = (isCurved || element.arrowType === 'round' || element.midPoint) ? 6.5 / zoom : 5.5 / zoom;
    const midRadius = isMidHovered ? baseMidRadius + 2.5 / zoom : baseMidRadius;

    // Glowing halo ring around the middle circle when hovered!
    if (isMidHovered) {
      context.beginPath();
      context.arc(midPoint.x, midPoint.y, midRadius + 5 / zoom, 0, Math.PI * 2);
      context.fillStyle = 'rgba(99, 102, 241, 0.28)';
      context.fill();
      context.strokeStyle = '#6366f1';
      context.lineWidth = 1.5 / zoom;
      context.stroke();
    }

    context.beginPath();
    context.arc(midPoint.x, midPoint.y, midRadius, 0, Math.PI * 2);
    context.fillStyle = '#6366f1';
    context.fill();
    context.strokeStyle = '#ffffff';
    context.lineWidth = (isMidHovered ? 2.5 : 2) / zoom;
    context.stroke();

    // Inner white dot
    context.beginPath();
    context.arc(midPoint.x, midPoint.y, (isMidHovered ? 2.5 : 2) / zoom, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();

    // Draggable Text Box Outline if arrow has text
    if (element.text && element.text.trim().length > 0) {
      const textPos = getArrowTextPosition(element);
      const fontSize = element.fontSize || 20;
      const fontStr = getFontFamilyString(element.fontFamily);
      const dims = measureTextDimensions(element.text, fontSize, fontStr);
      const padX = 6 / zoom;
      const padY = 4 / zoom;
      const boxW = dims.width + padX * 2;
      const boxH = dims.height + padY * 2;
      const boxX = textPos.x - boxW / 2;
      const boxY = textPos.y - boxH / 2;

      context.save();
      context.beginPath();
      context.setLineDash([4 / zoom, 3 / zoom]);
      context.strokeStyle = '#6366f1';
      context.lineWidth = 1.2 / zoom;
      context.strokeRect(boxX, boxY, boxW, boxH);

      // Slide indicator pills/dots on left & right of text box
      context.fillStyle = '#6366f1';
      context.beginPath();
      context.arc(boxX, textPos.y, 2.5 / zoom, 0, Math.PI * 2);
      context.arc(boxX + boxW, textPos.y, 2.5 / zoom, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    context.restore();
    return;
  }

  const isFrame = element.type === 'frame';
  const isRotated = !!(element.angle && element.angle !== 0);
  const bbox = isRotated ? getElementBaseBoundingBox(element) : getElementBoundingBox(element);
  if (isRotated) {
    const cx = bbox.minX + bbox.width / 2;
    const cy = bbox.minY + bbox.height / 2;
    context.translate(cx, cy);
    context.rotate(element.angle!);
    context.translate(-cx, -cy);
  }

  const padding = isFrame ? 0 : 6 / zoom;
  const minX = bbox.minX - padding;
  const minY = bbox.minY - padding;
  const width = bbox.width + padding * 2;
  const height = bbox.height + padding * 2;

  const accentColor = isFrame ? (element.strokeColor || '#3b82f6') : '#6366f1';

  if (element.locked) {
    context.restore();
    return;
  }

  // Dashed outline
  context.strokeStyle = accentColor;
  context.lineWidth = 1.5 / zoom;
  context.setLineDash(isFrame ? [5 / zoom, 4 / zoom] : [6 / zoom, 4 / zoom]);
  context.strokeRect(minX, minY, width, height);

  // Corner resize handles
  const handleSize = 8 / zoom;
  const halfHandle = handleSize / 2;

  const corners = [
    { x: minX, y: minY },
    { x: minX + width, y: minY },
    { x: minX + width, y: minY + height },
    { x: minX, y: minY + height },
  ];

  context.setLineDash([]);
  context.fillStyle = '#ffffff';
  context.strokeStyle = accentColor;
  context.lineWidth = 1.5 / zoom;

  for (const corner of corners) {
    context.fillRect(
      corner.x - halfHandle,
      corner.y - halfHandle,
      handleSize,
      handleSize
    );
    context.strokeRect(
      corner.x - halfHandle,
      corner.y - halfHandle,
      handleSize,
      handleSize
    );
  }

  // Side edge handles (left & right borders) for intuitive horizontal width resizing
  const edgeHandleW = 5 / zoom;
  const edgeHandleH = 14 / zoom;
  const edgeHandles = [
    { x: minX, y: minY + height / 2 },
    { x: minX + width, y: minY + height / 2 },
  ];

  for (const edge of edgeHandles) {
    context.beginPath();
    const r = 2 / zoom;
    if (typeof context.roundRect === 'function') {
      context.roundRect(
        edge.x - edgeHandleW / 2,
        edge.y - edgeHandleH / 2,
        edgeHandleW,
        edgeHandleH,
        r
      );
    } else {
      context.rect(
        edge.x - edgeHandleW / 2,
        edge.y - edgeHandleH / 2,
        edgeHandleW,
        edgeHandleH
      );
    }
    context.fillStyle = '#ffffff';
    context.fill();
    context.stroke();
  }


  // Rotation stem & handle
  if (!isFrame) {
    const stemTop = minY - 20 / zoom;
    const stemX = minX + width / 2;
    context.beginPath();
    context.strokeStyle = accentColor;
    context.lineWidth = 1.2 / zoom;
    context.moveTo(stemX, minY);
    context.lineTo(stemX, stemTop);
    context.stroke();

    const rotateHandleRadius = 4.5 / zoom;
    context.beginPath();
    context.arc(stemX, stemTop, rotateHandleRadius, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
    context.strokeStyle = accentColor;
    context.lineWidth = 1.5 / zoom;
    context.stroke();
  }

  context.restore();
}

export function renderGroupSelectionOverlay(
  context: CanvasRenderingContext2D,
  elements: CanvasElement[],
  zoom: number
): void {
  if (elements.length <= 1) return;
  context.save();
  const bbox = getGroupBoundingBox(elements);
  const padding = 6 / zoom;
  const minX = bbox.minX - padding;
  const minY = bbox.minY - padding;
  const width = bbox.width + padding * 2;
  const height = bbox.height + padding * 2;
  const accentColor = '#6366f1';

  // Dashed outline
  context.strokeStyle = accentColor;
  context.lineWidth = 1.5 / zoom;
  context.setLineDash([6 / zoom, 4 / zoom]);
  context.strokeRect(minX, minY, width, height);

  // Corner resize handles
  const handleSize = 8 / zoom;
  const halfHandle = handleSize / 2;

  const corners = [
    { x: minX, y: minY },
    { x: minX + width, y: minY },
    { x: minX + width, y: minY + height },
    { x: minX, y: minY + height },
  ];

  context.setLineDash([]);
  context.fillStyle = '#ffffff';
  context.strokeStyle = accentColor;
  context.lineWidth = 1.5 / zoom;

  for (const corner of corners) {
    context.fillRect(
      corner.x - halfHandle,
      corner.y - halfHandle,
      handleSize,
      handleSize
    );
    context.strokeRect(
      corner.x - halfHandle,
      corner.y - halfHandle,
      handleSize,
      handleSize
    );
  }

  // Rotation stem & handle
  const stemTop = minY - 20 / zoom;
  const stemX = minX + width / 2;
  context.beginPath();
  context.strokeStyle = accentColor;
  context.lineWidth = 1.2 / zoom;
  context.moveTo(stemX, minY);
  context.lineTo(stemX, stemTop);
  context.stroke();

  const rotateHandleRadius = 4.5 / zoom;
  context.beginPath();
  context.arc(stemX, stemTop, rotateHandleRadius, 0, Math.PI * 2);
  context.fillStyle = '#ffffff';
  context.fill();
  context.strokeStyle = accentColor;
  context.lineWidth = 1.5 / zoom;
  context.stroke();

  context.restore();
}

export function renderSnapPoints(
  context: CanvasRenderingContext2D,
  elements: CanvasElement[],
  activeSnap: { point: { x: number; y: number }; elementId: string } | null,
  targetElementId: string | null,
  zoom: number
): void {
  if (!targetElementId) return;

  const targetEl = elements.find((el) => el.id === targetElementId);
  if (!targetEl || !isBindableElement(targetEl)) return;

  context.save();

  const bbox = getElementBoundingBox(targetEl);
  const { minX, minY, maxX, maxY, width, height } = bbox;
  const midX = minX + width / 2;
  const midY = minY + height / 2;
  const pad = 2 / zoom;

  // 1. Draw shape boundary silhouette highlight & subtle backdrop
  context.save();
  context.strokeStyle = 'rgba(99, 102, 241, 0.45)';
  context.lineWidth = 1.5 / zoom;
  context.setLineDash([4 / zoom, 3 / zoom]);

  if (targetEl.type === 'rectangle' || targetEl.type === 'text' || targetEl.type === 'sticky') {
    context.fillStyle = 'rgba(99, 102, 241, 0.035)';
    context.fillRect(minX - pad, minY - pad, width + pad * 2, height + pad * 2);
    context.strokeRect(minX - pad, minY - pad, width + pad * 2, height + pad * 2);
  } else if (targetEl.type === 'diamond') {
    context.beginPath();
    context.moveTo(midX, minY - pad);
    context.lineTo(maxX + pad, midY);
    context.lineTo(midX, maxY + pad);
    context.lineTo(minX - pad, midY);
    context.closePath();
    context.fillStyle = 'rgba(99, 102, 241, 0.035)';
    context.fill();
    context.stroke();
  } else if (targetEl.type === 'ellipse') {
    context.beginPath();
    context.ellipse(midX, midY, width / 2 + pad, height / 2 + pad, 0, 0, Math.PI * 2);
    context.fillStyle = 'rgba(99, 102, 241, 0.035)';
    context.fill();
    context.stroke();
  }
  context.restore();

  // 1. Draw outer perimeter cage connecting all snap points ("dış kısımlarında düz kafes")
  // Clean outer boundary line connecting the corners and middles
  context.save();
  context.strokeStyle = 'rgba(99, 102, 241, 0.75)';
  context.lineWidth = 1.5 / zoom;
  context.setLineDash([5 / zoom, 3.5 / zoom]);

  if (targetEl.type === 'rectangle' || targetEl.type === 'text' || targetEl.type === 'sticky') {
    context.strokeRect(minX, minY, width, height);
  } else if (targetEl.type === 'diamond') {
    context.beginPath();
    context.moveTo(midX, minY);
    context.lineTo(maxX, midY);
    context.lineTo(midX, maxY);
    context.lineTo(minX, midY);
    context.closePath();
    context.stroke();
  } else if (targetEl.type === 'ellipse') {
    context.beginPath();
    context.ellipse(midX, midY, width / 2, height / 2, 0, 0, Math.PI * 2);
    context.stroke();
  } else {
    context.strokeRect(minX, minY, width, height);
  }
  context.restore();

  // 2. Draw corner cage brackets for rectangle & text & sticky ("köşede kafesler")
  if (targetEl.type === 'rectangle' || targetEl.type === 'text' || targetEl.type === 'sticky') {
    context.save();
    context.strokeStyle = '#4f46e5';
    context.lineWidth = 2 / zoom;
    const bSize = Math.min(10 / zoom, Math.min(width, height) * 0.25);

    // Top-Left corner bracket
    context.beginPath();
    context.moveTo(minX, minY + bSize);
    context.lineTo(minX, minY);
    context.lineTo(minX + bSize, minY);
    context.stroke();

    // Top-Right corner bracket
    context.beginPath();
    context.moveTo(maxX - bSize, minY);
    context.lineTo(maxX, minY);
    context.lineTo(maxX, minY + bSize);
    context.stroke();

    // Bottom-Right corner bracket
    context.beginPath();
    context.moveTo(maxX, maxY - bSize);
    context.lineTo(maxX, maxY);
    context.lineTo(maxX - bSize, maxY);
    context.stroke();

    // Bottom-Left corner bracket
    context.beginPath();
    context.moveTo(minX + bSize, maxY);
    context.lineTo(minX, maxY);
    context.lineTo(minX, maxY - bSize);
    context.stroke();

    context.restore();
  }

  // 3. Render discrete snap point anchors at corners and middles ("köşede ve ortada")
  const snapPoints = getElementSnapPoints(targetEl);
  for (const sp of snapPoints) {
    const isSnapped =
      activeSnap &&
      activeSnap.elementId === targetEl.id &&
      Math.hypot(sp.point.x - activeSnap.point.x, sp.point.y - activeSnap.point.y) < 2;

    if (!isSnapped) {
      context.beginPath();
      context.arc(sp.point.x, sp.point.y, 3.5 / zoom, 0, Math.PI * 2);
      context.fillStyle = '#ffffff';
      context.fill();
      context.strokeStyle = '#6366f1';
      context.lineWidth = 1.4 / zoom;
      context.stroke();
    }
  }

  // 4. Render active snapped point anywhere on the connecting perimeter or corner/middle
  // ("o birleştirdiğim kısımada istediğim gibi arrowlarımın baş kısımların snap edebileyim")
  if (activeSnap && activeSnap.elementId === targetEl.id) {
    // Outer pulsing ring
    context.beginPath();
    context.arc(activeSnap.point.x, activeSnap.point.y, 8.5 / zoom, 0, Math.PI * 2);
    context.fillStyle = 'rgba(99, 102, 241, 0.28)';
    context.fill();

    // Inner solid dot with white rim
    context.beginPath();
    context.arc(activeSnap.point.x, activeSnap.point.y, 4.5 / zoom, 0, Math.PI * 2);
    context.fillStyle = '#4f46e5';
    context.fill();
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2 / zoom;
    context.stroke();
  }

  context.restore();
}

export function wrapStickyText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const safeMaxWidth = Math.max(20, maxWidth);
  const result: string[] = [];
  const paragraphs = text.split('\n');

  for (const para of paragraphs) {
    if (para === '') {
      result.push('');
      continue;
    }
    const words = para.split(' ');
    let currentLine = '';

    for (const word of words) {
      const wordWidth = context.measureText(word).width;

      if (wordWidth > safeMaxWidth) {
        // If there's already content in currentLine, flush it to a new line
        if (currentLine) {
          result.push(currentLine);
          currentLine = '';
        }
        // Break long unbreakable word character-by-character
        let subWord = '';
        for (const char of word) {
          const testCharLine = subWord + char;
          if (context.measureText(testCharLine).width > safeMaxWidth && subWord) {
            result.push(subWord);
            subWord = char;
          } else {
            subWord = testCharLine;
          }
        }
        currentLine = subWord;
      } else {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testWidth = context.measureText(testLine).width;
        if (testWidth > safeMaxWidth && currentLine) {
          result.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
    }
    if (currentLine) {
      result.push(currentLine);
    }
  }

  return result;
}

export function calculateStickyMinHeight(
  text: string,
  width: number,
  fontSize: number,
  fontFamily?: string
): number {
  if (!text || !text.trim()) return 180;
  const padTop = 14;
  const padBottom = 32;
  const padX = 14;
  const availableWidth = Math.max(30, width - padX * 2);
  const fontStr = getFontFamilyString(fontFamily);

  if (typeof document === 'undefined') return 180;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return 180;

  ctx.font = `${fontSize}px ${fontStr}`;
  const lines = wrapStickyText(ctx, text, availableWidth);
  const lineHeight = fontSize * 1.35;
  const needed = padTop + lines.length * lineHeight + padBottom;

  return Math.max(180, Math.ceil(needed));
}

export function getFormattedDateText(): string {
  const d = new Date();
  const day = d.getDate();
  const month = d.toLocaleString('en-US', { month: 'short' });
  return `${day} ${month}`;
}
