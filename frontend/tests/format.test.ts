import { describe, it, expect } from 'vitest';
import { formatBytes, formatSpeed, formatTime } from '../src/utils/format';

describe('format utilities', () => {
  describe('formatBytes', () => {
    it('should format bytes correctly', () => {
      expect(formatBytes(0)).toBe('0 Bytes');
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1024 * 1024)).toBe('1 MB');
      expect(formatBytes(1024 * 1024 * 1024)).toBe('1 GB');
    });

    it('should handle decimal places', () => {
      expect(formatBytes(1536, 2)).toBe('1.5 KB');
      expect(formatBytes(1024 * 1024 * 1.5, 2)).toBe('1.5 MB');
    });
  });

  describe('formatSpeed', () => {
    it('should format speed with /s suffix', () => {
      expect(formatSpeed(1024)).toBe('1 KB/s');
      expect(formatSpeed(1024 * 1024)).toBe('1 MB/s');
    });
  });

  describe('formatTime', () => {
    it('should format time correctly', () => {
      expect(formatTime(0)).toBe('0:00');
      expect(formatTime(59)).toBe('0:59');
      expect(formatTime(60)).toBe('1:00');
      expect(formatTime(3661)).toBe('1:01:01');
    });

    it('should handle invalid values', () => {
      expect(formatTime(-1)).toBe('--:--');
      expect(formatTime(Infinity)).toBe('--:--');
      expect(formatTime(NaN)).toBe('--:--');
    });
  });
});
