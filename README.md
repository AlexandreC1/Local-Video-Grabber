# Local Video Grabber

A local-first React web application for downloading and managing videos. All files are stored locally on your machine with no cloud uploads or third-party services.

## Features

- **Local-Only Operation**: Server runs on localhost, no upload to third parties
- **URL Download**: Download videos from direct video URLs
- **URL Validation**: Automatic validation of video URLs before download
- **Download Manager**:
  - Queue multiple downloads
  - Real-time progress tracking
  - Download speed and ETA display
  - Pause/resume/cancel downloads (cancel implemented, pause requires additional backend work)
- **Safe Storage**:
  - User-chosen save location
  - Sanitized filenames preventing path traversal
  - Automatic duplicate handling
- **Video Library**:
  - Browse all downloaded videos
  - Thumbnail generation
  - Built-in video player
  - Search by filename or tags
- **Metadata Management**:
  - File name, size, MIME type
  - Creation date tracking
  - User-supplied tags
- **File Management**:
  - Rename videos
  - Delete videos
  - Update tags
  - Stream videos in browser

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite (build tool)
- Tailwind CSS (styling)
- Lucide React (icons)
- WebSocket for real-time updates

### Backend
- Node.js with Express
- TypeScript
- WebSocket (ws) for real-time communication
- Sharp (thumbnail generation)
- Native fetch API for video downloads

### Testing
- Vitest for unit tests

## Prerequisites

- Node.js 18+ and npm
- (Optional) ffmpeg for better thumbnail generation
  ```bash
  # Ubuntu/Debian
  sudo apt-get install ffmpeg

  # macOS
  brew install ffmpeg
  ```

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd Local-Video-Grabber
   ```

2. Install root dependencies:
   ```bash
   npm install
   ```

3. Install backend dependencies:
   ```bash
   cd backend
   npm install
   cd ..
   ```

4. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   cd ..
   ```

   Or install all at once from root:
   ```bash
   npm run install:all
   ```

## Usage

### Development Mode

Run both backend and frontend concurrently:

```bash
npm run dev
```

Or run them separately:

```bash
# Terminal 1 - Backend (runs on port 3001)
npm run dev:backend

# Terminal 2 - Frontend (runs on port 3000)
npm run dev:frontend
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

### Production Build

Build the frontend for production:

```bash
npm run build
```

The built files will be in `frontend/dist/`.

### Running Tests

Run all tests:

```bash
npm test
```

Run backend tests only:

```bash
cd backend
npm test
```

Run frontend tests only:

```bash
cd frontend
npm test
```

## Project Structure

```
Local-Video-Grabber/
├── backend/
│   ├── src/
│   │   ├── routes/          # API routes
│   │   │   ├── download.ts  # Download endpoints
│   │   │   └── library.ts   # Library endpoints
│   │   ├── services/        # Business logic
│   │   │   ├── downloadManager.ts
│   │   │   ├── videoMetadata.ts
│   │   │   └── thumbnailGenerator.ts
│   │   ├── utils/           # Utility functions
│   │   │   └── fileHelpers.ts
│   │   ├── types.ts         # TypeScript types
│   │   └── server.ts        # Express server
│   ├── tests/               # Unit tests
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── DownloadForm.tsx
│   │   │   ├── DownloadQueue.tsx
│   │   │   ├── VideoLibrary.tsx
│   │   │   └── VideoPlayer.tsx
│   │   ├── hooks/           # Custom React hooks
│   │   │   └── useWebSocket.ts
│   │   ├── services/        # API services
│   │   │   └── api.ts
│   │   ├── types/           # TypeScript types
│   │   │   └── index.ts
│   │   ├── utils/           # Utility functions
│   │   │   └── format.ts
│   │   ├── App.tsx          # Main app component
│   │   ├── main.tsx         # Entry point
│   │   └── index.css        # Tailwind styles
│   ├── tests/               # Unit tests
│   └── package.json
├── downloads/               # Downloaded videos (created at runtime)
├── package.json             # Root package.json
└── README.md
```

## Configuration

### Storage Directory

By default, videos are saved to `./downloads` in the project root. You can change this by setting the `STORAGE_DIR` environment variable:

```bash
export STORAGE_DIR=/path/to/your/videos
npm run dev:backend
```

### Backend Port

The backend runs on port 3001 by default. Change it with the `PORT` environment variable:

```bash
export PORT=4000
npm run dev:backend
```

## API Documentation

### Download Endpoints

- `POST /api/downloads/validate` - Validate a video URL
- `POST /api/downloads/start` - Start a new download
- `GET /api/downloads` - Get all downloads
- `GET /api/downloads/:id` - Get download status
- `POST /api/downloads/:id/pause` - Pause download
- `POST /api/downloads/:id/cancel` - Cancel download
- `DELETE /api/downloads/completed` - Clear completed downloads

### Library Endpoints

- `GET /api/library` - Get all videos
- `GET /api/library/:id` - Get video metadata
- `GET /api/library/search/:query` - Search videos
- `PATCH /api/library/:id` - Update video metadata
- `DELETE /api/library/:id` - Delete video
- `GET /api/library/:id/stream` - Stream video file
- `GET /api/library/:id/thumbnail` - Get video thumbnail

### WebSocket Events

The server broadcasts these events to connected clients:

- `connected` - Initial connection confirmation
- `download-progress` - Real-time download progress updates
- `library-update` - Video added or updated in library
- `library-delete` - Video removed from library

## How It Works

1. **URL Validation**: When you enter a URL, the backend performs a HEAD request to verify:
   - The URL is accessible
   - Content-Type is `video/*`
   - Content-Length is available (optional)

2. **Download Process**:
   - Creates a unique download ID
   - Sanitizes filename to prevent path traversal
   - Streams video file to disk using Node.js streams
   - Tracks progress, speed, and ETA
   - Broadcasts progress via WebSocket

3. **Storage & Metadata**:
   - Videos saved to configured storage directory
   - Metadata stored in JSON file (`downloads/metadata.json`)
   - Thumbnails generated and stored separately

4. **Video Playback**:
   - Videos streamed via HTTP range requests
   - Supports seeking and partial content delivery
   - Built-in HTML5 video player

## Security Features

- **Path Traversal Prevention**: All filenames are sanitized using `sanitize-filename`
- **Content-Type Validation**: Only `video/*` MIME types are accepted
- **Local-Only**: No external network connections except for downloading
- **No Cloud Storage**: All data stays on your machine

## Future Enhancements

- [ ] Electron packaging for desktop app
- [ ] Browser notifications for download completion
- [ ] Batch download support
- [ ] Video format conversion
- [ ] Playlist import
- [ ] Better thumbnail extraction using ffmpeg
- [ ] Download resume after restart
- [ ] Export/import library metadata
- [ ] Dark mode
- [ ] Drag-and-drop file upload

## Troubleshooting

### Downloads failing

- Verify the URL is a direct video link (not a webpage)
- Check if the server requires authentication
- Ensure you have write permissions in the storage directory

### Thumbnails not generating

- Install ffmpeg for better thumbnail support
- Check backend logs for errors

### WebSocket connection failed

- Ensure backend is running on port 3001
- Check for firewall blocking WebSocket connections

## License

See the LICENSE file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
