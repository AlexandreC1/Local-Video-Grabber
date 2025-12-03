import React, { useState, useEffect, useCallback } from 'react';
import { DownloadForm } from './components/DownloadForm';
import { DownloadQueue } from './components/DownloadQueue';
import { VideoLibrary } from './components/VideoLibrary';
import { VideoPlayer } from './components/VideoPlayer';
import { DownloadProgress, VideoMetadata, WSMessage } from './types';
import { api } from './services/api';
import { useWebSocket } from './hooks/useWebSocket';

function App() {
  const [downloads, setDownloads] = useState<DownloadProgress[]>([]);
  const [videos, setVideos] = useState<VideoMetadata[]>([]);
  const [currentVideo, setCurrentVideo] = useState<VideoMetadata | null>(null);
  const [activeTab, setActiveTab] = useState<'downloads' | 'library'>('downloads');

  const loadDownloads = useCallback(async () => {
    try {
      const data = await api.getAllDownloads();
      setDownloads(data);
    } catch (error) {
      console.error('Failed to load downloads:', error);
    }
  }, []);

  const loadLibrary = useCallback(async () => {
    try {
      const data = await api.getLibrary();
      setVideos(data);
    } catch (error) {
      console.error('Failed to load library:', error);
    }
  }, []);

  useEffect(() => {
    loadDownloads();
    loadLibrary();
  }, [loadDownloads, loadLibrary]);

  const handleWebSocketMessage = useCallback((message: WSMessage) => {
    switch (message.type) {
      case 'download-progress':
        setDownloads(prev => {
          const index = prev.findIndex(d => d.id === message.data.id);
          if (index >= 0) {
            const newDownloads = [...prev];
            newDownloads[index] = message.data;
            return newDownloads;
          }
          return [...prev, message.data];
        });
        break;

      case 'library-update':
        setVideos(prev => {
          const index = prev.findIndex(v => v.id === message.data.id);
          if (index >= 0) {
            const newVideos = [...prev];
            newVideos[index] = message.data;
            return newVideos;
          }
          return [message.data, ...prev];
        });
        break;

      case 'library-delete':
        setVideos(prev => prev.filter(v => v.id !== message.data.id));
        break;
    }
  }, []);

  useWebSocket(handleWebSocketMessage);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-blue-600 text-white shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold">Local Video Grabber</h1>
          <p className="text-blue-100 mt-1">Download and manage videos locally</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="mb-6 border-b border-gray-300">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('downloads')}
              className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                activeTab === 'downloads'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Downloads
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                activeTab === 'library'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Library
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-6">
          {activeTab === 'downloads' && (
            <>
              <DownloadForm onDownloadStarted={loadDownloads} />
              <DownloadQueue downloads={downloads} onUpdate={loadDownloads} />
            </>
          )}

          {activeTab === 'library' && (
            <VideoLibrary
              videos={videos}
              onUpdate={loadLibrary}
              onPlayVideo={setCurrentVideo}
            />
          )}
        </div>
      </main>

      {/* Video Player Modal */}
      <VideoPlayer video={currentVideo} onClose={() => setCurrentVideo(null)} />

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-gray-600">
          <p>Local Video Grabber - All files stored locally on your machine</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
