import React, { useState } from 'react';
import { Download, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface DownloadFormProps {
  onDownloadStarted: () => void;
}

export function DownloadForm({ onDownloadStarted }: DownloadFormProps) {
  const [url, setUrl] = useState('');
  const [tags, setTags] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    setIsValidating(true);

    try {
      // Validate URL first
      const validation = await api.validateUrl(url);

      if (!validation.valid) {
        setError(validation.error || 'Invalid video URL');
        setIsValidating(false);
        return;
      }

      // Start download
      const tagArray = tags.split(',').map(t => t.trim()).filter(Boolean);
      await api.startDownload({ url, tags: tagArray });

      setSuccess('Download started successfully!');
      setUrl('');
      setTags('');
      onDownloadStarted();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start download');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <Download className="w-6 h-6" />
        Download Video
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-1">
            Video URL
          </label>
          <input
            id="url"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/video.mp4"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isValidating}
          />
        </div>

        <div>
          <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">
            Tags (comma separated)
          </label>
          <input
            id="tags"
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="tag1, tag2, tag3"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isValidating}
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-md">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {success && (
          <div className="text-green-600 bg-green-50 p-3 rounded-md">
            <span className="text-sm">{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isValidating}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isValidating ? 'Validating...' : 'Start Download'}
        </button>
      </form>
    </div>
  );
}
