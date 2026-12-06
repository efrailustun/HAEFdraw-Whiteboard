import { getFontFamilyString } from './mathUtils';

export interface TextSpan {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  code?: boolean;
}

export interface LayoutLine {
  spans: TextSpan[];
  spanWidths: number[];
  totalWidth: number;
  fontSize: number;
  lineHeight: number;
  isHeading: boolean;
  listPrefix?: string;
  listPrefixWidth?: number;
  hangingIndent?: number;
  isContinuation?: boolean;
  isBlank?: boolean;
}

export interface MarkdownLayoutResult {
  lines: LayoutLine[];
  totalWidth: number;
  totalHeight: number;
}

export interface MarkdownRenderOptions {
  baseFontSize: number;
  fontFamily: string;
  defaultColor: string;
  isDarkCanvas: boolean;
  textAlign?: 'left' | 'center' | 'right';
  maxWidth?: number;
  isShapeCenter?: boolean;
  defaultBold?: boolean;
  defaultItalic?: boolean;
  defaultUnderline?: boolean;
}

/**
 * Parses inline markdown tokens:
 * - **bold** or __bold__
 * - *italic* or _italic_
 * - <u>underline</u> or <ins>underline</ins>
 * - `inline code`
 */
export function parseMarkdownSpans(
  line: string,
  inherited?: { bold?: boolean; italic?: boolean; underline?: boolean }
): TextSpan[] {
  if (!line) return [];
  const spans: TextSpan[] = [];
  const regex = /(\*\*(?:[^*]|\*(?!\*))+\*\*|__(?:[^_]|_(?!_))+__|`[^`]+`|\*[^*]+\*|_[^_]+_|<b>.*?<\/b>|<strong>.*?<\/strong>|<i>.*?<\/i>|<em>.*?<\/em>|<u>.*?<\/u>|<ins>.*?<\/ins>|<code>.*?<\/code>)/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      spans.push({
        text: line.substring(lastIndex, match.index),
        bold: inherited?.bold,
        italic: inherited?.italic,
        underline: inherited?.underline,
      });
    }
    const token = match[0];
    const lowerToken = token.toLowerCase();

    if (token.startsWith('`') && token.endsWith('`')) {
      spans.push({ text: token.slice(1, -1), code: true });
    } else if (lowerToken.startsWith('<code>') && lowerToken.endsWith('</code>')) {
      spans.push({ text: token.slice(6, -7), code: true });
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      const inner = token.slice(2, -2);
      const subSpans = parseMarkdownSpans(inner, {
        bold: true,
        italic: inherited?.italic,
        underline: inherited?.underline,
      });
      spans.push(...subSpans);
    } else if (lowerToken.startsWith('<b>') && lowerToken.endsWith('</b>')) {
      const inner = token.slice(3, -4);
      const subSpans = parseMarkdownSpans(inner, {
        bold: true,
        italic: inherited?.italic,
        underline: inherited?.underline,
      });
      spans.push(...subSpans);
    } else if (lowerToken.startsWith('<strong>') && lowerToken.endsWith('</strong>')) {
      const inner = token.slice(8, -9);
      const subSpans = parseMarkdownSpans(inner, {
        bold: true,
        italic: inherited?.italic,
        underline: inherited?.underline,
      });
      spans.push(...subSpans);
    } else if (lowerToken.startsWith('<i>') && lowerToken.endsWith('</i>')) {
      const inner = token.slice(3, -4);
      const subSpans = parseMarkdownSpans(inner, {
        bold: inherited?.bold,
        italic: true,
        underline: inherited?.underline,
      });
      spans.push(...subSpans);
    } else if (lowerToken.startsWith('<em>') && lowerToken.endsWith('</em>')) {
      const inner = token.slice(4, -5);
      const subSpans = parseMarkdownSpans(inner, {
        bold: inherited?.bold,
        italic: true,
        underline: inherited?.underline,
      });
      spans.push(...subSpans);
    } else if (lowerToken.startsWith('<u>') && lowerToken.endsWith('</u>')) {
      const inner = token.slice(3, -4);
      const subSpans = parseMarkdownSpans(inner, {
        bold: inherited?.bold,
        italic: inherited?.italic,
        underline: true,
      });
      spans.push(...subSpans);
    } else if (lowerToken.startsWith('<ins>') && lowerToken.endsWith('</ins>')) {
      const inner = token.slice(5, -6);
      const subSpans = parseMarkdownSpans(inner, {
        bold: inherited?.bold,
        italic: inherited?.italic,
        underline: true,
      });
      spans.push(...subSpans);
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      const inner = token.slice(1, -1);
      const subSpans = parseMarkdownSpans(inner, {
        bold: inherited?.bold,
        italic: true,
        underline: inherited?.underline,
      });
      spans.push(...subSpans);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    spans.push({
      text: line.substring(lastIndex),
      bold: inherited?.bold,
      italic: inherited?.italic,
      underline: inherited?.underline,
    });
  }

  return spans.length > 0
    ? spans
    : [
        {
          text: line,
          bold: inherited?.bold,
          italic: inherited?.italic,
          underline: inherited?.underline,
        },
      ];
}

// Setup shared offscreen canvas for measuring text efficiently
let sharedMeasureCanvas: HTMLCanvasElement | null = null;
let sharedMeasureCtx: CanvasRenderingContext2D | null = null;
function getSharedMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sharedMeasureCtx) {
    sharedMeasureCanvas = document.createElement('canvas');
    sharedMeasureCtx = sharedMeasureCanvas.getContext('2d');
  }
  return sharedMeasureCtx;
}

/**
 * Calculates line layout, wrapping, bullet indents, and total dimensions.
 */
export function layoutMarkdownContent(
  rawText: string,
  baseFontSize: number,
  fontFamily: string,
  maxWrapWidth?: number,
  defaultBold = false,
  defaultItalic = false,
  defaultUnderline = false
): MarkdownLayoutResult {
  if (!rawText) {
    return { lines: [], totalWidth: 0, totalHeight: 0 };
  }

  const fontStr = getFontFamilyString(fontFamily);
  const measureCtx = getSharedMeasureCtx();

  const measureSpan = (text: string, font: string, isCode = false): number => {
    if (!text) return 0;
    if (measureCtx) {
      measureCtx.font = font;
      return measureCtx.measureText(text).width + (isCode ? 8 : 0);
    }
    return text.length * baseFontSize * 0.58 + (isCode ? 8 : 0);
  };

  // Normalize non-breaking spaces and carriage returns
  const cleanText = rawText
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  const rawLines = cleanText.split('\n');
  const resultLines: LayoutLine[] = [];
  let maxLineWidth = 0;
  let totalHeight = 0;

  for (const rawLine of rawLines) {
    // Blank line
    if (!rawLine.trim()) {
      const blankLineH = Math.round(baseFontSize * 0.7);
      resultLines.push({
        spans: [],
        spanWidths: [],
        totalWidth: 0,
        fontSize: baseFontSize,
        lineHeight: blankLineH,
        isHeading: false,
        isBlank: true,
      });
      totalHeight += blankLineH;
      continue;
    }

    let lineText = rawLine;
    let lineFontSize = baseFontSize;
    let isHeading = false;
    let listPrefix: string | undefined = undefined;
    let indentSpaces = 0;

    // Detect indentation
    const indentMatch = lineText.match(/^(\s+)/);
    if (indentMatch) {
      indentSpaces = indentMatch[1].length;
    }

    // Headings
    if (lineText.startsWith('#### ')) {
      isHeading = true;
      lineFontSize = Math.round(baseFontSize * 1.1);
      lineText = lineText.slice(5);
    } else if (lineText.startsWith('### ')) {
      isHeading = true;
      lineFontSize = Math.round(baseFontSize * 1.18);
      lineText = lineText.slice(4);
    } else if (lineText.startsWith('## ')) {
      isHeading = true;
      lineFontSize = Math.round(baseFontSize * 1.3);
      lineText = lineText.slice(3);
    } else if (lineText.startsWith('# ')) {
      isHeading = true;
      lineFontSize = Math.round(baseFontSize * 1.45);
      lineText = lineText.slice(2);
    } else if (/^(\s*[-*+•●○◦⦿∙·⁃]|\s*[\u2022\u25CF\u25CB\u25E6\u29BF\u2219\u00B7\u2043])[\s\u00A0]*/.test(lineText)) {
      // Bullet list item
      listPrefix = '• ';
      lineText = lineText.replace(/^(\s*[-*+•●○◦⦿∙·⁃]|\s*[\u2022\u25CF\u25CB\u25E6\u29BF\u2219\u00B7\u2043])[\s\u00A0]*/, '');
    } else if (/^\s*(\d+\.)\s*/.test(lineText)) {
      // Numbered list item
      const numMatch = lineText.match(/^\s*(\d+\.)\s*/);
      listPrefix = numMatch ? numMatch[1] + ' ' : '1. ';
      lineText = lineText.replace(/^\s*\d+\.\s*/, '');
    }

    const lineHeight = Math.round(lineFontSize * 1.35);
    const prefixFont = `bold ${lineFontSize}px ${fontStr}`;
    let listPrefixWidth = 0;
    if (listPrefix) {
      const basePrefixW = listPrefix.trim() === '•' ? Math.max(16, Math.round(lineFontSize * 0.9)) : measureSpan(listPrefix, prefixFont);
      listPrefixWidth = basePrefixW + (indentSpaces > 1 ? indentSpaces * 6 : 0);
    }

    const spans = parseMarkdownSpans(lineText);

    // If maxWrapWidth is not specified, measure single unwrapped line
    if (!maxWrapWidth || maxWrapWidth <= 0) {
      let lineW = listPrefixWidth;
      const spanWs: number[] = [];

      for (const span of spans) {
        const isBold = defaultBold || isHeading || span.bold;
        const isItalic = defaultItalic || span.italic;
        const font = span.code
          ? `${lineFontSize - 1}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
          : `${isBold ? 'bold ' : ''}${isItalic ? 'italic ' : ''}${lineFontSize}px ${fontStr}`;
        const w = measureSpan(span.text, font, span.code);
        spanWs.push(w);
        lineW += w;
      }

      resultLines.push({
        spans,
        spanWidths: spanWs,
        totalWidth: lineW,
        fontSize: lineFontSize,
        lineHeight,
        isHeading,
        listPrefix,
        listPrefixWidth,
      });

      if (lineW > maxLineWidth) maxLineWidth = lineW;
      totalHeight += lineHeight;
      continue;
    }

    // Wrap line with maxWrapWidth
    // Account for 16px horizontal internal padding (8px left, 8px right)
    const effectiveWrapLimit = Math.max(50, maxWrapWidth - 16);
    const hangingIndent = listPrefix ? listPrefixWidth : 0;
    const availableFirstLineWidth = Math.max(40, effectiveWrapLimit - listPrefixWidth);
    const availableSubsequentWidth = Math.max(40, effectiveWrapLimit - hangingIndent);

    // Break spans into word tokens for word wrapping
    interface WordToken {
      text: string;
      bold?: boolean;
      italic?: boolean;
      underline?: boolean;
      code?: boolean;
      width: number;
    }

    const tokens: WordToken[] = [];
    for (const span of spans) {
      const isBold = defaultBold || isHeading || span.bold;
      const isItalic = defaultItalic || span.italic;
      const font = span.code
        ? `${lineFontSize - 1}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
        : `${isBold ? 'bold ' : ''}${isItalic ? 'italic ' : ''}${lineFontSize}px ${fontStr}`;

      if (span.code) {
        // Treat code span as atomic token
        tokens.push({
          text: span.text,
          code: true,
          width: measureSpan(span.text, font, true),
        });
      } else {
        // Split on word boundaries while preserving whitespace
        const words = span.text.match(/\S+|\s+/g) || [span.text];
        for (const w of words) {
          tokens.push({
            text: w,
            bold: span.bold,
            italic: span.italic,
            underline: span.underline,
            width: measureSpan(w, font, false),
          });
        }
      }
    }

    // Accumulate tokens into sublines
    let isFirstSubLine = true;
    let currentSubLineSpans: TextSpan[] = [];
    let currentSubLineSpanWidths: number[] = [];
    let currentSubLineWidth = 0;

    const commitSubLine = () => {
      if (currentSubLineSpans.length === 0 && !isFirstSubLine) return;
      const effectiveTotalWidth =
        currentSubLineWidth + (isFirstSubLine ? listPrefixWidth : hangingIndent);

      resultLines.push({
        spans: currentSubLineSpans,
        spanWidths: currentSubLineSpanWidths,
        totalWidth: effectiveTotalWidth,
        fontSize: lineFontSize,
        lineHeight,
        isHeading,
        listPrefix: isFirstSubLine ? listPrefix : undefined,
        listPrefixWidth: isFirstSubLine ? listPrefixWidth : 0,
        hangingIndent: !isFirstSubLine && hangingIndent > 0 ? hangingIndent : 0,
        isContinuation: !isFirstSubLine,
      });

      if (effectiveTotalWidth > maxLineWidth) maxLineWidth = effectiveTotalWidth;
      totalHeight += lineHeight;

      currentSubLineSpans = [];
      currentSubLineSpanWidths = [];
      currentSubLineWidth = 0;
      isFirstSubLine = false;
    };

    for (const token of tokens) {
      const allowedWidth = isFirstSubLine ? availableFirstLineWidth : availableSubsequentWidth;

      // If token is just leading whitespace on a new wrapped subline, skip it
      if (!isFirstSubLine && currentSubLineWidth === 0 && !token.text.trim()) {
        continue;
      }

      if (currentSubLineWidth + token.width > allowedWidth && currentSubLineWidth > 0) {
        commitSubLine();
      }

      // If a single word or token is STILL wider than allowedWidth on an empty subline,
      // break it into character chunks so it wraps properly within the box
      if (!token.code && token.width > allowedWidth && currentSubLineWidth === 0) {
        const tokenFont = `${token.bold ? 'bold ' : ''}${token.italic ? 'italic ' : ''}${lineFontSize}px ${fontStr}`;
        let currentChunk = '';
        let currentChunkW = 0;
        for (const char of token.text) {
          const charW = measureSpan(char, tokenFont, false);
          if (currentChunkW + charW > allowedWidth && currentChunk.length > 0) {
            currentSubLineSpans.push({
              text: currentChunk,
              bold: token.bold,
              italic: token.italic,
            });
            currentSubLineSpanWidths.push(currentChunkW);
            currentSubLineWidth = currentChunkW;
            commitSubLine();
            currentChunk = char;
            currentChunkW = charW;
          } else {
            currentChunk += char;
            currentChunkW += charW;
          }
        }
        if (currentChunk.length > 0) {
          currentSubLineSpans.push({
            text: currentChunk,
            bold: token.bold,
            italic: token.italic,
            underline: token.underline,
          });
          currentSubLineSpanWidths.push(currentChunkW);
          currentSubLineWidth = currentChunkW;
        }
        continue;
      }

      // Add token to current subline, merging adjacent plain tokens with same style
      const lastSpan = currentSubLineSpans[currentSubLineSpans.length - 1];
      if (
        lastSpan &&
        !lastSpan.code &&
        !token.code &&
        Boolean(lastSpan.bold) === Boolean(token.bold) &&
        Boolean(lastSpan.italic) === Boolean(token.italic) &&
        Boolean(lastSpan.underline) === Boolean(token.underline)
      ) {
        lastSpan.text += token.text;
        currentSubLineSpanWidths[currentSubLineSpanWidths.length - 1] += token.width;
      } else {
        currentSubLineSpans.push({
          text: token.text,
          bold: token.bold,
          italic: token.italic,
          underline: token.underline,
          code: token.code,
        });
        currentSubLineSpanWidths.push(token.width);
      }
      currentSubLineWidth += token.width;
    }

    commitSubLine();
  }

  return {
    lines: resultLines,
    totalWidth: Math.max(40, Math.ceil(maxLineWidth) + 16),
    totalHeight: Math.max(24, Math.ceil(totalHeight)),
  };
}

/**
 * Fast dimension measurement for markdown content with optional max wrap width.
 */
export function measureFormattedMarkdownDimensions(
  rawText: string,
  baseFontSize: number,
  fontFamily: string,
  maxWrapWidth?: number,
  defaultBold = false,
  defaultItalic = false,
  defaultUnderline = false
): { width: number; height: number } {
  const layout = layoutMarkdownContent(
    rawText,
    baseFontSize,
    fontFamily,
    maxWrapWidth,
    defaultBold,
    defaultItalic,
    defaultUnderline
  );
  return {
    width: maxWrapWidth && maxWrapWidth > 40 ? Math.round(maxWrapWidth) : layout.totalWidth,
    height: Math.max(Math.round(baseFontSize * 1.35), layout.totalHeight + 8),
  };
}

/**
 * Calculates smart dimensions for text elements:
 * - If autoWidth is true or undefined (default auto-fit mode):
 *   - Measures the unwrapped natural width of every line in the text.
 *   - If the natural width fits within comfortable max reading width (680px),
 *     the box fits the natural width exactly without artificial wrapping.
 *   - If any line exceeds 680px (e.g. copied paragraphs, articles), wraps at comfortable 680px width.
 * - If autoWidth is false (user manually resized the box with side handles):
 *   - Wraps text at the user's explicit width (clamped to min 80px).
 */
export function calculateSmartTextDimensions(
  rawText: string,
  baseFontSize: number,
  fontFamily: string,
  customWidth?: number,
  autoWidth?: boolean,
  defaultBold = false,
  defaultItalic = false,
  defaultUnderline = false
): { width: number; height: number; isWrapped: boolean } {
  if (!rawText || !rawText.trim()) {
    const fallbackW = autoWidth === false && customWidth && customWidth >= 60 ? Math.round(customWidth) : 60;
    return {
      width: fallbackW,
      height: Math.round(baseFontSize * 1.35),
      isWrapped: false,
    };
  }

  // 1. Measure natural unwrapped layout
  const unwrappedLayout = layoutMarkdownContent(
    rawText,
    baseFontSize,
    fontFamily,
    undefined,
    defaultBold,
    defaultItalic,
    defaultUnderline
  );

  const naturalWidth = unwrappedLayout.totalWidth;

  // 2. If user explicitly resized the text box (autoWidth === false)
  // We respect explicit user width as long as it's >= 80px
  if (autoWidth === false && typeof customWidth === 'number' && customWidth >= 80) {
    const wrappedLayout = layoutMarkdownContent(
      rawText,
      baseFontSize,
      fontFamily,
      customWidth,
      defaultBold,
      defaultItalic,
      defaultUnderline
    );
    return {
      width: Math.round(customWidth),
      height: Math.max(Math.round(baseFontSize * 1.35), wrappedLayout.totalHeight + 8),
      isWrapped: true,
    };
  }

  // 3. Auto-fit mode (default):
  // If the longest line fits within comfortable max reading width (680px):
  // Don't wrap lines artificially! Fit the exact content width!
  if (naturalWidth <= 680) {
    return {
      width: Math.max(40, naturalWidth),
      height: Math.max(Math.round(baseFontSize * 1.35), unwrappedLayout.totalHeight + 8),
      isWrapped: false,
    };
  }

  // 4. Long paragraph or pasted document exceeding 680px:
  // Wrap cleanly at comfortable 680px reading width
  const wrappedLayout = layoutMarkdownContent(
    rawText,
    baseFontSize,
    fontFamily,
    680,
    defaultBold,
    defaultItalic,
    defaultUnderline
  );
  return {
    width: 680,
    height: Math.max(Math.round(baseFontSize * 1.35), wrappedLayout.totalHeight + 8),
    isWrapped: true,
  };
}

/**
 * Renders formatted markdown onto Canvas 2D with:
 * - Proper headings
 * - Bold and italic styles
 * - Underline styles
 * - Bullet lists (•) and numbered lists with hanging indents
 * - Inline code pills (badges)
 * - Text alignment
 */
export function renderFormattedMarkdownText(
  context: CanvasRenderingContext2D,
  rawText: string,
  originX: number,
  originY: number,
  boxWidth: number,
  boxHeight: number,
  options: MarkdownRenderOptions
): void {
  if (!rawText) return;

  const {
    baseFontSize,
    fontFamily,
    defaultColor,
    isDarkCanvas,
    textAlign = 'left',
    isShapeCenter = false,
    defaultBold = false,
    defaultItalic = false,
    defaultUnderline = false,
    maxWidth,
  } = options;

  const fontStr = getFontFamilyString(fontFamily);
  const wrapLimit = maxWidth || (boxWidth > 40 ? boxWidth : undefined);
  const layout = layoutMarkdownContent(
    rawText,
    baseFontSize,
    fontFamily,
    wrapLimit,
    defaultBold,
    defaultItalic,
    defaultUnderline
  );

  let curY = isShapeCenter
    ? originY + (boxHeight - layout.totalHeight) / 2
    : originY;

  context.save();
  context.textBaseline = 'top';

  for (const line of layout.lines) {
    if (line.isBlank) {
      curY += line.lineHeight;
      continue;
    }

    let lineStartX = originX;
    if (textAlign === 'center') {
      lineStartX = originX + (boxWidth - line.totalWidth) / 2;
    } else if (textAlign === 'right') {
      lineStartX = originX + boxWidth - line.totalWidth - 8;
    } else {
      lineStartX = originX + 8;
    }

    let curX = lineStartX;

    // Apply hanging indent for continuation sublines of a list item
    if (line.hangingIndent && line.hangingIndent > 0) {
      curX += line.hangingIndent;
    }

    // Draw list prefix (• or 1.)
    if (line.listPrefix) {
      context.save();
      if (line.listPrefix.trim() === '•') {
        // Draw crisp, perfectly centered circular bullet disc
        const bulletRadius = Math.max(2.5, Math.round(line.fontSize * 0.16));
        const bulletCenterX = curX + (line.listPrefixWidth || 16) / 2 - 2;
        const bulletCenterY = curY + (line.lineHeight - line.fontSize) / 2 + line.fontSize / 2;
        context.fillStyle = defaultColor;
        context.beginPath();
        context.arc(bulletCenterX, bulletCenterY, bulletRadius, 0, Math.PI * 2);
        context.fill();
      } else {
        context.font = `bold ${line.fontSize}px ${fontStr}`;
        context.fillStyle = defaultColor;
        context.fillText(line.listPrefix, curX, curY + (line.lineHeight - line.fontSize) / 2);
      }
      curX += line.listPrefixWidth || 16;
      context.restore();
    }

    // Draw spans
    line.spans.forEach((span, i) => {
      const isBold = defaultBold || line.isHeading || span.bold;
      const isItalic = defaultItalic || span.italic;
      const isUnderline = defaultUnderline || span.underline;
      const spanFont = span.code
        ? `${line.fontSize - 1}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
        : `${isBold ? 'bold ' : ''}${isItalic ? 'italic ' : ''}${line.fontSize}px ${fontStr}`;

      context.save();
      context.font = spanFont;

      const spanW = line.spanWidths[i] || 0;

      if (span.code) {
        const badgeH = line.fontSize * 1.18;
        const badgeY = curY + (line.lineHeight - badgeH) / 2;
        context.fillStyle = isDarkCanvas
          ? 'rgba(255, 255, 255, 0.15)'
          : 'rgba(0, 0, 0, 0.08)';

        const r = 3;
        context.beginPath();
        if (typeof context.roundRect === 'function') {
          context.roundRect(curX, badgeY, spanW, badgeH, r);
        } else {
          context.rect(curX, badgeY, spanW, badgeH);
        }
        context.fill();

        context.fillStyle = isDarkCanvas ? '#e0e7ff' : '#3730a3';
        context.fillText(span.text, curX + 4, curY + (line.lineHeight - line.fontSize) / 2);
      } else {
        context.fillStyle = line.isHeading
          ? isDarkCanvas
            ? '#f8fafc'
            : '#0f172a'
          : defaultColor;
        context.fillText(span.text, curX, curY + (line.lineHeight - line.fontSize) / 2);
      }

      // Draw underline if active
      if (isUnderline && spanW > 0 && !span.code) {
        const lineY = curY + (line.lineHeight - line.fontSize) / 2 + line.fontSize + 1.5;
        context.save();
        context.strokeStyle = context.fillStyle;
        context.lineWidth = Math.max(1.2, Math.round(line.fontSize / 15));
        context.beginPath();
        context.moveTo(curX, lineY);
        context.lineTo(curX + spanW, lineY);
        context.stroke();
        context.restore();
      }

      curX += spanW;
      context.restore();
    });

    curY += line.lineHeight;
  }

  context.restore();
}
