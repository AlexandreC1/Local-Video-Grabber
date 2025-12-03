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
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
  speed: number;
  estimatedTimeRemaining: number;
  error?: string;
}

export interface DownloadRequest {
  url: string;
  fileName?: string;
  tags?: string[];
}

export interface WSMessage {
  type: 'connected' | 'download-progress' | 'library-update' | 'library-delete';
  data: any;
}
