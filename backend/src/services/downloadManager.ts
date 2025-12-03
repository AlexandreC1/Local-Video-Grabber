import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { DownloadProgress, DownloadRequest } from '../types.js';
import { sanitizeFileName, ensureDirectory, getUniqueFileName, getFileExtension } from '../utils/fileHelpers.js';

export class DownloadManager {
  private downloads: Map<string, DownloadProgress>;
  private activeDownloads: Map<string, AbortController>;
  private progressCallbacks: Map<string, (progress: DownloadProgress) => void>;

  constructor(private storageDir: string) {
    this.downloads = new Map();
    this.activeDownloads = new Map();
    this.progressCallbacks = new Map();
  }

  async initialize(): Promise<void> {
    await ensureDirectory(this.storageDir);
  }

  async validateUrl(url: string): Promise<{ valid: boolean; mimeType?: string; size?: number; error?: string }> {
    try {
      const response = await fetch(url, { method: 'HEAD' });

      if (!response.ok) {
        return { valid: false, error: `HTTP ${response.status}: ${response.statusText}` };
      }

      const contentType = response.headers.get('content-type') || '';
      const contentLength = response.headers.get('content-length');

      if (!contentType.startsWith('video/')) {
        return { valid: false, error: `Invalid content type: ${contentType}. Expected video/*` };
      }

      return {
        valid: true,
        mimeType: contentType,
        size: contentLength ? parseInt(contentLength, 10) : undefined
      };
    } catch (error) {
      return { valid: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async startDownload(request: DownloadRequest, onProgress?: (progress: DownloadProgress) => void): Promise<string> {
    const id = Math.random().toString(36).substring(2, 11);

    // Validate URL first
    const validation = await this.validateUrl(request.url);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Determine filename
    let fileName = request.fileName;
    if (!fileName) {
      try {
        const urlObj = new URL(request.url);
        fileName = path.basename(urlObj.pathname);
        if (!fileName || fileName === '/') {
          fileName = `video_${Date.now()}${getFileExtension(validation.mimeType!)}`;
        }
      } catch {
        fileName = `video_${Date.now()}${getFileExtension(validation.mimeType!)}`;
      }
    }

    fileName = sanitizeFileName(fileName);
    fileName = await getUniqueFileName(this.storageDir, fileName);

    const progress: DownloadProgress = {
      id,
      url: request.url,
      fileName,
      status: 'pending',
      progress: 0,
      downloadedBytes: 0,
      totalBytes: validation.size || 0,
      speed: 0,
      estimatedTimeRemaining: 0
    };

    this.downloads.set(id, progress);
    if (onProgress) {
      this.progressCallbacks.set(id, onProgress);
    }

    // Start download in background
    this.performDownload(id, request.url, fileName, validation.mimeType!).catch(error => {
      this.updateProgress(id, {
        status: 'failed',
        error: error.message
      });
    });

    return id;
  }

  private async performDownload(id: string, url: string, fileName: string, mimeType: string): Promise<void> {
    const abortController = new AbortController();
    this.activeDownloads.set(id, abortController);

    this.updateProgress(id, { status: 'downloading' });

    try {
      const response = await fetch(url, { signal: abortController.signal });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const totalBytes = parseInt(response.headers.get('content-length') || '0', 10);
      this.updateProgress(id, { totalBytes });

      const filePath = path.join(this.storageDir, fileName);
      const fileStream = fs.createWriteStream(filePath);

      let downloadedBytes = 0;
      let lastUpdateTime = Date.now();
      let lastDownloadedBytes = 0;

      const trackingStream = new Readable({
        async read() {
          const reader = response.body?.getReader();
          if (!reader) {
            this.push(null);
            return;
          }

          try {
            while (true) {
              const { done, value } = await reader.read();

              if (done) {
                this.push(null);
                break;
              }

              downloadedBytes += value.length;
              const now = Date.now();
              const timeDiff = (now - lastUpdateTime) / 1000; // seconds

              // Update progress every 500ms
              if (timeDiff >= 0.5) {
                const bytesDiff = downloadedBytes - lastDownloadedBytes;
                const speed = bytesDiff / timeDiff;
                const progress = totalBytes > 0 ? (downloadedBytes / totalBytes) * 100 : 0;
                const remainingBytes = totalBytes - downloadedBytes;
                const estimatedTimeRemaining = speed > 0 ? remainingBytes / speed : 0;

                const downloadProgress = this.downloads.get(id);
                if (downloadProgress) {
                  this.updateProgress(id, {
                    downloadedBytes,
                    progress,
                    speed,
                    estimatedTimeRemaining
                  });
                }

                lastUpdateTime = now;
                lastDownloadedBytes = downloadedBytes;
              }

              this.push(value);
            }
          } catch (error) {
            this.destroy(error as Error);
          }
        }
      });

      await pipeline(trackingStream, fileStream);

      this.updateProgress(id, {
        status: 'completed',
        progress: 100,
        downloadedBytes: totalBytes || downloadedBytes,
        speed: 0,
        estimatedTimeRemaining: 0
      });

      this.activeDownloads.delete(id);
    } catch (error: any) {
      if (error.name === 'AbortError') {
        this.updateProgress(id, { status: 'cancelled' });
      } else {
        throw error;
      }
    }
  }

  pauseDownload(id: string): void {
    const download = this.downloads.get(id);
    if (download && download.status === 'downloading') {
      const controller = this.activeDownloads.get(id);
      if (controller) {
        controller.abort();
        this.activeDownloads.delete(id);
      }
      this.updateProgress(id, { status: 'paused' });
    }
  }

  cancelDownload(id: string): void {
    const download = this.downloads.get(id);
    if (download) {
      const controller = this.activeDownloads.get(id);
      if (controller) {
        controller.abort();
        this.activeDownloads.delete(id);
      }

      // Delete partial file
      const filePath = path.join(this.storageDir, download.fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      this.updateProgress(id, { status: 'cancelled' });
    }
  }

  getDownload(id: string): DownloadProgress | undefined {
    return this.downloads.get(id);
  }

  getAllDownloads(): DownloadProgress[] {
    return Array.from(this.downloads.values());
  }

  private updateProgress(id: string, updates: Partial<DownloadProgress>): void {
    const current = this.downloads.get(id);
    if (current) {
      const updated = { ...current, ...updates };
      this.downloads.set(id, updated);

      const callback = this.progressCallbacks.get(id);
      if (callback) {
        callback(updated);
      }
    }
  }

  clearCompletedDownloads(): void {
    for (const [id, download] of this.downloads.entries()) {
      if (download.status === 'completed' || download.status === 'cancelled' || download.status === 'failed') {
        this.downloads.delete(id);
        this.progressCallbacks.delete(id);
      }
    }
  }
}
