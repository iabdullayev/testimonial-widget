// lib/storage.ts
// S3/R2 Storage Client for handling uploads

import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

// Initialize S3/R2 client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'auto',
  endpoint: process.env.S3_ENDPOINT, // For Cloudflare R2
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME!;
const CDN_URL = process.env.CDN_URL; // Optional CDN URL

export interface UploadOptions {
  folder?: string;
  contentType?: string;
  metadata?: Record<string, string>;
  makePublic?: boolean;
}

/**
 * Generate a unique file key
 */
function generateFileKey(fileName: string, folder?: string): string {
  const ext = fileName.split('.').pop();
  const hash = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  const key = `${hash}-${timestamp}.${ext}`;
  
  return folder ? `${folder}/${key}` : key;
}

/**
 * Upload file to S3/R2
 */
export async function uploadFile(
  file: Buffer | Uint8Array,
  fileName: string,
  options: UploadOptions = {}
): Promise<{ key: string; url: string; size: number }> {
  const key = generateFileKey(fileName, options.folder);
  
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    Body: file,
    ContentType: options.contentType,
    Metadata: options.metadata,
    ...(options.makePublic && { ACL: 'public-read' }),
  });

  await s3Client.send(command);

  const url = CDN_URL 
    ? `${CDN_URL}/${key}`
    : `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

  return {
    key,
    url,
    size: file.length,
  };
}

/**
 * Generate presigned URL for direct upload
 */
export async function generatePresignedUploadUrl(
  fileName: string,
  contentType: string,
  folder?: string,
  expiresIn: number = 3600
): Promise<{ uploadUrl: string; key: string; publicUrl: string }> {
  const key = generateFileKey(fileName, folder);
  
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn });
  
  const publicUrl = CDN_URL 
    ? `${CDN_URL}/${key}`
    : `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

  return {
    uploadUrl,
    key,
    publicUrl,
  };
}

/**
 * Delete file from S3/R2
 */
export async function deleteFile(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  await s3Client.send(command);
}

/**
 * Generate presigned URL for viewing/downloading
 */
export async function generatePresignedViewUrl(
  key: string,
  expiresIn: number = 3600
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: key,
  });

  return await getSignedUrl(s3Client, command, { expiresIn });
}

/**
 * Get public URL for a file
 */
export function getPublicUrl(key: string): string {
  if (CDN_URL) {
    return `${CDN_URL}/${key}`;
  }
  
  return `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}

/**
 * Upload multiple files
 */
export async function uploadMultipleFiles(
  files: Array<{ buffer: Buffer; fileName: string; contentType: string }>,
  folder?: string
): Promise<Array<{ key: string; url: string; size: number }>> {
  const uploads = files.map(file =>
    uploadFile(file.buffer, file.fileName, {
      folder,
      contentType: file.contentType,
      makePublic: true,
    })
  );

  return await Promise.all(uploads);
}
