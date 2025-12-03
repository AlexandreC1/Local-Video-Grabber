import React from 'react';
import { Pause, X, Download, AlertCircle, CheckCircle } from 'lucide-react';
import { DownloadProgress } from '../types';
import { formatBytes, formatSpeed, formatTime } from '../utils/format';
import { api } from '../services/api';

interface DownloadQueueProps {
  downloads: DownloadProgress[];
  onUpdate: () => void;
}

export function DownloadQueue({ downloads, onUpdate }: DownloadQueueProps) {
  const handleCancel = async (id: string) => {
    await api.cancelDownload(id);
    onUpdate();
  };

  const handleClearCompleted = async () => {
    await api.clearCompletedDownloads();
    onUpdate();
  };

  if (downloads.length === 0) {
    return null;
  }

  const activeDownloads = downloads.filter(d => ['pending', 'downloading', 'paused'].includes(d.status));
  const completedDownloads = downloads.filter(d => ['completed', 'failed', 'cancelled'].includes(d.status));

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Download className="w-6 h-6" />
          Downloads ({activeDownloads.length} active)
        </h2>
        {completedDownloads.length > 0 && (
          <button
            onClick={handleClearCompleted}
            className="text-sm text-gray-600 hover:text-gray-800"
          >
            Clear Completed
          </button>
        )}
      </div>

      <div className="space-y-3">
        {downloads.map((download) => (
          <DownloadItem
            key={download.id}
            download={download}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}

function DownloadItem({ download, onCancel }: { download: DownloadProgress; onCancel: (id: string) => void }) {
  const getStatusIcon = () => {
    switch (download.status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'failed':
      case 'cancelled':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Download className="w-5 h-5 text-blue-600" />;
    }
  };

  const getStatusColor = () => {
    switch (download.status) {
      case 'completed':
        return 'bg-green-500';
      case 'failed':
      case 'cancelled':
        return 'bg-red-500';
      case 'paused':
        return 'bg-yellow-500';
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-start gap-3 flex-1">
          {getStatusIcon()}
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-gray-900 truncate">{download.fileName}</h3>
            <p className="text-sm text-gray-500 truncate">{download.url}</p>
          </div>
        </div>

        {['pending', 'downloading', 'paused'].includes(download.status) && (
          <button
            onClick={() => onCancel(download.id)}
            className="text-gray-400 hover:text-red-600 ml-2"
            title="Cancel"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {download.status === 'downloading' && (
        <>
          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
            <div
              className={`h-2 rounded-full ${getStatusColor()} transition-all duration-300`}
              style={{ width: `${download.progress}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {formatBytes(download.downloadedBytes)} / {formatBytes(download.totalBytes)}
            </span>
            <span>{Math.round(download.progress)}%</span>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
            <span>{formatSpeed(download.speed)}</span>
            <span>ETA: {formatTime(download.estimatedTimeRemaining)}</span>
          </div>
        </>
      )}

      {download.status === 'completed' && (
        <div className="text-sm text-green-600">
          ✓ Completed - {formatBytes(download.totalBytes)}
        </div>
      )}

      {download.status === 'failed' && download.error && (
        <div className="text-sm text-red-600">
          Error: {download.error}
        </div>
      )}

      {download.status === 'cancelled' && (
        <div className="text-sm text-gray-600">
          Cancelled
        </div>
      )}
    </div>
  );
}
