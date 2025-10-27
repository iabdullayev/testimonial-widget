// app/api/upload/image/route.ts
// API endpoint for image uploads

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';
import { optimizeImage, validateImage } from '@/lib/image-optimizer';
import { prisma } from '@/lib/prisma';

export const config = {
  api: {
    bodyParser: false,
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

    // Validate image
    const validation = await validateImage(buffer, {
      maxSize: 10 * 1024 * 1024, // 10MB
      allowedFormats: ['jpeg', 'jpg', 'png', 'webp'],
      minWidth: 100,
      minHeight: 100,
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // Optimize image
    const optimized = await optimizeImage(buffer, {
      maxWidth: 1920,
      maxHeight: 1080,
      quality: 85,
      format: 'webp',
      generateThumbnail: true,
      thumbnailSize: 200,
    });

    // Upload main image
    const mainUpload = await uploadFile(
      optimized.buffer,
      file.name,
      {
        folder: `projects/${projectId}/images`,
        contentType: 'image/webp',
        makePublic: true,
      }
    );

    // Upload thumbnail
    let thumbnailUpload;
    if (optimized.thumbnail) {
      thumbnailUpload = await uploadFile(
        optimized.thumbnail.buffer,
        `thumb_${file.name}`,
        {
          folder: `projects/${projectId}/thumbnails`,
          contentType: 'image/webp',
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
        s3Key: mainUpload.key,
        s3Url: mainUpload.url,
        status: 'COMPLETED',
        mediaType: 'IMAGE',
        originalSize: buffer.length,
        compressedSize: optimized.size,
        compressionRate: ((buffer.length - optimized.size) / buffer.length) * 100,
        thumbnailUrl: thumbnailUpload?.url,
        width: optimized.width,
        height: optimized.height,
        processedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: mediaUpload.id,
        url: mainUpload.url,
        thumbnailUrl: thumbnailUpload?.url,
        width: optimized.width,
        height: optimized.height,
        size: optimized.size,
        originalSize: buffer.length,
        compressionRate: mediaUpload.compressionRate,
      },
    });
  } catch (error) {
    console.error('Image upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}

// Public upload endpoint for testimonial forms (no auth required)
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

    const validation = await validateImage(buffer, {
      maxSize: 5 * 1024 * 1024, // 5MB for public uploads
    });

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // Optimize
    const optimized = await optimizeImage(buffer, {
      maxWidth: 1200,
      quality: 80,
    });

    // Upload
    const upload = await uploadFile(
      optimized.buffer,
      file.name,
      {
        folder: `projects/${project.id}/testimonials`,
        contentType: 'image/webp',
        makePublic: true,
      }
    );

    // Save to database
    await prisma.mediaUpload.create({
      data: {
        fileName: file.name,
        fileSize: buffer.length,
        mimeType: file.type,
        s3Key: upload.key,
        s3Url: upload.url,
        status: 'COMPLETED',
        mediaType: 'IMAGE',
        compressedSize: optimized.size,
        width: optimized.width,
        height: optimized.height,
        processedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      url: upload.url,
    });
  } catch (error) {
    console.error('Public image upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}
