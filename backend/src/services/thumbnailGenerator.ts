import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';

export class ThumbnailGenerator {
  constructor(private thumbnailDir: string) {}

  async generateThumbnail(videoPath: string, videoId: string): Promise<string | null> {
    // For a real implementation, you would use ffmpeg to extract a frame
    // Since ffmpeg might not be available, we'll create a placeholder
    // In production, install ffmpeg: apt-get install ffmpeg

    const thumbnailPath = path.join(this.thumbnailDir, `${videoId}.jpg`);

    try {
      // Try to use ffmpeg if available
      await this.extractFrameWithFfmpeg(videoPath, thumbnailPath);
      return thumbnailPath;
    } catch (error) {
      // Fallback: create a placeholder thumbnail
      try {
        await this.createPlaceholderThumbnail(thumbnailPath);
        return thumbnailPath;
      } catch {
        return null;
      }
    }
  }

  private extractFrameWithFfmpeg(videoPath: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', [
        '-i', videoPath,
        '-ss', '00:00:01.000',
        '-vframes', '1',
        '-vf', 'scale=320:-1',
        outputPath,
        '-y'
      ]);

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`ffmpeg exited with code ${code}`));
        }
      });

      ffmpeg.on('error', reject);
    });
  }

  private async createPlaceholderThumbnail(outputPath: string): Promise<void> {
    // Create a simple placeholder image
    await sharp({
      create: {
        width: 320,
        height: 180,
        channels: 3,
        background: { r: 51, g: 51, b: 51 }
      }
    })
      .jpeg()
      .toFile(outputPath);
  }

  async deleteThumbnail(thumbnailPath: string): Promise<void> {
    if (fs.existsSync(thumbnailPath)) {
      await fs.promises.unlink(thumbnailPath);
    }
  }
}
