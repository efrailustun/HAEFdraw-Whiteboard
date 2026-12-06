import { CanvasElement, ChecklistItem, ChecklistStyle } from '../types';

export const CHECKLIST_HEADER_HEIGHT = 46;
export const CHECKLIST_ITEM_HEIGHT = 30;
export const CHECKLIST_PAD_X = 16;
export const CHECKLIST_PAD_Y = 14;
export const CHECKLIST_CHECKBOX_SIZE = 16;

export const DEFAULT_CHECKLIST_ITEMS: ChecklistItem[] = [
  { id: '1', text: 'Konsept ve araştırma', completed: true },
  { id: '2', text: 'Tasarım taslakları hazırla', completed: false },
  { id: '3', text: 'Geri bildirimleri topla', completed: false },
];

/**
 * Calculates ideal card height based on items count
 */
export function calculateChecklistMinHeight(itemsCount: number): number {
  return Math.max(160, CHECKLIST_HEADER_HEIGHT + Math.max(1, itemsCount) * CHECKLIST_ITEM_HEIGHT + 36);
}

/**
 * Checks if a point hits a checkbox or an item row in the checklist element
 */
export function getChecklistItemAtPoint(
  element: CanvasElement,
  worldX: number,
  worldY: number
): { index: number; itemId: string; isCheckbox: boolean } | null {
  if (element.type !== 'checklist' || !element.checklistItems || element.checklistItems.length === 0) {
    return null;
  }

  const minX = Math.min(element.x, element.x + element.width);
  const minY = Math.min(element.y, element.y + element.height);
  const width = Math.abs(element.width);
  const height = Math.abs(element.height);

  if (worldX < minX || worldX > minX + width || worldY < minY || worldY > minY + height) {
    return null;
  }

  const itemsStartY = minY + CHECKLIST_HEADER_HEIGHT + 6;

  for (let i = 0; i < element.checklistItems.length; i++) {
    const item = element.checklistItems[i];
    const rowY = itemsStartY + i * CHECKLIST_ITEM_HEIGHT;
    const rowHeight = CHECKLIST_ITEM_HEIGHT;

    // Check row hit
    if (worldY >= rowY && worldY < rowY + rowHeight) {
      const checkboxX = minX + CHECKLIST_PAD_X;
      const checkboxY = rowY + (rowHeight - CHECKLIST_CHECKBOX_SIZE) / 2;

      // Expand click target of checkbox for great UX (28x28px area around 16px box)
      const isCheckbox =
        worldX >= checkboxX - 6 &&
        worldX <= checkboxX + CHECKLIST_CHECKBOX_SIZE + 8 &&
        worldY >= checkboxY - 6 &&
        worldY <= checkboxY + CHECKLIST_CHECKBOX_SIZE + 6;

      return {
        index: i,
        itemId: item.id,
        isCheckbox,
      };
    }
  }

  return null;
}

/**
 * Renders the Milanote Checklist card onto Canvas
 */
export function renderChecklistCard(
  context: CanvasRenderingContext2D,
  element: CanvasElement,
  canvasBgColor: string,
  isEditing: boolean = false
) {
  const minX = Math.min(element.x, element.x + element.width);
  const minY = Math.min(element.y, element.y + element.height);
  const width = Math.abs(element.width);
  const height = Math.abs(element.height);

  if (width <= 0 || height <= 0) return;

  const cornerRadius = 14;
  const items = element.checklistItems || [];
  const completedCount = items.filter((it) => it.completed).length;
  const totalCount = items.length;
  const progressRatio = totalCount > 0 ? completedCount / totalCount : 0;
  const isAllCompleted = totalCount > 0 && completedCount === totalCount;
  const style: ChecklistStyle = element.checklistStyle || 'checkbox';

  // Determine card theme & background
  const cardBg =
    element.backgroundColor && element.backgroundColor !== 'transparent'
      ? element.backgroundColor
      : '#ffffff';

  const isCardDark = isColorDark(cardBg);

  const titleColor = isCardDark ? '#f8fafc' : '#0f172a';
  const textColor = isCardDark ? '#cbd5e1' : '#334155';
  const completedTextColor = isCardDark ? '#64748b' : '#94a3b8';
  const borderColor =
    element.strokeColor && element.strokeColor !== 'transparent'
      ? element.strokeColor
      : isCardDark
      ? '#334155'
      : '#e2e8f0';

  context.save();

  // 1. Realistic soft card drop shadow
  context.save();
  context.shadowColor = isCardDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.08)';
  context.shadowBlur = 14;
  context.shadowOffsetX = 0;
  context.shadowOffsetY = 4;
  context.fillStyle = cardBg;

  if (typeof context.roundRect === 'function') {
    context.beginPath();
    context.roundRect(minX, minY, width, height, cornerRadius);
    context.fill();
  } else {
    context.beginPath();
    context.rect(minX, minY, width, height);
    context.fill();
  }
  context.restore();

  // 2. Card body & border
  context.save();
  context.fillStyle = cardBg;
  if (typeof context.roundRect === 'function') {
    context.beginPath();
    context.roundRect(minX, minY, width, height, cornerRadius);
    context.fill();
    context.lineWidth = Math.max(1, element.strokeWidth || 1);
    context.strokeStyle = borderColor;
    context.stroke();
  } else {
    context.beginPath();
    context.rect(minX, minY, width, height);
    context.fill();
    context.strokeStyle = borderColor;
    context.stroke();
  }
  context.restore();

  // 3. Card Header
  const title = element.checklistTitle || element.text || 'Yapılacaklar';

  // Header Checklist Icon
  context.save();
  const iconX = minX + CHECKLIST_PAD_X;
  const iconY = minY + 15;
  const iconSize = 16;

  // Draw cute mini checklist clipboard icon
  context.strokeStyle = isAllCompleted ? '#10b981' : '#6366f1';
  context.lineWidth = 1.8;
  context.lineCap = 'round';
  context.lineJoin = 'round';

  // Mini square
  context.strokeRect(iconX, iconY, iconSize, iconSize);
  // Checkmark inside icon
  context.beginPath();
  context.moveTo(iconX + 4, iconY + 8);
  context.lineTo(iconX + 7, iconY + 11.5);
  context.lineTo(iconX + 12, iconY + 5.5);
  context.stroke();

  // Header Title Text
  context.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  context.fillStyle = titleColor;
  context.textAlign = 'left';
  context.textBaseline = 'middle';

  const titleX = iconX + iconSize + 10;
  const maxTitleWidth = width - CHECKLIST_PAD_X * 2 - iconSize - 70; // Reserve space for badge
  context.fillText(truncateText(context, title, maxTitleWidth), titleX, iconY + iconSize / 2);

  // Progress Counter Badge (e.g. "3/5" or "100%")
  if (totalCount > 0) {
    const badgeText = isAllCompleted ? '✓ Tamam' : `${completedCount}/${totalCount}`;
    context.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const textWidth = context.measureText(badgeText).width;
    const badgeW = textWidth + 14;
    const badgeH = 20;
    const badgeX = minX + width - CHECKLIST_PAD_X - badgeW;
    const badgeY = minY + 13;

    // Badge background
    context.fillStyle = isAllCompleted
      ? 'rgba(16, 185, 129, 0.15)'
      : isCardDark
      ? 'rgba(99, 102, 241, 0.25)'
      : 'rgba(99, 102, 241, 0.10)';

    if (typeof context.roundRect === 'function') {
      context.beginPath();
      context.roundRect(badgeX, badgeY, badgeW, badgeH, 10);
      context.fill();
    } else {
      context.fillRect(badgeX, badgeY, badgeW, badgeH);
    }

    // Badge text
    context.fillStyle = isAllCompleted ? '#10b981' : '#6366f1';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2);
  }
  context.restore();

  // 4. Progress Bar line below Header
  const dividerY = minY + CHECKLIST_HEADER_HEIGHT;
  context.save();
  // Background track
  context.fillStyle = isCardDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
  context.fillRect(minX, dividerY, width, 2);

  // Active progress fill
  if (progressRatio > 0) {
    context.fillStyle = isAllCompleted ? '#10b981' : '#6366f1';
    context.fillRect(minX, dividerY, width * progressRatio, 2);
  }
  context.restore();

  // 5. Render Checklist Items
  const itemsStartY = dividerY + 8;
  const availableContentHeight = height - CHECKLIST_HEADER_HEIGHT - 30;

  context.save();
  // Clip to card body so items don't overflow
  context.beginPath();
  context.rect(minX, dividerY, width, availableContentHeight + 25);
  context.clip();

  if (items.length === 0) {
    // Empty state placeholder
    context.font = '13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    context.fillStyle = isCardDark ? '#64748b' : '#94a3b8';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('+ Madde eklemek için tıklayın', minX + width / 2, itemsStartY + 30);
  } else {
    items.forEach((item, index) => {
      const rowY = itemsStartY + index * CHECKLIST_ITEM_HEIGHT;
      if (rowY + CHECKLIST_ITEM_HEIGHT > minY + height) return; // Out of bounds

      const isChecked = item.completed;
      const rowCenterY = rowY + CHECKLIST_ITEM_HEIGHT / 2;

      // Draw Checkbox / Bullet / Number
      const boxSize = CHECKLIST_CHECKBOX_SIZE;
      const boxX = minX + CHECKLIST_PAD_X;
      const boxY = rowCenterY - boxSize / 2;

      if (style === 'checkbox') {
        if (isChecked) {
          // Checked box: smooth vibrant fill
          context.fillStyle = '#10b981';
          if (typeof context.roundRect === 'function') {
            context.beginPath();
            context.roundRect(boxX, boxY, boxSize, boxSize, 4);
            context.fill();
          } else {
            context.fillRect(boxX, boxY, boxSize, boxSize);
          }

          // Crisp white checkmark
          context.strokeStyle = '#ffffff';
          context.lineWidth = 2;
          context.lineCap = 'round';
          context.lineJoin = 'round';
          context.beginPath();
          context.moveTo(boxX + 3.5, boxY + 8);
          context.lineTo(boxX + 6.5, boxY + 11.5);
          context.lineTo(boxX + 12.5, boxY + 4.5);
          context.stroke();
        } else {
          // Unchecked box: clean rounded outline
          context.strokeStyle = isCardDark ? '#475569' : '#cbd5e1';
          context.lineWidth = 1.6;
          context.fillStyle = isCardDark ? 'rgba(255, 255, 255, 0.03)' : '#ffffff';

          if (typeof context.roundRect === 'function') {
            context.beginPath();
            context.roundRect(boxX, boxY, boxSize, boxSize, 4);
            context.fill();
            context.stroke();
          } else {
            context.strokeRect(boxX, boxY, boxSize, boxSize);
          }
        }
      } else if (style === 'bullet') {
        // Bullet circle
        context.fillStyle = isChecked ? completedTextColor : titleColor;
        context.beginPath();
        context.arc(boxX + boxSize / 2, rowCenterY, 3.5, 0, Math.PI * 2);
        context.fill();
      } else if (style === 'number') {
        // Numeric badge
        context.font = '600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        context.fillStyle = isChecked ? completedTextColor : titleColor;
        context.textAlign = 'left';
        context.textBaseline = 'middle';
        context.fillText(`${index + 1}.`, boxX, rowCenterY);
      }

      // Render Item Text
      const textStartX = boxX + boxSize + 12;
      const textMaxWidth = width - CHECKLIST_PAD_X * 2 - boxSize - 12;

      context.font = '13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      context.textAlign = 'left';
      context.textBaseline = 'middle';
      context.fillStyle = isChecked ? completedTextColor : textColor;

      const truncated = truncateText(context, item.text, textMaxWidth);
      context.fillText(truncated, textStartX, rowCenterY);

      // Strike-through line if completed
      if (isChecked && style === 'checkbox') {
        const textMeasuredWidth = context.measureText(truncated).width;
        context.strokeStyle = completedTextColor;
        context.lineWidth = 1.3;
        context.beginPath();
        context.moveTo(textStartX, rowCenterY);
        context.lineTo(textStartX + textMeasuredWidth, rowCenterY);
        context.stroke();
      }
    });
  }
  context.restore();

  // 6. Bottom footer hint
  context.save();
  const footerY = minY + height - 12;
  context.font = '500 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  context.fillStyle = isCardDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.35)';
  context.textAlign = 'left';
  context.textBaseline = 'bottom';
  context.fillText('+ Madde Ekle (Çift Tıkla)', minX + CHECKLIST_PAD_X, footerY);

  if (isAllCompleted) {
    context.textAlign = 'right';
    context.fillStyle = '#10b981';
    context.fillText('Tamamlandı 🎉', minX + width - CHECKLIST_PAD_X, footerY);
  }
  context.restore();

  context.restore();
}

function truncateText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text;
  let len = text.length;
  while (len > 0 && context.measureText(text.slice(0, len) + '...').width > maxWidth) {
    len--;
  }
  return text.slice(0, len) + '...';
}

function isColorDark(color: string): boolean {
  if (!color || color === 'transparent') return false;
  if (color.startsWith('#')) {
    let hex = color.slice(1);
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    const r = parseInt(hex.substring(0, 2), 16) || 0;
    const g = parseInt(hex.substring(2, 4), 16) || 0;
    const b = parseInt(hex.substring(4, 6), 16) || 0;
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  }
  return false;
}
