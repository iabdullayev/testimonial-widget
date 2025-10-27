// app/api/upload/video/route.ts
// API endpoint for video uploads

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';
import { processVideo, validateVideo, uploadToCloudflareStream } from '@/lib/video-processor';
import { prisma } from '@/lib/prisma';

const USE_CLOUDFLARE_STREAM = process.env.USE_CLOUDFLARE_STREAM === 'true';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '100mb',
    },
  },
};

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse form data
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const projectId = formData.get('projectId') as string;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        userId: session.user.id,
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate video
    const validation = await validateVideo(buffer, {
      maxSize: 100 * 1024 * 1024, // 100MB
      maxDuration: 120, // 2 minutes
      allowedFormats: ['mp4', 'webm', 'mov'],
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // Option 1: Use Cloudflare Stream (Recommended)
    if (USE_CLOUDFLARE_STREAM) {
      const streamData = await uploadToCloudflareStream(buffer, {
        projectId,
        userId: session.user.id,
        fileName: file.name,
      });

      const mediaUpload = await prisma.mediaUpload.create({
        data: {
          fileName: file.name,
          fileSize: buffer.length,
          mimeType: file.type,
          s3Key: streamData.uid,
          s3Url: streamData.playbackUrl,
          status: 'COMPLETED',
          mediaType: 'VIDEO',
          thumbnailUrl: streamData.thumbnailUrl,
          processedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        data: {
          id: mediaUpload.id,
          url: streamData.playbackUrl,
          thumbnailUrl: streamData.thumbnailUrl,
          provider: 'cloudflare-stream',
        },
      });
    }

    // Option 2: Process locally with FFmpeg
    const processed = await processVideo(buffer, {
      maxDuration: 120,
      targetBitrate: '1M',
      resolution: '1280x720',
      format: 'mp4',
      generateThumbnail: true,
    });

    // Upload processed video
    const videoUpload = await uploadFile(
      processed.buffer,
      file.name,
      {
        folder: `projects/${projectId}/videos`,
        contentType: 'video/mp4',
        makePublic: true,
      }
    );

    // Upload thumbnail
    let thumbnailUpload;
    if (processed.thumbnail) {
      thumbnailUpload = await uploadFile(
        processed.thumbnail,
        `thumb_${file.name}.jpg`,
        {
          folder: `projects/${projectId}/thumbnails`,
          contentType: 'image/jpeg',
          makePublic: true,
        }
      );
    }

    // Save to database
    const mediaUpload = await prisma.mediaUpload.create({
      data: {
        fileName: file.name,
        fileSize: buffer.length,
        mimeType: file.type,
        s3Key: videoUpload.key,
        s3Url: videoUpload.url,
        status: 'COMPLETED',
        mediaType: 'VIDEO',
        originalSize: buffer.length,
        compressedSize: processed.size,
        compressionRate: processed.compressionRate,
        thumbnailUrl: thumbnailUpload?.url,
        width: processed.width,
        height: processed.height,
        duration: processed.duration,
        processedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: mediaUpload.id,
        url: videoUpload.url,
        thumbnailUrl: thumbnailUpload?.url,
        width: processed.width,
        height: processed.height,
        duration: processed.duration,
        size: processed.size,
        originalSize: buffer.length,
        compressionRate: processed.compressionRate,
      },
    });
  } catch (error) {
    console.error('Video upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}

// Public upload endpoint for testimonial forms
export async function PUT(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const apiKey = formData.get('apiKey') as string;

    if (!file || !apiKey) {
      return NextResponse.json(
        { error: 'File and API key are required' },
        { status: 400 }
      );
    }

    // Verify API key
    const project = await prisma.project.findFirst({
      where: { apiKey },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Invalid API key' },
        { status: 401 }
      );
    }

    // Convert and validate
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validation = await validateVideo(buffer, {
      maxSize: 50 * 1024 * 1024, // 50MB for public uploads
      maxDuration: 60, // 1 minute for public
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // Use Cloudflare Stream for public uploads (recommended)
    if (USE_CLOUDFLARE_STREAM) {
      const streamData = await uploadToCloudflareStream(buffer, {
        projectId: project.id,
        fileName: file.name,
      });

      await prisma.mediaUpload.create({
        data: {
          fileName: file.name,
          fileSize: buffer.length,
          mimeType: file.type,
          s3Key: streamData.uid,
          s3Url: streamData.playbackUrl,
          status: 'COMPLETED',
          mediaType: 'VIDEO',
          thumbnailUrl: streamData.thumbnailUrl,
          processedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        url: streamData.playbackUrl,
        thumbnailUrl: streamData.thumbnailUrl,
      });
    }

    // Fallback to local processing
    const processed = await processVideo(buffer, {
      maxDuration: 60,
      targetBitrate: '800k',
      resolution: '1280x720',
    });

    const upload = await uploadFile(
      processed.buffer,
      file.name,
      {
        folder: `projects/${project.id}/testimonials`,
        contentType: 'video/mp4',
        makePublic: true,
      }
    );

    await prisma.mediaUpload.create({
      data: {
        fileName: file.name,
        fileSize: buffer.length,
        mimeType: file.type,
        s3Key: upload.key,
        s3Url: upload.url,
        status: 'COMPLETED',
        mediaType: 'VIDEO',
        compressedSize: processed.size,
        duration: processed.duration,
        processedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      url: upload.url,
    });
  } catch (error) {
    console.error('Public video upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}
