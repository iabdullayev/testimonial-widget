# Phase 1 Implementation Guide: Core Upload Functionality
## Testimonial Widget MVP - Complete Setup Instructions

---

## Overview

This guide covers **Phase 1** implementation: setting up core upload functionality including S3/R2 storage, image uploads, and basic video uploads. This phase is critical for enabling media testimonials.

**Estimated Timeline:** 1-2 weeks  
**Prerequisites:** Next.js 14+, PostgreSQL, AWS/Cloudflare account

---

## Table of Contents

1. [Environment Setup](#1-environment-setup)
2. [Database Migration](#2-database-migration)
3. [Storage Configuration](#3-storage-configuration)
4. [Dependencies Installation](#4-dependencies-installation)
5. [Implementation Steps](#5-implementation-steps)
6. [Testing](#6-testing)
7. [Deployment Checklist](#7-deployment-checklist)
8. [Troubleshooting](#8-troubleshooting)

---

## 1. Environment Setup

### Required Environment Variables

Create or update your `.env` file with the following variables:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/testimonial_widget"

# NextAuth (if using)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# AWS S3 / Cloudflare R2 Configuration
AWS_REGION="us-east-1"  # or "auto" for R2
AWS_ACCESS_KEY_ID="your-access-key"
AWS_SECRET_ACCESS_KEY="your-secret-key"
S3_ENDPOINT="https://your-account-id.r2.cloudflarestorage.com"  # For R2, omit for AWS S3
S3_BUCKET_NAME="testimonial-uploads"
CDN_URL="https://cdn.yourdomain.com"  # Optional CDN URL

# Cloudflare Stream (Optional - Recommended for production)
USE_CLOUDFLARE_STREAM="false"
CLOUDFLARE_ACCOUNT_ID="your-account-id"
CLOUDFLARE_API_TOKEN="your-api-token"

# Upload Limits
MAX_IMAGE_SIZE_MB="10"
MAX_VIDEO_SIZE_MB="100"
MAX_VIDEO_DURATION_SECONDS="120"
```

### Choosing Between AWS S3 and Cloudflare R2

**Cloudflare R2** (Recommended):
- ✅ Zero egress fees
- ✅ S3-compatible API
- ✅ Better pricing for high traffic
- ✅ Cloudflare Stream integration

**AWS S3**:
- ✅ More mature ecosystem
- ✅ Better documentation
- ⚠️ Egress fees can be high

### Setting Up Cloudflare R2

1. Go to Cloudflare Dashboard → R2
2. Create a new bucket: `testimonial-uploads`
3. Generate API tokens with read/write access
4. Update environment variables

```bash
# R2-specific config
AWS_REGION="auto"
S3_ENDPOINT="https://[ACCOUNT_ID].r2.cloudflarestorage.com"
S3_BUCKET_NAME="testimonial-uploads"
```

### Setting Up Cloudflare Stream (Optional but Recommended)

Cloudflare Stream handles video processing, compression, and delivery automatically:

1. Enable Cloudflare Stream in your dashboard
2. Get your Account ID and create an API token
3. Set environment variables:

```env
USE_CLOUDFLARE_STREAM="true"
CLOUDFLARE_ACCOUNT_ID="your-account-id"
CLOUDFLARE_API_TOKEN="your-api-token"
```

**Benefits:**
- Automatic video compression
- Adaptive bitrate streaming
- Automatic thumbnail generation
- No FFmpeg installation needed
- Global CDN delivery

---

## 2. Database Migration

### Step 1: Copy the Schema

Copy the provided `schema.prisma` file to your `prisma/` directory.

### Step 2: Generate Migration

```bash
npx prisma migrate dev --name add_media_upload_analytics
```

### Step 3: Generate Prisma Client

```bash
npx prisma generate
```

### Step 4: Verify Database

```bash
npx prisma studio
```

This opens a GUI to verify your database schema is correct.

---

## 3. Storage Configuration

### Option A: Cloudflare R2 Setup (Recommended)

```bash
# Install Wrangler CLI
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Create R2 bucket
wrangler r2 bucket create testimonial-uploads

# Create API token
# Dashboard → API Tokens → Create Token → R2 Read & Write
```

### Option B: AWS S3 Setup

```bash
# Install AWS CLI
brew install awscli  # macOS
# or
sudo apt-get install awscli  # Linux

# Configure AWS
aws configure

# Create S3 bucket
aws s3 mb s3://testimonial-uploads --region us-east-1

# Set bucket policy for public read (optional)
aws s3api put-bucket-policy --bucket testimonial-uploads --policy file://bucket-policy.json
```

**bucket-policy.json:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicRead",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::testimonial-uploads/*"
    }
  ]
}
```

### CORS Configuration

Both S3 and R2 need CORS configuration for browser uploads:

```json
[
  {
    "AllowedOrigins": ["https://yourdomain.com", "http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

Apply CORS:

```bash
# For R2
wrangler r2 bucket cors set testimonial-uploads --cors-config cors.json

# For S3
aws s3api put-bucket-cors --bucket testimonial-uploads --cors-configuration file://cors.json
```

---

## 4. Dependencies Installation

### Install Required Packages

```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
npm install sharp  # Image processing
npm install react-dropzone  # File upload UI
npm install lucide-react  # Icons

# Optional: If using local video processing
# Note: Requires FFmpeg to be installed on server
```

### Install FFmpeg (For Local Video Processing)

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

**Docker:**
```dockerfile
FROM node:18-alpine
RUN apk add --no-cache ffmpeg
```

**Note:** If using Cloudflare Stream, FFmpeg is NOT required.

---

## 5. Implementation Steps

### Step 1: Copy Library Files

Copy all files from the implementation package to your project:

```
lib/
├── storage.ts              # S3/R2 client
├── image-optimizer.ts      # Image processing
├── video-processor.ts      # Video processing
└── analytics.ts            # Analytics tracking

app/api/
├── upload/
│   ├── image/route.ts     # Image upload endpoint
│   └── video/route.ts     # Video upload endpoint
└── analytics/route.ts     # Analytics endpoint

components/
├── ImageUploader.tsx      # Image upload component
└── VideoUploader.tsx      # Video upload component

prisma/
└── schema.prisma          # Database schema
```

### Step 2: Configure Prisma

Create `lib/prisma.ts` if not exists:

```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

### Step 3: Update Collection Form

Update your `public/collect.ts` or testimonial form component:

```typescript
import ImageUploader from '@/components/ImageUploader';
import VideoUploader from '@/components/VideoUploader';

// Inside your form component
const [imageUrl, setImageUrl] = useState<string>('');
const [videoUrl, setVideoUrl] = useState<string>('');

<ImageUploader
  apiKey={projectApiKey}
  onUploadComplete={(url) => setImageUrl(url)}
  onError={(error) => toast.error(error)}
  maxSize={5 * 1024 * 1024} // 5MB
/>

<VideoUploader
  apiKey={projectApiKey}
  onUploadComplete={(url) => setVideoUrl(url)}
  onError={(error) => toast.error(error)}
  maxSize={50 * 1024 * 1024} // 50MB
  maxDuration={60} // 60 seconds
  allowRecording={true}
/>
```

### Step 4: Update Testimonial Submission

Update your testimonial submission API to handle media:

```typescript
// app/api/testimonials/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const { name, email, content, rating, imageUrl, videoUrl, apiKey } = await req.json();

  // Verify API key
  const project = await prisma.project.findFirst({
    where: { apiKey },
  });

  if (!project) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
  }

  // Create testimonial with media
  const testimonial = await prisma.testimonial.create({
    data: {
      projectId: project.id,
      name,
      email,
      content,
      rating,
      imageUrl,
      videoUrl,
      status: 'PENDING',
    },
  });

  return NextResponse.json({ success: true, data: testimonial });
}
```

### Step 5: Set Up Analytics Cron Job

Create a cron job to aggregate analytics daily:

```typescript
// app/api/cron/aggregate-analytics/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { aggregateDailyAnalytics } from '@/lib/analytics';

export async function GET(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get all projects
    const projects = await prisma.project.findMany({
      select: { id: true },
    });

    // Aggregate analytics for yesterday
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    await Promise.all(
      projects.map((project) => aggregateDailyAnalytics(project.id, yesterday))
    );

    return NextResponse.json({
      success: true,
      message: `Aggregated analytics for ${projects.length} projects`,
    });
  } catch (error) {
    console.error('Analytics aggregation error:', error);
    return NextResponse.json({ error: 'Aggregation failed' }, { status: 500 });
  }
}
```

Set up Vercel Cron (in `vercel.json`):

```json
{
  "crons": [
    {
      "path": "/api/cron/aggregate-analytics",
      "schedule": "0 1 * * *"
    }
  ]
}
```

---

## 6. Testing

### Unit Tests

Create test files for critical functions:

```typescript
// __tests__/storage.test.ts
import { uploadFile, deleteFile } from '@/lib/storage';

describe('Storage', () => {
  it('should upload a file', async () => {
    const buffer = Buffer.from('test content');
    const result = await uploadFile(buffer, 'test.txt');
    
    expect(result.url).toBeDefined();
    expect(result.key).toBeDefined();
    
    // Cleanup
    await deleteFile(result.key);
  });
});
```

### Integration Tests

Test the complete upload flow:

```bash
# Test image upload
curl -X POST http://localhost:3000/api/upload/image \
  -F "file=@test-image.jpg" \
  -F "apiKey=your-test-api-key"

# Test video upload
curl -X POST http://localhost:3000/api/upload/video \
  -F "file=@test-video.mp4" \
  -F "apiKey=your-test-api-key"
```

### Manual Testing Checklist

- [ ] Upload image < 10MB
- [ ] Upload image > 10MB (should fail)
- [ ] Upload video < 100MB
- [ ] Upload video > 100MB (should fail)
- [ ] Record video using webcam
- [ ] Verify image compression
- [ ] Verify video compression (if using FFmpeg)
- [ ] Check thumbnails are generated
- [ ] Verify files are accessible via URL
- [ ] Test analytics tracking
- [ ] Test testimonial submission with media

---

## 7. Deployment Checklist

### Pre-Deployment

- [ ] All environment variables set in production
- [ ] Database migrations applied
- [ ] S3/R2 bucket created and configured
- [ ] CORS configured correctly
- [ ] CDN configured (if using)
- [ ] Cron jobs scheduled
- [ ] Error monitoring set up (Sentry, etc.)

### Post-Deployment

- [ ] Test uploads in production
- [ ] Monitor storage usage
- [ ] Check CloudWatch/R2 logs
- [ ] Verify analytics are aggregating
- [ ] Test from different browsers
- [ ] Test on mobile devices

### Monitoring

Set up monitoring for:
- Upload success/failure rates
- Storage costs
- Bandwidth usage
- Processing times
- Error rates

---

## 8. Troubleshooting

### Common Issues

**Issue: "Failed to upload image"**
- Check AWS credentials
- Verify bucket exists
- Check CORS configuration
- Check file size limits

**Issue: "FFmpeg not found"**
- Install FFmpeg on server
- Or enable Cloudflare Stream
- Check PATH environment variable

**Issue: "Slow video uploads"**
- Increase Next.js body size limit
- Consider presigned URLs for direct upload
- Use Cloudflare Stream

**Issue: "Out of memory during processing"**
- Process videos in chunks
- Use streaming APIs
- Increase server memory
- Use external processing (Cloudflare Stream)

### Debug Mode

Enable detailed logging:

```typescript
// lib/storage.ts
console.log('Upload config:', {
  bucket: BUCKET_NAME,
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.AWS_REGION,
});
```

### Performance Optimization

1. **Use presigned URLs for large files**
2. **Enable CDN caching**
3. **Compress images before upload (client-side)**
4. **Use WebP format**
5. **Implement upload retry logic**

---

## Next Steps

After completing Phase 1, proceed to:

**Phase 2: Media Processing**
- Advanced compression
- Multiple formats
- Responsive images
- Video transcoding

**Phase 3: Branding & Polish**
- Custom branding UI
- Widget customization
- Analytics dashboard
- Email notifications

---

## Support & Resources

- [Cloudflare R2 Docs](https://developers.cloudflare.com/r2/)
- [AWS S3 Docs](https://docs.aws.amazon.com/s3/)
- [Cloudflare Stream Docs](https://developers.cloudflare.com/stream/)
- [Sharp Documentation](https://sharp.pixelplumbing.com/)
- [FFmpeg Documentation](https://ffmpeg.org/documentation.html)

---

## Estimated Costs (Monthly)

### Cloudflare R2 + Stream
- Storage: $0.015/GB
- Stream: $5/1000 minutes delivered
- Zero egress fees
- **Example:** 10GB storage + 5000 min/month = ~$25

### AWS S3 + CloudFront
- Storage: $0.023/GB
- Data transfer: $0.085/GB (first 10TB)
- **Example:** 10GB + 100GB transfer = ~$8.73

Choose based on your expected traffic and video usage.
