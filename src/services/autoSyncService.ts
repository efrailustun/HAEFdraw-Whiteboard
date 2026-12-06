// Service to handle automated syncing/copying of JSON drawing data to user-specified destinations
// Supported targets: Clipboard (auto-copy), File Download, Local Webhook / Server, or File System Access (if supported and top-level)

let activeFileHandle: FileSystemFileHandle | null = null;

export function setActiveFileHandle(handle: FileSystemFileHandle | null) {
  activeFileHandle = handle;
}

export function getActiveFileHandle(): FileSystemFileHandle | null {
  return activeFileHandle;
}

export function isInsideIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch (e) {
    return true;
  }
}

export function isFileSystemAccessSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showSaveFilePicker' in window &&
    !isInsideIframe() // File System Access is blocked inside cross-origin / sandboxed iframes
  );
}

/**
 * Downloads drawing JSON file directly to user's computer
 */
export function downloadDrawingAsJson(
  drawingPayload: any,
  fileName = 'cizim.json'
): void {
  const jsonString = JSON.stringify(drawingPayload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  a.href = url;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Prompts user to pick a target file (works in top-level window / new tab)
 */
export async function pickTargetFile(
  suggestedName = 'cizim.json'
): Promise<FileSystemFileHandle> {
  if (isInsideIframe()) {
    throw new Error(
      'Tarayıcı güvenlik kısıtlaması nedeniyle gömülü iframe içinde doğrudan dosya seçici açılamaz. Lütfen uygulamayı yeni sekmede açın veya Panoya Kopyalama / İndirme yöntemini kullanın.'
    );
  }

  if (typeof window === 'undefined' || !('showSaveFilePicker' in window)) {
    throw new Error(
      'Tarayıcınız File System Access API desteklemiyor. Lütfen Chrome/Edge kullanın ya da Panoya Kopyalama yöntemini seçin.'
    );
  }

  const handle = await (window as any).showSaveFilePicker({
    suggestedName,
    types: [
      {
        description: 'JSON Çizim Dosyası',
        accept: {
          'application/json': ['.json'],
        },
      },
    ],
  });

  activeFileHandle = handle;
  return handle;
}

/**
 * Writes drawing JSON to a chosen FileSystemFileHandle
 */
export async function writeToFileHandle(
  handle: FileSystemFileHandle,
  drawingPayload: any
): Promise<void> {
  const writable = await (handle as any).createWritable();
  const jsonString = JSON.stringify(drawingPayload, null, 2);
  await writable.write(jsonString);
  await writable.close();
}

/**
 * Sends drawing JSON to a user-specified Webhook or HTTP URL (e.g. localhost or external API)
 */
export async function sendToWebhook(
  url: string,
  drawingPayload: any
): Promise<{ success: boolean; responseText?: string }> {
  if (!url || !url.startsWith('http')) {
    throw new Error('Geçerli bir http:// veya https:// hedef URL giriniz.');
  }

  const jsonString = JSON.stringify(drawingPayload);

  await fetch(url, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'application/json',
    },
    body: jsonString,
  });

  return { success: true };
}

/**
 * Copies drawing JSON to user's system clipboard
 */
export async function copyDrawingToClipboard(drawingPayload: any): Promise<boolean> {
  try {
    const jsonString = JSON.stringify(drawingPayload, null, 2);
    await navigator.clipboard.writeText(jsonString);
    return true;
  } catch (err) {
    console.error('Clipboard copy error:', err);
    return false;
  }
}
