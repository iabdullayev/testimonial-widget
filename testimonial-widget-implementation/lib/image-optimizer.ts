// lib/image-optimizer.ts
// Image processing and optimization utilities

import sharp from 'sharp';

export interface ImageOptimizationOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
  generateThumbnail?: boolean;
  thumbnailSize?: number;
}

export interface OptimizedImage {
  buffer: Buffer;
  width: number;
  height: number;
  size: number;
  format: string;
  thumbnail?: {
    buffer: Buffer;
    size: number;
  };
}

/**
 * Optimize and resize image
 */
export async function optimizeImage(
  inputBuffer: Buffer,
  options: ImageOptimizationOptions = {}
): Promise<OptimizedImage> {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 80,
    format = 'webp',
    generateThumbnail = true,
    thumbnailSize = 200,
  } = options;

  // Get image metadata
  const metadata = await sharp(inputBuffer).metadata();

  // Resize and optimize main image
  let transformer = sharp(inputBuffer)
    .resize(maxWidth, maxHeight, {
      fit: 'inside',
      withoutEnlargement: true,
    });

  // Apply format conversion
  switch (format) {
    case 'webp':
      transformer = transformer.webp({ quality });
      break;
    case 'jpeg':
      transformer = transformer.jpeg({ quality, progressive: true });
      break;
    case 'png':
      transformer = transformer.png({ quality, compressionLevel: 9 });
      break;
  }

  const optimizedBuffer = await transformer.toBuffer();
  const optimizedMetadata = await sharp(optimizedBuffer).metadata();

  const result: OptimizedImage = {
    buffer: optimizedBuffer,
    width: optimizedMetadata.width!,
    height: optimizedMetadata.height!,
    size: optimizedBuffer.length,
    format: optimizedMetadata.format!,
  };

  // Generate thumbnail if requested
  if (generateThumbnail) {
    const thumbnailBuffer = await sharp(inputBuffer)
      .resize(thumbnailSize, thumbnailSize, {
        fit: 'cover',
        position: 'center',
      })
      .webp({ quality: 70 })
      .toBuffer();

    result.thumbnail = {
      buffer: thumbnailBuffer,
      size: thumbnailBuffer.length,
    };
  }

  return result;
}

/**
 * Generate multiple responsive sizes
 */
export async function generateResponsiveSizes(
  inputBuffer: Buffer,
  sizes: number[] = [640, 750, 828, 1080, 1200, 1920]
): Promise<Array<{ width: number; buffer: Buffer; size: number }>> {
  const results = await Promise.all(
    sizes.map(async (width) => {
      const buffer = await sharp(inputBuffer)
        .resize(width, null, {
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer();

      return {
        width,
        buffer,
        size: buffer.length,
      };
    })
  );

  return results;
}

/**
 * Extract dominant colors from image
 */
export async function extractDominantColors(
  inputBuffer: Buffer,
  count: number = 5
): Promise<string[]> {
  const { dominant } = await sharp(inputBuffer)
    .resize(100, 100, { fit: 'cover' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  // This is a simplified version - you might want to use a proper color extraction library
  // For production, consider using libraries like 'node-vibrant' or 'colorthief'
  
  return [`#${Math.floor(Math.random()*16777215).toString(16)}`]; // Placeholder
}

/**
 * Validate image
 */
export async function validateImage(
  buffer: Buffer,
  options: {
    maxSize?: number; // in bytes
    allowedFormats?: string[];
    minWidth?: number;
    minHeight?: number;
  } = {}
): Promise<{ valid: boolean; error?: string; metadata?: sharp.Metadata }> {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB default
    allowedFormats = ['jpeg', 'jpg', 'png', 'webp', 'gif'],
    minWidth = 100,
    minHeight = 100,
  } = options;

  try {
    // Check file size
    if (buffer.length > maxSize) {
      return {
        valid: false,
        error: `Image size exceeds ${maxSize / 1024 / 1024}MB limit`,
      };
    }

    // Get metadata
    const metadata = await sharp(buffer).metadata();

    // Check format
    if (metadata.format && !allowedFormats.includes(metadata.format)) {
      return {
        valid: false,
        error: `Image format ${metadata.format} is not allowed`,
      };
    }

    // Check dimensions
    if (metadata.width && metadata.width < minWidth) {
      return {
        valid: false,
        error: `Image width must be at least ${minWidth}px`,
      };
    }

    if (metadata.height && metadata.height < minHeight) {
      return {
        valid: false,
        error: `Image height must be at least ${minHeight}px`,
      };
    }

    return {
      valid: true,
      metadata,
    };
  } catch (error) {
    return {
      valid: false,
      error: 'Invalid image file',
    };
  }
}

/**
 * Create circular avatar from image
 */
export async function createCircularAvatar(
  inputBuffer: Buffer,
  size: number = 200
): Promise<Buffer> {
  const circleBuffer = Buffer.from(
    `<svg><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" /></svg>`
  );

  return await sharp(inputBuffer)
    .resize(size, size, { fit: 'cover' })
    .composite([
      {
        input: circleBuffer,
        blend: 'dest-in',
      },
    ])
    .png()
    .toBuffer();
}
