import { DownloadRequest, DownloadProgress, VideoMetadata } from '../types';

const API_BASE = '/api';

export const api = {
  // Download endpoints
  async validateUrl(url: string): Promise<{ valid: boolean; mimeType?: string; size?: number; error?: string }> {
    const response = await fetch(`${API_BASE}/downloads/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    return response.json();
  },

  async startDownload(request: DownloadRequest): Promise<{ downloadId: string }> {
    const response = await fetch(`${API_BASE}/downloads/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to start download');
    }
    return response.json();
  },

  async getDownload(id: string): Promise<DownloadProgress> {
    const response = await fetch(`${API_BASE}/downloads/${id}`);
    return response.json();
  },

  async getAllDownloads(): Promise<DownloadProgress[]> {
    const response = await fetch(`${API_BASE}/downloads`);
    return response.json();
  },

  async pauseDownload(id: string): Promise<void> {
    await fetch(`${API_BASE}/downloads/${id}/pause`, { method: 'POST' });
  },

  async cancelDownload(id: string): Promise<void> {
    await fetch(`${API_BASE}/downloads/${id}/cancel`, { method: 'POST' });
  },

  async clearCompletedDownloads(): Promise<void> {
    await fetch(`${API_BASE}/downloads/completed`, { method: 'DELETE' });
  },

  // Library endpoints
  async getLibrary(): Promise<VideoMetadata[]> {
    const response = await fetch(`${API_BASE}/library`);
    return response.json();
  },

  async getVideo(id: string): Promise<VideoMetadata> {
    const response = await fetch(`${API_BASE}/library/${id}`);
    return response.json();
  },

  async searchVideos(query: string): Promise<VideoMetadata[]> {
    const response = await fetch(`${API_BASE}/library/search/${encodeURIComponent(query)}`);
    return response.json();
  },

  async updateVideo(id: string, updates: { fileName?: string; tags?: string[] }): Promise<VideoMetadata> {
    const response = await fetch(`${API_BASE}/library/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    return response.json();
  },

  async deleteVideo(id: string): Promise<void> {
    await fetch(`${API_BASE}/library/${id}`, { method: 'DELETE' });
  },

  getVideoStreamUrl(id: string): string {
    return `${API_BASE}/library/${id}/stream`;
  },

  getThumbnailUrl(id: string): string {
    return `${API_BASE}/library/${id}/thumbnail`;
  },
};
