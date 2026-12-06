/**
 * Utility to convert rich HTML from clipboard (e.g. copied from chat messages,
 * documentation, web pages, Google Docs, Notion, Slack) into clean Markdown.
 *
 * Preserves:
 * - Headings (h1 - h6 -> #, ##, ###)
 * - Lists (ul/ol/li -> bullet '• ' or numbered '1. ')
 * - Bold (strong, b, or font-weight: 600+)
 * - Italic (em, i, or font-style: italic)
 * - Inline code (code, kbd, monospace)
 * - Code blocks (pre, pre > code)
 * - Paragraphs and line breaks
 */

export function isRichHtml(html: string): boolean {
  if (!html || typeof html !== 'string') return false;
  // Exclude internal whiteboard data
  if (html.includes('data-cizim-data')) return false;

  // Check for presence of formatting tags or styles
  return /<(h[1-6]|ul|ol|li|strong|b|em|i|u|ins|code|pre|p|br|table|blockquote|a|mark)\b/i.test(html) ||
    /font-weight\s*:\s*(bold|[6-9]00)/i.test(html) ||
    /font-style\s*:\s*italic/i.test(html) ||
    /text-decoration\s*:\s*underline/i.test(html);
}

export function convertHtmlToMarkdown(html: string): string {
  if (!html || typeof html !== 'string') return '';

  if (typeof DOMParser === 'undefined') {
    // Fallback if not in browser environment
    return html.replace(/<[^>]+>/g, '').trim();
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove script, style, and metadata tags
    const removableElements = doc.querySelectorAll('script, style, meta, link, noscript');
    removableElements.forEach((el) => el.remove());

    const result = walkNode(doc.body).trim();
    // Clean up excessive blank lines (more than 2 consecutive newlines)
    return result.replace(/\n{3,}/g, '\n\n');
  } catch (err) {
    console.error('Failed to convert HTML to Markdown:', err);
    return html.replace(/<[^>]+>/g, '').trim();
  }
}

export function detectFontFamilyFromHtml(html: string): string | null {
  if (!html || typeof html !== 'string') return null;
  const lower = html.toLowerCase();
  if (
    lower.includes('roboto mono') ||
    lower.includes('monospace') ||
    lower.includes('consolas') ||
    lower.includes('courier')
  ) {
    return 'roboto-mono';
  }
  if (
    lower.includes('playfair') ||
    lower.includes('georgia') ||
    lower.includes('times new roman') ||
    lower.includes('serif')
  ) {
    return 'playfair-display';
  }
  if (
    lower.includes('sans-serif') ||
    lower.includes('roboto') ||
    lower.includes('arial') ||
    lower.includes('inter') ||
    lower.includes('helvetica') ||
    lower.includes('segoe ui') ||
    lower.includes('system-ui')
  ) {
    return 'sans-serif';
  }
  return null;
}

function wrapWithFormatting(tag: 'b' | 'i' | 'u' | '`', rawContent: string): string {
  if (!rawContent || !rawContent.trim()) return rawContent;
  const match = rawContent.match(/^(\s*)(.*?)(\s*)$/s);
  if (!match) return rawContent;
  const [, leading, body, trailing] = match;
  if (!body) return rawContent;
  if (tag === 'b' && (/^<b>.*<\/b>$/is.test(body) || /^\*\*.*\*\*$/is.test(body))) {
    return rawContent;
  }
  if (tag === 'i' && (/^<i>.*<\/i>$/is.test(body) || /^\*.*\*$/is.test(body))) {
    return rawContent;
  }
  if (tag === 'u' && /^<u>.*<\/u>$/is.test(body)) {
    return rawContent;
  }
  const open = tag === '`' ? '`' : `<${tag}>`;
  const close = tag === '`' ? '`' : `</${tag}>`;
  return `${leading}${open}${body}${close}${trailing}`;
}

function walkNode(node: Node, listContext?: { isOrdered: boolean; index: number; depth: number }): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  // Check inline styles and attributes for bold, italic, underline, code
  const style = el.style || ({} as CSSStyleDeclaration);
  const rawStyle = el.getAttribute('style') || '';
  const isBoldStyle =
    style.fontWeight === 'bold' ||
    style.fontWeight === 'bolder' ||
    /^[6-9]00$/.test(style.fontWeight) ||
    /font-weight\s*:\s*(bold|bolder|[6-9]00)/i.test(rawStyle) ||
    el.classList?.contains('font-bold') ||
    el.classList?.contains('bold');
  const isItalicStyle =
    style.fontStyle === 'italic' ||
    /font-style\s*:\s*italic/i.test(rawStyle) ||
    el.classList?.contains('italic');
  const isUnderlineStyle =
    style.textDecoration?.includes('underline') ||
    /text-decoration\s*:\s*underline/i.test(rawStyle) ||
    el.classList?.contains('underline');
  const isCodeStyle =
    (style.fontFamily &&
      (style.fontFamily.toLowerCase().includes('monospace') ||
        style.fontFamily.toLowerCase().includes('consolas') ||
        style.fontFamily.toLowerCase().includes('sfmono'))) ||
    /font-family\s*:\s*.*(monospace|consolas|sfmono)/i.test(rawStyle);

  const childrenMarkdown = Array.from(el.childNodes)
    .map((child) => walkNode(child, listContext))
    .join('');

  // Handle specific elements
  switch (tag) {
    case 'h1': {
      const headingText = childrenMarkdown.trim();
      return headingText ? `\n\n# ${headingText}\n\n` : '';
    }
    case 'h2': {
      const headingText = childrenMarkdown.trim();
      return headingText ? `\n\n## ${headingText}\n\n` : '';
    }
    case 'h3': {
      const headingText = childrenMarkdown.trim();
      return headingText ? `\n\n### ${headingText}\n\n` : '';
    }
    case 'h4':
    case 'h5':
    case 'h6': {
      const headingText = childrenMarkdown.trim();
      return headingText ? `\n\n#### ${headingText}\n\n` : '';
    }

    case 'strong':
    case 'b':
      return wrapWithFormatting('b', childrenMarkdown);

    case 'em':
    case 'i':
      return wrapWithFormatting('i', childrenMarkdown);

    case 'u':
    case 'ins':
      return wrapWithFormatting('u', childrenMarkdown);

    case 'code':
      if (el.parentElement?.tagName.toLowerCase() === 'pre') {
        return childrenMarkdown;
      }
      return wrapWithFormatting('`', childrenMarkdown);

    case 'pre': {
      const codeText = el.textContent || '';
      return `\n\n\`\`\`\n${codeText.trim()}\n\`\`\`\n\n`;
    }

    case 'ul': {
      const depth = listContext ? listContext.depth + 1 : 0;
      let liIndex = 0;
      const items = Array.from(el.children).map((child) => {
        if (child.tagName.toLowerCase() === 'li') {
          return walkNode(child, { isOrdered: false, index: liIndex++, depth });
        }
        return walkNode(child, listContext);
      });
      return `\n${items.join('\n')}\n`;
    }

    case 'ol': {
      const depth = listContext ? listContext.depth + 1 : 0;
      let liIndex = 1;
      const items = Array.from(el.children).map((child) => {
        if (child.tagName.toLowerCase() === 'li') {
          return walkNode(child, { isOrdered: true, index: liIndex++, depth });
        }
        return walkNode(child, listContext);
      });
      return `\n${items.join('\n')}\n`;
    }

    case 'li': {
      const indent = listContext && listContext.depth > 0 ? '  '.repeat(listContext.depth) : '';
      const prefix = listContext?.isOrdered
        ? `${indent}${listContext.index}. `
        : `${indent}• `;
      // Clean leading bullet marks if already present inside the li text
      const cleanContent = childrenMarkdown.trim().replace(/^([•●○◦⦿∙·⁃*\-+]|\u2022|\u25CF|\u25CB|\u25E6|\u29BF|\u2219|\u00B7|\u2043)[\s\u00A0]*/, '');
      return `${prefix}${cleanContent}`;
    }

    case 'p': {
      let pContent = childrenMarkdown.trim();
      if (!pContent) return '';
      // Recognize paragraphs that start with a circular bullet mark
      if (/^([•●○◦⦿∙·⁃]|\u2022|\u25CF|\u25CB|\u25E6|\u29BF|\u2219|\u00B7|\u2043)[\s\u00A0]*/.test(pContent)) {
        pContent = pContent.replace(/^([•●○◦⦿∙·⁃]|\u2022|\u25CF|\u25CB|\u25E6|\u29BF|\u2219|\u00B7|\u2043)[\s\u00A0]*/, '• ');
        return `\n${pContent}\n`;
      }
      if (isBoldStyle) {
        pContent = `<b>${pContent}</b>`;
      }
      if (isItalicStyle) {
        pContent = `<i>${pContent}</i>`;
      }
      if (isUnderlineStyle) {
        pContent = `<u>${pContent}</u>`;
      }
      return `\n\n${pContent}\n\n`;
    }

    case 'div': {
      let divContent = childrenMarkdown;
      // Recognize divs that start with a circular bullet mark
      if (/^\s*([•●○◦⦿∙·⁃]|\u2022|\u25CF|\u25CB|\u25E6|\u29BF|\u2219|\u00B7|\u2043)[\s\u00A0]*/.test(divContent)) {
        divContent = divContent.replace(/^\s*([•●○◦⦿∙·⁃]|\u2022|\u25CF|\u25CB|\u25E6|\u29BF|\u2219|\u00B7|\u2043)[\s\u00A0]*/, '• ');
        return `\n${divContent}`;
      }
      if (isBoldStyle && divContent.trim()) {
        divContent = wrapWithFormatting('b', divContent);
      }
      if (isItalicStyle && divContent.trim()) {
        divContent = wrapWithFormatting('i', divContent);
      }
      if (isUnderlineStyle && divContent.trim()) {
        divContent = wrapWithFormatting('u', divContent);
      }
      return `\n${divContent}`;
    }

    case 'span': {
      let spanContent = childrenMarkdown;
      if (isBoldStyle && spanContent.trim()) {
        spanContent = wrapWithFormatting('b', spanContent);
      }
      if (isItalicStyle && spanContent.trim()) {
        spanContent = wrapWithFormatting('i', spanContent);
      }
      if (isUnderlineStyle && spanContent.trim()) {
        spanContent = wrapWithFormatting('u', spanContent);
      }
      if (isCodeStyle && spanContent.trim()) {
        spanContent = wrapWithFormatting('`', spanContent);
      }
      return spanContent;
    }

    case 'br':
      return '\n';

    case 'hr':
      return '\n\n---\n\n';

    case 'blockquote':
      return `\n\n> ${childrenMarkdown.trim()}\n\n`;

    default: {
      let result = childrenMarkdown;
      if (isBoldStyle && !['strong', 'b'].includes(tag)) {
        result = wrapWithFormatting('b', result);
      }
      if (isItalicStyle && !['em', 'i'].includes(tag)) {
        result = wrapWithFormatting('i', result);
      }
      if (isUnderlineStyle && !['u', 'ins'].includes(tag)) {
        result = wrapWithFormatting('u', result);
      }
      if (isCodeStyle && tag !== 'code' && tag !== 'pre') {
        result = wrapWithFormatting('`', result);
      }
      return result;
    }
  }
}

function wrapIfNotEmpty(prefix: string, content: string, suffix: string): string {
  if (!content) return '';
  return `${prefix}${content}${suffix}`;
}

/**
 * Converts markdown text into visual WYSIWYG HTML for the inline contenteditable editor.
 * Renders bold, italic, underline, code, headers, and bullet/numbered lists visually,
 * eliminating raw markdown markers like '**' or '*' while editing.
 */
export function markdownToRichHtml(markdown: string): string {
  if (!markdown) return '';
  const lines = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  const formatInline = (text: string): string => {
    // Escape basic HTML entities first
    let escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Restore permitted HTML formatting tags so they render visually instead of raw tags
    escaped = escaped.replace(/&lt;(\/?)b&gt;/gi, '<$1b>');
    escaped = escaped.replace(/&lt;(\/?)strong&gt;/gi, '<$1strong>');
    escaped = escaped.replace(/&lt;(\/?)i&gt;/gi, '<$1i>');
    escaped = escaped.replace(/&lt;(\/?)em&gt;/gi, '<$1em>');
    escaped = escaped.replace(/&lt;(\/?)u&gt;/gi, '<$1u>');
    escaped = escaped.replace(/&lt;(\/?)ins&gt;/gi, '<$1u>');
    escaped = escaped.replace(
      /&lt;code&gt;(.*?)&lt;\/code&gt;/gi,
      '<code class="rich-code-badge" style="background: rgba(99, 102, 241, 0.16); padding: 1px 5px; border-radius: 4px; font-family: monospace; font-size: 0.9em; color: #4338ca;">$1</code>'
    );
    escaped = escaped.replace(/&lt;(\/?)mark&gt;/gi, '<$1mark>');

    // Inline code badges from markdown
    escaped = escaped.replace(
      /`([^`]+)`/g,
      '<code class="rich-code-badge" style="background: rgba(99, 102, 241, 0.16); padding: 1px 5px; border-radius: 4px; font-family: monospace; font-size: 0.9em; color: #4338ca;">$1</code>'
    );

    // Markdown bold (** or __) -> <b>
    escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    escaped = escaped.replace(/__([^_]+)__/g, '<b>$1</b>');

    // Markdown italic (* or _) -> <i>
    escaped = escaped.replace(/(^|[^*])\*([^*]+)\*/g, '$1<i>$2</i>');
    escaped = escaped.replace(/(^|[^_])_([^_]+)_/g, '$1<i>$2</i>');

    return escaped;
  };

  const htmlLines: string[] = [];
  let inUl = false;
  let inOl = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    // Bullet list (detects all circular bullet characters: •, ●, ○, ◦, ⦿, ∙, ·, ⁃, -, *, +)
    const bulletMatch = rawLine.match(/^(\s*)([•●○◦⦿∙·⁃*\-+]|\u2022|\u25CF|\u25CB|\u25E6|\u29BF|\u2219|\u00B7|\u2043)[\s\u00A0]*(.*)$/);
    if (bulletMatch) {
      if (inOl) {
        htmlLines.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        htmlLines.push('<ul style="margin: 0; padding-left: 22px; list-style-type: disc;">');
        inUl = true;
      }
      htmlLines.push(`<li>${formatInline(bulletMatch[3]) || '<br>'}</li>`);
      continue;
    }

    // Numbered list
    const numMatch = rawLine.match(/^(\s*)(\d+\.)\s+(.*)$/);
    if (numMatch) {
      if (inUl) {
        htmlLines.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        htmlLines.push('<ol style="margin: 0; padding-left: 22px;">');
        inOl = true;
      }
      htmlLines.push(`<li>${formatInline(numMatch[3]) || '<br>'}</li>`);
      continue;
    }

    if (inUl) {
      htmlLines.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      htmlLines.push('</ol>');
      inOl = false;
    }

    // Headings
    if (rawLine.startsWith('# ')) {
      htmlLines.push(`<h1 style="font-size: 1.45em; font-weight: bold; margin: 3px 0;">${formatInline(rawLine.slice(2)) || '<br>'}</h1>`);
    } else if (rawLine.startsWith('## ')) {
      htmlLines.push(`<h2 style="font-size: 1.3em; font-weight: bold; margin: 2px 0;">${formatInline(rawLine.slice(3)) || '<br>'}</h2>`);
    } else if (rawLine.startsWith('### ')) {
      htmlLines.push(`<h3 style="font-size: 1.18em; font-weight: bold; margin: 2px 0;">${formatInline(rawLine.slice(4)) || '<br>'}</h3>`);
    } else if (rawLine.startsWith('#### ')) {
      htmlLines.push(`<h4 style="font-size: 1.1em; font-weight: bold; margin: 2px 0;">${formatInline(rawLine.slice(5)) || '<br>'}</h4>`);
    } else if (!rawLine.trim()) {
      htmlLines.push('<div><br></div>');
    } else {
      htmlLines.push(`<div>${formatInline(rawLine)}</div>`);
    }
  }

  if (inUl) htmlLines.push('</ul>');
  if (inOl) htmlLines.push('</ol>');

  return htmlLines.join('');
}
