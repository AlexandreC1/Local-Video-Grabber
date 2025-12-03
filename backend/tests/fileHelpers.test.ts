import { describe, it, expect } from 'vitest';
import { sanitizeFileName, getFileExtension } from '../src/utils/fileHelpers';

describe('fileHelpers', () => {
  describe('sanitizeFileName', () => {
    it('should remove path traversal attempts', () => {
      expect(sanitizeFileName('../../../etc/passwd')).toBe('passwd');
      expect(sanitizeFileName('../../badfile.mp4')).toBe('badfile.mp4');
    });

    it('should handle normal filenames', () => {
      expect(sanitizeFileName('video.mp4')).toBe('video.mp4');
      expect(sanitizeFileName('my-video_2024.webm')).toBe('my-video_2024.webm');
    });

    it('should remove invalid characters', () => {
      const result = sanitizeFileName('video<>:|?.mp4');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
      expect(result).not.toContain(':');
      expect(result).not.toContain('|');
      expect(result).not.toContain('?');
    });
  });

  describe('getFileExtension', () => {
    it('should return correct extension for common video types', () => {
      expect(getFileExtension('video/mp4')).toBe('.mp4');
      expect(getFileExtension('video/webm')).toBe('.webm');
      expect(getFileExtension('video/quicktime')).toBe('.mov');
      expect(getFileExtension('video/x-msvideo')).toBe('.avi');
    });

    it('should return default extension for unknown types', () => {
      expect(getFileExtension('video/unknown')).toBe('.mp4');
      expect(getFileExtension('application/octet-stream')).toBe('.mp4');
    });
  });
});
