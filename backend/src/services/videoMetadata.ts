import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';
import { VideoMetadata } from '../types.js';

const METADATA_FILE = 'metadata.json';

export class VideoMetadataService {
  private metadataPath: string;
  private metadata: Map<string, VideoMetadata>;

  constructor(private storageDir: string) {
    this.metadataPath = path.join(storageDir, METADATA_FILE);
    this.metadata = new Map();
  }

  async initialize(): Promise<void> {
    if (existsSync(this.metadataPath)) {
      const data = await fs.readFile(this.metadataPath, 'utf-8');
      const metadataArray: VideoMetadata[] = JSON.parse(data);
      metadataArray.forEach(item => this.metadata.set(item.id, item));
    }
  }

  async save(): Promise<void> {
    const metadataArray = Array.from(this.metadata.values());
    await fs.writeFile(this.metadataPath, JSON.stringify(metadataArray, null, 2));
  }

  async addVideo(metadata: VideoMetadata): Promise<void> {
    this.metadata.set(metadata.id, metadata);
    await this.save();
  }

  async updateVideo(id: string, updates: Partial<VideoMetadata>): Promise<void> {
    const existing = this.metadata.get(id);
    if (existing) {
      this.metadata.set(id, { ...existing, ...updates });
      await this.save();
    }
  }

  async deleteVideo(id: string): Promise<void> {
    this.metadata.delete(id);
    await this.save();
  }

  getVideo(id: string): VideoMetadata | undefined {
    return this.metadata.get(id);
  }

  getAllVideos(): VideoMetadata[] {
    return Array.from(this.metadata.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  searchVideos(query: string): VideoMetadata[] {
    const lowerQuery = query.toLowerCase();
    return this.getAllVideos().filter(video =>
      video.fileName.toLowerCase().includes(lowerQuery) ||
      video.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }
}
