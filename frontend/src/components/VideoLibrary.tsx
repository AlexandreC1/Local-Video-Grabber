import React, { useState } from 'react';
import { Video, Trash2, Edit2, Play, Search, X } from 'lucide-react';
import { VideoMetadata } from '../types';
import { formatBytes, formatDate } from '../utils/format';
import { api } from '../services/api';

interface VideoLibraryProps {
  videos: VideoMetadata[];
  onUpdate: () => void;
  onPlayVideo: (video: VideoMetadata) => void;
}

export function VideoLibrary({ videos, onUpdate, onPlayVideo }: VideoLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editTags, setEditTags] = useState('');

  const filteredVideos = searchQuery
    ? videos.filter(v =>
        v.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : videos;

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this video?')) {
      await api.deleteVideo(id);
      onUpdate();
    }
  };

  const handleEditStart = (video: VideoMetadata) => {
    setEditingId(video.id);
    setEditName(video.fileName);
    setEditTags(video.tags.join(', '));
  };

  const handleEditSave = async (id: string) => {
    await api.updateVideo(id, {
      fileName: editName,
      tags: editTags.split(',').map(t => t.trim()).filter(Boolean),
    });
    setEditingId(null);
    onUpdate();
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditName('');
    setEditTags('');
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Video className="w-6 h-6" />
          Video Library ({videos.length})
        </h2>
      </div>

      {/* Search */}
      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search videos by name or tags..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Video Grid */}
      {filteredVideos.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Video className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>{searchQuery ? 'No videos found matching your search' : 'No videos in library yet'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              isEditing={editingId === video.id}
              editName={editName}
              editTags={editTags}
              onEditNameChange={setEditName}
              onEditTagsChange={setEditTags}
              onEditStart={() => handleEditStart(video)}
              onEditSave={() => handleEditSave(video.id)}
              onEditCancel={handleEditCancel}
              onDelete={() => handleDelete(video.id)}
              onPlay={() => onPlayVideo(video)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface VideoCardProps {
  video: VideoMetadata;
  isEditing: boolean;
  editName: string;
  editTags: string;
  onEditNameChange: (name: string) => void;
  onEditTagsChange: (tags: string) => void;
  onEditStart: () => void;
  onEditSave: () => void;
  onEditCancel: () => void;
  onDelete: () => void;
  onPlay: () => void;
}

function VideoCard({
  video,
  isEditing,
  editName,
  editTags,
  onEditNameChange,
  onEditTagsChange,
  onEditStart,
  onEditSave,
  onEditCancel,
  onDelete,
  onPlay,
}: VideoCardProps) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
      {/* Thumbnail */}
      <div
        className="relative bg-gray-900 aspect-video cursor-pointer group"
        onClick={onPlay}
      >
        {video.thumbnailPath ? (
          <img
            src={api.getThumbnailUrl(video.id)}
            alt={video.fileName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Video className="w-16 h-16 text-gray-600" />
          </div>
        )}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
          <Play className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        {isEditing ? (
          <div className="space-y-2">
            <input
              type="text"
              value={editName}
              onChange={(e) => onEditNameChange(e.target.value)}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              placeholder="File name"
            />
            <input
              type="text"
              value={editTags}
              onChange={(e) => onEditTagsChange(e.target.value)}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              placeholder="Tags (comma separated)"
            />
            <div className="flex gap-2">
              <button
                onClick={onEditSave}
                className="flex-1 bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
              >
                Save
              </button>
              <button
                onClick={onEditCancel}
                className="flex-1 bg-gray-300 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <h3 className="font-medium text-gray-900 truncate mb-1" title={video.fileName}>
              {video.fileName}
            </h3>
            <p className="text-sm text-gray-500 mb-2">{formatBytes(video.size)}</p>
            <p className="text-xs text-gray-400 mb-2">{formatDate(video.createdAt)}</p>

            {video.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-3">
                {video.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={onPlay}
                className="flex-1 bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 flex items-center justify-center gap-1"
              >
                <Play className="w-4 h-4" />
                Play
              </button>
              <button
                onClick={onEditStart}
                className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-300"
                title="Edit"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                onClick={onDelete}
                className="bg-red-100 text-red-600 px-3 py-1 rounded text-sm hover:bg-red-200"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
