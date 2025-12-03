import express from 'express';
import { VideoMetadataService } from '../services/videoMetadata.js';
import { ThumbnailGenerator } from '../services/thumbnailGenerator.js';
import { deleteFile, renameFile } from '../utils/fileHelpers.js';
import path from 'path';
import fs from 'fs';
import { WebSocket } from 'ws';

export function createLibraryRouter(
  metadataService: VideoMetadataService,
  thumbnailGenerator: ThumbnailGenerator,
  storageDir: string,
  wsClients: Set<WebSocket>
) {
  const router = express.Router();

  // Get all videos
  router.get('/', (req, res) => {
    const videos = metadataService.getAllVideos();
    res.json(videos);
  });

  // Get single video
  router.get('/:id', (req, res) => {
    const video = metadataService.getVideo(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    res.json(video);
  });

  // Search videos
  router.get('/search/:query', (req, res) => {
    const results = metadataService.searchVideos(req.params.query);
    res.json(results);
  });

  // Update video metadata
  router.patch('/:id', async (req, res) => {
    try {
      const { fileName, tags } = req.body;
      const video = metadataService.getVideo(req.params.id);

      if (!video) {
        return res.status(404).json({ error: 'Video not found' });
      }

      // If filename changed, rename the file
      if (fileName && fileName !== video.fileName) {
        const oldPath = video.filePath;
        const newPath = path.join(storageDir, fileName);

        if (fs.existsSync(oldPath)) {
          await renameFile(oldPath, newPath);
          await metadataService.updateVideo(req.params.id, {
            fileName,
            filePath: newPath
          });
        }
      }

      // Update tags
      if (tags) {
        await metadataService.updateVideo(req.params.id, { tags });
      }

      const updated = metadataService.getVideo(req.params.id);

      // Notify WebSocket clients
      wsClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'library-update',
            data: updated
          }));
        }
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Delete video
  router.delete('/:id', async (req, res) => {
    try {
      const video = metadataService.getVideo(req.params.id);
      if (!video) {
        return res.status(404).json({ error: 'Video not found' });
      }

      // Delete video file
      await deleteFile(video.filePath);

      // Delete thumbnail
      if (video.thumbnailPath) {
        await thumbnailGenerator.deleteThumbnail(video.thumbnailPath);
      }

      // Remove from metadata
      await metadataService.deleteVideo(req.params.id);

      // Notify WebSocket clients
      wsClients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'library-delete',
            data: { id: req.params.id }
          }));
        }
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Stream video file
  router.get('/:id/stream', (req, res) => {
    const video = metadataService.getVideo(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!fs.existsSync(video.filePath)) {
      return res.status(404).json({ error: 'Video file not found' });
    }

    const stat = fs.statSync(video.filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(video.filePath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': video.mimeType,
      });

      file.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': video.mimeType,
      });
      fs.createReadStream(video.filePath).pipe(res);
    }
  });

  // Serve thumbnail
  router.get('/:id/thumbnail', (req, res) => {
    const video = metadataService.getVideo(req.params.id);
    if (!video || !video.thumbnailPath) {
      return res.status(404).json({ error: 'Thumbnail not found' });
    }

    if (!fs.existsSync(video.thumbnailPath)) {
      return res.status(404).json({ error: 'Thumbnail file not found' });
    }

    res.sendFile(video.thumbnailPath);
  });

  return router;
}
