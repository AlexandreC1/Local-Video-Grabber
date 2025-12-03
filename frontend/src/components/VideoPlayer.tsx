import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { VideoMetadata } from '../types';
import { api } from '../services/api';

interface VideoPlayerProps {
  video: VideoMetadata | null;
  onClose: () => void;
}

export function VideoPlayer({ video, onClose }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video && videoRef.current) {
      videoRef.current.load();
    }
  }, [video]);

  if (!video) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
      <div className="relative w-full max-w-5xl">
        <button
          onClick={onClose}
          className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
        >
          <X className="w-8 h-8" />
        </button>

        <div className="bg-black rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            controls
            autoPlay
            className="w-full"
            style={{ maxHeight: '80vh' }}
          >
            <source src={api.getVideoStreamUrl(video.id)} type={video.mimeType} />
            Your browser does not support the video tag.
          </video>

          <div className="bg-gray-900 p-4 text-white">
            <h2 className="text-xl font-semibold mb-2">{video.fileName}</h2>
            {video.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {video.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="bg-blue-600 text-white text-sm px-3 py-1 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
