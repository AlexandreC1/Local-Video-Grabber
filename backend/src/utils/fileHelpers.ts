import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';
import sanitize from 'sanitize-filename';

export function sanitizeFileName(fileName: string): string {
  // Remove path traversal attempts
  const baseName = path.basename(fileName);
  // Sanitize the filename
  return sanitize(baseName);
}

export async function ensureDirectory(dirPath: string): Promise<void> {
  if (!existsSync(dirPath)) {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

export async function getUniqueFileName(dirPath: string, fileName: string): Promise<string> {
  const ext = path.extname(fileName);
  const baseName = path.basename(fileName, ext);
  let uniqueName = fileName;
  let counter = 1;

  while (existsSync(path.join(dirPath, uniqueName))) {
    uniqueName = `${baseName} (${counter})${ext}`;
    counter++;
  }

  return uniqueName;
}

export async function deleteFile(filePath: string): Promise<void> {
  if (existsSync(filePath)) {
    await fs.unlink(filePath);
  }
}

export async function renameFile(oldPath: string, newPath: string): Promise<void> {
  await fs.rename(oldPath, newPath);
}

export function getFileExtension(mimeType: string): string {
  const mimeMap: Record<string, string> = {
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/ogg': '.ogg',
    'video/quicktime': '.mov',
    'video/x-msvideo': '.avi',
    'video/x-matroska': '.mkv',
  };
  return mimeMap[mimeType] || '.mp4';
}
