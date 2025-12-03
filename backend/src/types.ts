export interface VideoMetadata {
  id: string;
  fileName: string;
  originalUrl?: string;
  filePath: string;
  size: number;
  mimeType: string;
  createdAt: string;
  tags: string[];
  thumbnailPath?: string;
}

export interface DownloadProgress {
  id: string;
  url: string;
  fileName: string;
  status: 'pending' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
  progress: number; // 0-100
  downloadedBytes: number;
  totalBytes: number;
  speed: number; // bytes per second
  estimatedTimeRemaining: number; // seconds
  error?: string;
}

export interface DownloadRequest {
  url: string;
  fileName?: string;
  tags?: string[];
}
