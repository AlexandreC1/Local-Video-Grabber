import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import { DownloadManager } from './services/downloadManager.js';
import { VideoMetadataService } from './services/videoMetadata.js';
import { ThumbnailGenerator } from './services/thumbnailGenerator.js';
import { createDownloadRouter } from './routes/download.js';
import { createLibraryRouter } from './routes/library.js';
import { ensureDirectory } from './utils/fileHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3001;
const STORAGE_DIR = process.env.STORAGE_DIR || path.join(process.cwd(), 'downloads');
const THUMBNAIL_DIR = path.join(STORAGE_DIR, 'thumbnails');

async function startServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Initialize services
  await ensureDirectory(STORAGE_DIR);
  await ensureDirectory(THUMBNAIL_DIR);

  const downloadManager = new DownloadManager(STORAGE_DIR);
  const metadataService = new VideoMetadataService(STORAGE_DIR);
  const thumbnailGenerator = new ThumbnailGenerator(THUMBNAIL_DIR);

  await downloadManager.initialize();
  await metadataService.initialize();

  // WebSocket clients
  const wsClients = new Set<WebSocket>();

  // Routes
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', storageDir: STORAGE_DIR });
  });

  app.use('/api/downloads', createDownloadRouter(
    downloadManager,
    metadataService,
    thumbnailGenerator,
    STORAGE_DIR,
    wsClients
  ));

  app.use('/api/library', createLibraryRouter(
    metadataService,
    thumbnailGenerator,
    STORAGE_DIR,
    wsClients
  ));

  // Start HTTP server
  const server = app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`📁 Storage directory: ${STORAGE_DIR}`);
  });

  // Setup WebSocket server
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    console.log('🔌 WebSocket client connected');
    wsClients.add(ws);

    ws.on('close', () => {
      console.log('🔌 WebSocket client disconnected');
      wsClients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      wsClients.delete(ws);
    });

    // Send initial state
    ws.send(JSON.stringify({
      type: 'connected',
      data: { message: 'Connected to Video Grabber server' }
    }));
  });

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down gracefully...');
    server.close(() => {
      console.log('👋 Server closed');
      process.exit(0);
    });
  });
}

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
