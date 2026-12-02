import { BufferTarget, StreamTarget } from 'mediabunny';

const OPFS_PREFIX = 'localcut-tmp-';

export interface OutputTargetHandle {
  target: BufferTarget | StreamTarget;
  finalize: (mimeType: string) => Promise<Blob>;
  cleanup: () => Promise<void>;
  tier: 2 | 3;
}

/**
 * Removes any orphaned temporary OPFS files left behind by interrupted tabs.
 * Safe to call on app startup and pagehide.
 */
export async function cleanupOrphanOpfsFiles(): Promise<number> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) {
    return 0;
  }
  let removed = 0;
  try {
    const root = await navigator.storage.getDirectory();
    const entries: string[] = [];
    // @ts-expect-error AsyncIterator is available on FileSystemDirectoryHandle in browsers
    for await (const [name] of root.entries()) {
      if (typeof name === 'string' && name.startsWith(OPFS_PREFIX)) {
        entries.push(name);
      }
    }
    for (const name of entries) {
      try {
        await root.removeEntry(name);
        removed++;
      } catch {
        // ignore active locks
      }
    }
  } catch {
    // OPFS restricted in private browsing
  }
  return removed;
}

/**
 * Creates a streaming OPFS output target (Tier 2) when available, falling back
 * cleanly to BufferTarget (Tier 3) in restricted Private Browsing contexts.
 */
export async function createAdaptiveOutputTarget(): Promise<OutputTargetHandle> {
  if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
    try {
      const root = await navigator.storage.getDirectory();
      const tempName = `${OPFS_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.bin`;
      const fileHandle = await root.getFileHandle(tempName, { create: true });

      if (typeof fileHandle.createWritable === 'function') {
        const writable = await fileHandle.createWritable();
        let closed = false;

        const target = new StreamTarget(
          new WritableStream({
            async write(chunk) {
              await writable.write({
                type: 'write',
                position: chunk.position,
                data: chunk.data,
              });
            },
            async close() {
              if (!closed) {
                closed = true;
                await writable.close();
              }
            },
            async abort() {
              if (!closed) {
                closed = true;
                try {
                  await writable.abort();
                } catch {
                  // ignore
                }
              }
            },
          }),
          { chunked: true }
        );

        const cleanup = async () => {
          if (!closed) {
            closed = true;
            try {
              await writable.abort();
            } catch {
              // ignore
            }
          }
          try {
            await root.removeEntry(tempName);
          } catch {
            // ignore
          }
        };

        return {
          target,
          tier: 2,
          finalize: async (mimeType: string) => {
            if (!closed) {
              closed = true;
              await writable.close();
            }
            const file = await fileHandle.getFile();
            const buffer = await file.arrayBuffer();
            await cleanup();
            return new Blob([buffer], { type: mimeType });
          },
          cleanup,
        };
      }
    } catch {
      // Fall through to BufferTarget
    }
  }

  const bufferTarget = new BufferTarget();
  return {
    target: bufferTarget,
    tier: 3,
    finalize: async (mimeType: string) => {
      const buf = bufferTarget.buffer;
      if (!buf) {
        throw new Error('Output buffer is empty.');
      }
      return new Blob([buf], { type: mimeType });
    },
    cleanup: async () => {},
  };
}

/**
 * Triggers a standard browser file download, or uses File System Access API
 * when the user explicitly requests Direct Save-to-Disk on Desktop Chromium.
 */
export async function saveBlobToUserDevice(
  blob: Blob,
  fileName: string,
  options?: { preferSavePicker?: boolean }
): Promise<'picker' | 'download'> {
  if (
    options?.preferSavePicker &&
    typeof window !== 'undefined' &&
    'showSaveFilePicker' in window
  ) {
    try {
      const ext = fileName.includes('.') ? `.${fileName.split('.').pop()}` : '.mp4';
      // @ts-expect-error File System Access API
      const handle = await window.showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: 'Media File',
            accept: { [blob.type || 'application/octet-stream']: [ext] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return 'picker';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      // Fall back to anchor download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'download';
}

export function canUseNativeShare(file: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare === 'function') {
    try {
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }
  return false;
}

export async function shareBlobNatively(blob: Blob, fileName: string): Promise<boolean> {
  const file = new File([blob], fileName, { type: blob.type || 'video/mp4' });
  if (!canUseNativeShare(file)) return false;
  await navigator.share({
    files: [file],
    title: fileName,
  });
  return true;
}

export async function requestWakeLock(): Promise<{ release: () => Promise<void> } | null> {
  try {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        return await nav.wakeLock.request('screen');
      }
    }
  } catch {
    // WakeLock denied or unsupported
  }
  return null;
}
