import React, { useRef, useEffect, useCallback } from 'react';
import { convertHtmlToMarkdown, markdownToRichHtml, isRichHtml } from '../utils/htmlToMarkdown';

export interface RichInlineEditorProps {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  onCommit: () => void;
  placeholder?: string;
  style?: React.CSSProperties;
  className?: string;
  singleLine?: boolean;
  autoSelect?: boolean;
}

export const RichInlineEditor: React.FC<RichInlineEditorProps> = ({
  initialMarkdown,
  onChange,
  onCommit,
  placeholder,
  style,
  className,
  singleLine = false,
  autoSelect = false,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const isCommittedRef = useRef(false);
  const savedRangeRef = useRef<Range | null>(null);

  const saveSelection = useCallback(() => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current) {
      const range = sel.getRangeAt(0);
      if (editorRef.current.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
  }, []);

  const syncMarkdown = useCallback(() => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const md = convertHtmlToMarkdown(html);
    onChange(md);
  }, [onChange]);

  // Keep saved selection range updated on user selection changes
  useEffect(() => {
    const handleSelectionChange = () => {
      saveSelection();
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [saveSelection]);

  // Initial content setup on mount
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;

    el.innerHTML = markdownToRichHtml(initialMarkdown);

    // Focus and position cursor
    requestAnimationFrame(() => {
      el.focus();
      if (autoSelect && initialMarkdown.trim().length > 0) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        savedRangeRef.current = range.cloneRange();
      } else {
        // Place caret at end
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        savedRangeRef.current = range.cloneRange();
      }
    });
  }, []);

  // Listen for toolbar and PropertiesPanel format events
  useEffect(() => {
    const handleFormatEvent = (e: CustomEvent<{ command: string }>) => {
      const el = editorRef.current;
      if (!el) return;
      el.focus();

      // Restore saved selection range if available
      if (savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(savedRangeRef.current);
      }

      const { command } = e.detail;

      if (command === 'align' && (e.detail as any).align) {
        el.style.textAlign = (e.detail as any).align;
        saveSelection();
        return;
      }

      const sel = window.getSelection();
      // If nothing is selected (collapsed caret) and text exists, select all so the element toggles style
      if ((!sel || sel.isCollapsed || sel.rangeCount === 0) && el.textContent) {
        const range = document.createRange();
        range.selectNodeContents(el);
        sel?.removeAllRanges();
        sel?.addRange(range);
      }

      if (command === 'bold') {
        document.execCommand('bold', false);
      } else if (command === 'italic') {
        document.execCommand('italic', false);
      } else if (command === 'underline') {
        document.execCommand('underline', false);
      } else if (command === 'list') {
        document.execCommand('insertUnorderedList', false);
      } else if (command === 'numbered') {
        document.execCommand('insertOrderedList', false);
      } else if (command === 'h1') {
        document.execCommand('formatBlock', false, '<h1>');
      } else if (command === 'h2') {
        document.execCommand('formatBlock', false, '<h2>');
      } else if (command === 'code') {
        const activeSel = window.getSelection();
        if (activeSel && activeSel.rangeCount > 0) {
          const range = activeSel.getRangeAt(0);
          const selectedText = range.toString();
          if (selectedText) {
            const codeEl = document.createElement('code');
            codeEl.className = 'rich-code-badge';
            codeEl.textContent = selectedText;
            range.deleteContents();
            range.insertNode(codeEl);
            range.selectNodeContents(codeEl);
            activeSel.removeAllRanges();
            activeSel.addRange(range);
          } else {
            const codeEl = document.createElement('code');
            codeEl.className = 'rich-code-badge';
            codeEl.textContent = 'code';
            range.insertNode(codeEl);
          }
        }
      }

      saveSelection();
      syncMarkdown();
    };

    window.addEventListener('whiteboard:format-text', handleFormatEvent as EventListener);
    return () => {
      window.removeEventListener('whiteboard:format-text', handleFormatEvent as EventListener);
    };
  }, [syncMarkdown, saveSelection]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Escape or Ctrl+Enter / Cmd+Enter: commit
    if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
      e.preventDefault();
      if (!isCommittedRef.current) {
        isCommittedRef.current = true;
        onCommit();
      }
      return;
    }

    // Single-line Enter
    if (singleLine && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isCommittedRef.current) {
        isCommittedRef.current = true;
        onCommit();
      }
      return;
    }

    // Formatting shortcuts
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === 'b') {
        e.preventDefault();
        document.execCommand('bold', false);
        syncMarkdown();
        return;
      }
      if (k === 'i') {
        e.preventDefault();
        document.execCommand('italic', false);
        syncMarkdown();
        return;
      }
      if (k === 'u') {
        e.preventDefault();
        document.execCommand('underline', false);
        syncMarkdown();
        return;
      }
      if (k === 'e') {
        e.preventDefault();
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          const text = range.toString();
          if (text) {
            const codeEl = document.createElement('code');
            codeEl.className = 'rich-code-badge';
            codeEl.textContent = text;
            range.deleteContents();
            range.insertNode(codeEl);
          }
        }
        syncMarkdown();
        return;
      }
    }

    // Auto-convert bullet marks like - , * , • , ● followed by space to bullet list
    if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !singleLine) {
      const sel = window.getSelection();
      if (sel && sel.isCollapsed && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        const node = range.startContainer;
        if (node && node.nodeType === Node.TEXT_NODE) {
          const textBeforeCaret = node.textContent?.slice(0, range.startOffset) || '';
          if (/^(\s*[-*•●○◦⦿∙·⁃]|\s*[\u2022\u25CF\u25CB\u25E6\u29BF\u2219\u00B7\u2043])$/.test(textBeforeCaret)) {
            e.preventDefault();
            const fullText = node.textContent || '';
            node.textContent = fullText.slice(range.startOffset);
            document.execCommand('insertUnorderedList', false);
            syncMarkdown();
            return;
          } else if (/^\s*1\.$/.test(textBeforeCaret)) {
            e.preventDefault();
            const fullText = node.textContent || '';
            node.textContent = fullText.slice(range.startOffset);
            document.execCommand('insertOrderedList', false);
            syncMarkdown();
            return;
          }
        }
      }
    }
  };

  const handleCopy = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const selectedText = sel.toString();
      if (selectedText) {
        e.clipboardData.setData('text/plain', selectedText);
        const container = document.createElement('div');
        for (let i = 0; i < sel.rangeCount; i++) {
          container.appendChild(sel.getRangeAt(i).cloneContents());
        }
        if (container.innerHTML) {
          e.clipboardData.setData('text/html', container.innerHTML);
        }
        e.preventDefault();
      }
    }
  };

  const handleCut = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const selectedText = sel.toString();
      if (selectedText) {
        e.clipboardData.setData('text/plain', selectedText);
        const container = document.createElement('div');
        for (let i = 0; i < sel.rangeCount; i++) {
          container.appendChild(sel.getRangeAt(i).cloneContents());
        }
        if (container.innerHTML) {
          e.clipboardData.setData('text/html', container.innerHTML);
        }
        document.execCommand('delete');
        syncMarkdown();
        e.preventDefault();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const plainText = e.clipboardData.getData('text/plain');

    if (html && isRichHtml(html)) {
      const md = convertHtmlToMarkdown(html);
      const richHtml = markdownToRichHtml(md);
      document.execCommand('insertHTML', false, richHtml);
    } else if (plainText) {
      document.execCommand('insertText', false, plainText);
    }
    syncMarkdown();
  };

  return (
    <div
      ref={editorRef}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onInput={syncMarkdown}
      onKeyDown={handleKeyDown}
      onCopy={handleCopy}
      onCut={handleCut}
      onPaste={handlePaste}
      onBlur={() => {
        // Small delay to allow button clicks from floating toolbars or PropertiesPanel
        setTimeout(() => {
          syncMarkdown();
        }, 50);
      }}
      className={`outline-none border-none p-0 m-0 overflow-y-auto whitespace-pre-wrap break-words selection:bg-indigo-500/30 font-normal ${
        className || ''
      }`}
      style={{
        userSelect: 'text',
        cursor: 'text',
        ...style,
      }}
    />
  );
};
