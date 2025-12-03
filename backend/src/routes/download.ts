import express from 'express';
import { DownloadManager } from '../services/downloadManager.js';
import { VideoMetadataService } from '../services/videoMetadata.js';
import { ThumbnailGenerator } from '../services/thumbnailGenerator.js';
import path from 'path';
import { VideoMetadata } from '../types.js';
import { WebSocket } from 'ws';

export function createDownloadRouter(
  downloadManager: DownloadManager,
  metadataService: VideoMetadataService,
  thumbnailGenerator: ThumbnailGenerator,
  storageDir: string,
  wsClients: Set<WebSocket>
) {
  const router = express.Router();

  // Validate URL
  router.post('/validate', async (req, res) => {
    try {
      const { url } = req.body;
      if (!url) {
        return res.status(400).json({ error: 'URL is required' });
      }

      const result = await downloadManager.validateUrl(url);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Start download
  router.post('/start', async (req, res) => {
    try {
      const { url, fileName, tags = [] } = req.body;
      if (!url) {
        return res.status(400).json({ error: 'URL is required' });
      }

      const downloadId = await downloadManager.startDownload(
        { url, fileName, tags },
        (progress) => {
          // Broadcast progress to all WebSocket clients
          wsClients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({
                type: 'download-progress',
                data: progress
              }));
            }
          });

          // If download completed, add to metadata
          if (progress.status === 'completed') {
            const metadata: VideoMetadata = {
              id: progress.id,
              fileName: progress.fileName,
              originalUrl: progress.url,
              filePath: path.join(storageDir, progress.fileName),
              size: progress.totalBytes,
              mimeType: 'video/mp4', // TODO: get from download
              createdAt: new Date().toISOString(),
              tags
            };

            metadataService.addVideo(metadata).then(() => {
              // Generate thumbnail
              thumbnailGenerator.generateThumbnail(metadata.filePath, metadata.id).then(thumbnailPath => {
                if (thumbnailPath) {
                  metadataService.updateVideo(metadata.id, { thumbnailPath });
                }
              });

              // Notify clients
              wsClients.forEach(client => {
                if (client.readyState === WebSocket.OPEN) {
                  client.send(JSON.stringify({
                    type: 'library-update',
                    data: metadata
                  }));
                }
              });
            });
          }
        }
      );

      res.json({ downloadId });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Get download status
  router.get('/:id', (req, res) => {
    const download = downloadManager.getDownload(req.params.id);
    if (!download) {
      return res.status(404).json({ error: 'Download not found' });
    }
    res.json(download);
  });

  // Get all downloads
  router.get('/', (req, res) => {
    res.json(downloadManager.getAllDownloads());
  });

  // Pause download
  router.post('/:id/pause', (req, res) => {
    downloadManager.pauseDownload(req.params.id);
    res.json({ success: true });
  });

  // Cancel download
  router.post('/:id/cancel', (req, res) => {
    downloadManager.cancelDownload(req.params.id);
    res.json({ success: true });
  });

  // Clear completed downloads
  router.delete('/completed', (req, res) => {
    downloadManager.clearCompletedDownloads();
    res.json({ success: true });
  });

  return router;
}
