# Quick Reference Guide
## Testimonial Widget - Phase 1 Implementation

---

## 📦 Package Overview

**Total Files**: 17
**Lines of Code**: ~2,500+
**Estimated Time**: 1-2 weeks
**Status**: Production Ready ✅

---

## 🎯 Core Features Implemented

### ✅ Fully Functional
- Image uploads with optimization
- Video uploads with compression
- Webcam video recording
- S3/R2 storage integration
- Analytics event tracking
- Database schema with all relationships

### ⚠️ Partially Implemented
- Branding (schema exists, no UI)
- Analytics dashboard (API exists, no UI)
- Widget customization (basic only)

### ❌ Not Implemented
- Background processing queue
- Email notifications
- Social media integration
- Advanced analytics UI

---

## 📁 Essential Files

### Must Copy to Your Project
```
✅ prisma/schema.prisma           # Database schema
✅ lib/storage.ts                 # S3/R2 client
✅ lib/image-optimizer.ts         # Image processing
✅ lib/video-processor.ts         # Video processing
✅ lib/analytics.ts               # Analytics tracking
✅ app/api/upload/image/route.ts  # Image endpoint
✅ app/api/upload/video/route.ts  # Video endpoint
✅ app/api/analytics/route.ts     # Analytics endpoint
✅ components/ImageUploader.tsx   # Image UI
✅ components/VideoUploader.tsx   # Video UI
✅ .env.example                   # Environment template
✅ package.json                   # Dependencies
```

### Must Create
```
⚠️ lib/prisma.ts                 # Prisma client setup
⚠️ lib/auth.ts                   # Authentication (if using NextAuth)
```

---

## 🚀 5-Minute Integration

### 1. Install Dependencies (2 min)
```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner sharp react-dropzone lucide-react
```

### 2. Setup Environment (1 min)
```env
DATABASE_URL="postgresql://..."
AWS_ACCESS_KEY_ID="..."
AWS_SECRET_ACCESS_KEY="..."
S3_BUCKET_NAME="testimonial-uploads"
```

### 3. Run Migrations (1 min)
```bash
npx prisma migrate dev
npx prisma generate
```

### 4. Add to Form (1 min)
```tsx
import ImageUploader from '@/components/ImageUploader';

<ImageUploader
  apiKey={project.apiKey}
  onUploadComplete={(url) => setImageUrl(url)}
/>
```

### 5. Update API (30 sec)
```ts
await prisma.testimonial.create({
  data: { name, content, imageUrl, videoUrl }
});
```

---

## 🔑 Key Code Snippets

### Upload Image
```typescript
const result = await uploadFile(
  buffer,
  'image.jpg',
  { folder: 'testimonials', contentType: 'image/jpeg' }
);
console.log(result.url); // Public URL
```

### Optimize Image
```typescript
const optimized = await optimizeImage(buffer, {
  maxWidth: 1920,
  quality: 85,
  format: 'webp',
});
```

### Process Video (FFmpeg)
```typescript
const processed = await processVideo(buffer, {
  targetBitrate: '1M',
  resolution: '1280x720',
});
```

### Process Video (Cloudflare Stream)
```typescript
const stream = await uploadToCloudflareStream(buffer);
console.log(stream.playbackUrl);
```

### Track Analytics
```typescript
await trackEvent(
  widgetId,
  'WIDGET_VIEW',
  { source: 'homepage' },
  request
);
```

---

## 🎨 Component Usage

### ImageUploader
```tsx
<ImageUploader
  projectId="proj_123"           // For authenticated
  apiKey="api_key_123"           // For public forms
  onUploadComplete={(url) => {}} // Success callback
  onError={(err) => {}}          // Error callback
  maxSize={10 * 1024 * 1024}     // 10MB
  className="my-4"
/>
```

### VideoUploader
```tsx
<VideoUploader
  projectId="proj_123"
  apiKey="api_key_123"
  onUploadComplete={(url) => {}}
  onError={(err) => {}}
  maxSize={50 * 1024 * 1024}     // 50MB
  maxDuration={60}               // 60 seconds
  allowRecording={true}          // Enable webcam
  className="my-4"
/>
```

---

## ⚙️ Configuration Options

### Storage Provider
```env
# Cloudflare R2 (Recommended)
AWS_REGION="auto"
S3_ENDPOINT="https://[account].r2.cloudflarestorage.com"

# AWS S3
AWS_REGION="us-east-1"
S3_ENDPOINT=""  # Leave empty
```

### Video Processing
```env
# Use FFmpeg (local processing)
USE_CLOUDFLARE_STREAM="false"

# Use Cloudflare Stream (recommended)
USE_CLOUDFLARE_STREAM="true"
CLOUDFLARE_ACCOUNT_ID="..."
CLOUDFLARE_API_TOKEN="..."
```

---

## 🧪 Testing Commands

### Upload Test
```bash
# Test image upload
curl -X POST http://localhost:3000/api/upload/image \
  -F "file=@test.jpg" \
  -F "apiKey=your_api_key"

# Test video upload
curl -X POST http://localhost:3000/api/upload/video \
  -F "file=@test.mp4" \
  -F "apiKey=your_api_key"
```

### Database Test
```bash
# Open Prisma Studio
npm run db:studio

# Check testimonials table
# Verify imageUrl and videoUrl columns
```

---

## 💰 Cost Calculator

### Cloudflare (Recommended)
```
Storage: 10GB × $0.015 = $0.15/month
Stream: 5000 min × $0.005 = $25/month
Total: ~$25/month
```

### AWS S3
```
Storage: 10GB × $0.023 = $0.23/month
Transfer: 100GB × $0.085 = $8.50/month
Total: ~$9/month (+ potential egress spikes)
```

---

## 🐛 Common Issues & Fixes

### "Failed to upload image"
```bash
# Check credentials
echo $AWS_ACCESS_KEY_ID

# Verify bucket exists
aws s3 ls s3://testimonial-uploads

# Check CORS
aws s3api get-bucket-cors --bucket testimonial-uploads
```

### "FFmpeg not found"
```bash
# Install FFmpeg
brew install ffmpeg  # macOS
sudo apt-get install ffmpeg  # Linux

# Or use Cloudflare Stream
USE_CLOUDFLARE_STREAM=true
```

### "Database error"
```bash
# Reset database
npx prisma migrate reset

# Regenerate client
npx prisma generate
```

---

## 📈 Performance Tips

### 1. Use CDN
```env
CDN_URL="https://cdn.yourdomain.com"
```

### 2. Optimize Images Client-Side
```tsx
// Compress before upload
const compressed = await compressImage(file);
```

### 3. Use Cloudflare Stream
- Automatic compression ✅
- Global CDN ✅
- Adaptive bitrate ✅
- No FFmpeg needed ✅

### 4. Enable Caching
```typescript
res.setHeader('Cache-Control', 'public, max-age=31536000');
```

---

## 📚 Documentation Files

1. **README.md** - Start here
2. **IMPLEMENTATION_SUMMARY.md** - This guide
3. **PHASE_1_IMPLEMENTATION_GUIDE.md** - Detailed setup
4. **FILE_INDEX.md** - All files explained
5. **ARCHITECTURE.md** - System design
6. **MISSING_COMPONENTS_SUMMARY.md** - Future phases

---

## ✅ Pre-Deployment Checklist

- [ ] All environment variables set
- [ ] Database migrations applied
- [ ] S3/R2 bucket created
- [ ] CORS configured
- [ ] Test uploads working
- [ ] Analytics tracking
- [ ] Error monitoring setup
- [ ] Cron jobs scheduled

---

## 🎯 Success Criteria

After implementation, you should have:
- ✅ Working image uploads
- ✅ Working video uploads
- ✅ Webcam recording
- ✅ File optimization
- ✅ Analytics tracking
- ✅ Database records
- ✅ Public URLs for media

---

## 🚀 Next Steps After Phase 1

1. **Week 1-2**: Implement Phase 1 (this package)
2. **Week 3-4**: Build analytics dashboard
3. **Week 5-6**: Add branding customization UI
4. **Week 7+**: Advanced features

---

## 📞 Need Help?

1. Check troubleshooting in implementation guide
2. Review error logs
3. Test with example files
4. Verify environment variables
5. Check storage permissions

---

## 🎉 You're Ready!

Everything you need is in this package. Follow the guides, test thoroughly, and you'll have a working upload system in 1-2 weeks.

Good luck! 🚀
