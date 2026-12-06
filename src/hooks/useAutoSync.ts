import { useEffect, useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';
import {
  getActiveFileHandle,
  writeToFileHandle,
  sendToWebhook,
  copyDrawingToClipboard,
} from '../services/autoSyncService';

export function useAutoSync() {
  const elements = useStore((s) => s.elements);
  const canvasBackgroundColor = useStore((s) => s.canvasBackgroundColor);
  const autoSyncEnabled = useStore((s) => s.autoSyncEnabled);
  const autoSyncTargetType = useStore((s) => s.autoSyncTargetType);
  const autoSyncWebhookUrl = useStore((s) => s.autoSyncWebhookUrl);
  const setAutoSyncStatus = useStore((s) => s.setAutoSyncStatus);

  const debounceTimerRef = useRef<any>(null);
  const isInitialMount = useRef(true);

  const createPayload = useCallback(() => {
    return {
      type: 'excalidraw',
      version: 2,
      source: 'cizim-tahtasi-autosync',
      elements,
      appState: {
        canvasBackgroundColor,
      },
      updatedAt: new Date().toISOString(),
    };
  }, [elements, canvasBackgroundColor]);

  const executeSync = useCallback(
    async (manual = false) => {
      if (!autoSyncEnabled && !manual) return;
      if (autoSyncTargetType === 'none' && !manual) return;

      const payload = createPayload();
      const nowTime = new Date().toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setAutoSyncStatus('syncing');

      try {
        if (autoSyncTargetType === 'file') {
          const handle = getActiveFileHandle();
          if (!handle) {
            setAutoSyncStatus(
              'error',
              null,
              'Hedef dosya seçilmedi. Lütfen bir dosya belirleyin.'
            );
            return;
          }
          await writeToFileHandle(handle, payload);
          setAutoSyncStatus('synced', nowTime);
        } else if (autoSyncTargetType === 'webhook') {
          if (!autoSyncWebhookUrl) {
            setAutoSyncStatus('error', null, 'Hedef URL / Webhook girilmedi.');
            return;
          }
          await sendToWebhook(autoSyncWebhookUrl, payload);
          setAutoSyncStatus('synced', nowTime);
        } else if (autoSyncTargetType === 'clipboard') {
          await copyDrawingToClipboard(payload);
          setAutoSyncStatus('synced', nowTime);
        } else {
          setAutoSyncStatus('idle');
        }
      } catch (err: any) {
        console.error('AutoSync execution error:', err);
        setAutoSyncStatus('error', null, err?.message || 'Eşitleme hatası oluştu');
      }
    },
    [
      autoSyncEnabled,
      autoSyncTargetType,
      autoSyncWebhookUrl,
      createPayload,
      setAutoSyncStatus,
    ]
  );

  // Debounced auto-save on elements/color change
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (!autoSyncEnabled || autoSyncTargetType === 'none') {
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      executeSync(false);
    }, 1200);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [elements, canvasBackgroundColor, autoSyncEnabled, autoSyncTargetType, executeSync]);

  return {
    triggerSyncNow: () => executeSync(true),
  };
}
