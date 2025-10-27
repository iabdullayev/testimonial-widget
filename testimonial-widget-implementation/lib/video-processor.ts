// lib/video-processor.ts
// Video processing and compression utilities

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execAsync = promisify(exec);

export interface VideoProcessingOptions {
  maxDuration?: number; // in seconds
  maxSize?: number; // in bytes
  targetBitrate?: string;
  resolution?: string;
  format?: 'mp4' | 'webm';
  generateThumbnail?: boolean;
  thumbnailTime?: string; // FFmpeg time format
}

export interface ProcessedVideo {
  buffer: Buffer;
  size: number;
  duration: number;
  width: number;
  height: number;
  format: string;
  thumbnail?: Buffer;
  compressionRate: number;
}

/**
 * Process and compress video using FFmpeg
 * Note: This requires FFmpeg to be installed on the server
 */
export async function processVideo(
  inputBuffer: Buffer,
  options: VideoProcessingOptions = {}
): Promise<ProcessedVideo> {
  const {
    maxDuration = 120, // 2 minutes
    targetBitrate = '1M',
    resolution = '1280x720',
    format = 'mp4',
    generateThumbnail = true,
    thumbnailTime = '00:00:01',
  } = options;

  // Create temporary files
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'video-'));
  const inputPath = path.join(tempDir, `input.${format}`);
  const outputPath = path.join(tempDir, `output.${format}`);
  const thumbnailPath = path.join(tempDir, 'thumbnail.jpg');

  try {
    // Write input buffer to file
    await fs.writeFile(inputPath, inputBuffer);

    // Get video metadata
    const metadata = await getVideoMetadata(inputPath);

    // Check duration
    if (metadata.duration > maxDuration) {
      throw new Error(`Video duration exceeds ${maxDuration} seconds limit`);
    }

    // Compress video with FFmpeg
    const ffmpegCommand = [
      'ffmpeg',
      '-i', inputPath,
      '-c:v', 'libx264',
      '-b:v', targetBitrate,
      '-c:a', 'aac',
      '-b:a', '128k',
      '-vf', `scale=${resolution}:force_original_aspect_ratio=decrease`,
      '-preset', 'medium',
      '-movflags', '+faststart',
      '-y',
      outputPath,
    ].join(' ');

    await execAsync(ffmpegCommand);

    // Read compressed video
    const outputBuffer = await fs.readFile(outputPath);
    const outputMetadata = await getVideoMetadata(outputPath);

    const result: ProcessedVideo = {
      buffer: outputBuffer,
      size: outputBuffer.length,
      duration: outputMetadata.duration,
      width: outputMetadata.width,
      height: outputMetadata.height,
      format,
      compressionRate: (1 - outputBuffer.length / inputBuffer.length) * 100,
    };

    // Generate thumbnail if requested
    if (generateThumbnail) {
      const thumbnailCommand = [
        'ffmpeg',
        '-i', inputPath,
        '-ss', thumbnailTime,
        '-vframes', '1',
        '-vf', 'scale=640:-1',
        '-y',
        thumbnailPath,
      ].join(' ');

      await execAsync(thumbnailCommand);
      result.thumbnail = await fs.readFile(thumbnailPath);
    }

    return result;
  } finally {
    // Cleanup temporary files
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

/**
 * Get video metadata using FFprobe
 */
async function getVideoMetadata(
  filePath: string
): Promise<{
  duration: number;
  width: number;
  height: number;
  bitrate: number;
  format: string;
}> {
  const command = [
    'ffprobe',
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,duration,bit_rate',
    '-show_entries', 'format=duration,bit_rate',
    '-of', 'json',
    filePath,
  ].join(' ');

  const { stdout } = await execAsync(command);
  const data = JSON.parse(stdout);

  const stream = data.streams[0] || {};
  const format = data.format || {};

  return {
    duration: parseFloat(stream.duration || format.duration || 0),
    width: parseInt(stream.width || 0),
    height: parseInt(stream.height || 0),
    bitrate: parseInt(stream.bit_rate || format.bit_rate || 0),
    format: format.format_name || 'unknown',
  };
}

/**
 * Validate video file
 */
export async function validateVideo(
  buffer: Buffer,
  options: {
    maxSize?: number;
    maxDuration?: number;
    allowedFormats?: string[];
  } = {}
): Promise<{ valid: boolean; error?: string }> {
  const {
    maxSize = 100 * 1024 * 1024, // 100MB
    maxDuration = 300, // 5 minutes
    allowedFormats = ['mp4', 'webm', 'mov', 'avi'],
  } = options;

  // Check file size
  if (buffer.length > maxSize) {
    return {
      valid: false,
      error: `Video size exceeds ${maxSize / 1024 / 1024}MB limit`,
    };
  }

  // Create temp file for validation
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'video-validate-'));
  const tempPath = path.join(tempDir, 'video');

  try {
    await fs.writeFile(tempPath, buffer);
    const metadata = await getVideoMetadata(tempPath);

    // Validate duration
    if (metadata.duration > maxDuration) {
      return {
        valid: false,
        error: `Video duration exceeds ${maxDuration} seconds limit`,
      };
    }

    // Validate format
    if (!allowedFormats.some(format => metadata.format.includes(format))) {
      return {
        valid: false,
        error: `Video format not allowed. Supported: ${allowedFormats.join(', ')}`,
      };
    }

    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      error: 'Invalid video file',
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

/**
 * Alternative: Use Cloudflare Stream API for video processing
 * This is recommended for production as it handles all the heavy lifting
 */
export async function uploadToCloudflareStream(
  videoBuffer: Buffer,
  metadata?: Record<string, string>
): Promise<{
  uid: string;
  playbackUrl: string;
  thumbnailUrl: string;
}> {
  const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID!;
  const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN!;

  const formData = new FormData();
  formData.append('file', new Blob([videoBuffer]));
  
  if (metadata) {
    formData.append('meta', JSON.stringify(metadata));
  }

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CLOUDFLARE_API_TOKEN}`,
      },
      body: formData,
    }
  );

  const data = await response.json();

  if (!data.success) {
    throw new Error('Failed to upload to Cloudflare Stream');
  }

  return {
    uid: data.result.uid,
    playbackUrl: data.result.playback.hls,
    thumbnailUrl: data.result.thumbnail,
  };
}
