# System Architecture Diagram

## Testimonial Widget - Upload & Analytics System

```mermaid
graph TB
    subgraph "Client Side"
        A[User Browser] --> B[Testimonial Form]
        B --> C[ImageUploader Component]
        B --> D[VideoUploader Component]
        D --> E[Webcam Recording]
    end

    subgraph "API Layer"
        C --> F[POST /api/upload/image]
        D --> G[POST /api/upload/video]
        E --> G
        B --> H[POST /api/testimonials]
        I[Admin Dashboard] --> J[GET /api/analytics]
    end

    subgraph "Processing Layer"
        F --> K[Image Optimizer]
        K --> L[Sharp Processing]
        L --> M[WebP Conversion]
        M --> N[Thumbnail Generation]
        
        G --> O[Video Processor]
        O --> P{Processing Method}
        P -->|Local| Q[FFmpeg Processing]
        P -->|Cloud| R[Cloudflare Stream]
        Q --> S[Compression]
        R --> S
        S --> T[Thumbnail Generation]
    end

    subgraph "Storage Layer"
        N --> U[Storage Client]
        T --> U
        U --> V{Storage Provider}
        V -->|Option 1| W[Cloudflare R2]
        V -->|Option 2| X[AWS S3]
        W --> Y[CDN Distribution]
        X --> Y
    end

    subgraph "Database Layer"
        H --> Z[Prisma ORM]
        F --> Z
        G --> Z
        Z --> AA[(PostgreSQL)]
        AA --> AB[Testimonials]
        AA --> AC[MediaUpload]
        AA --> AD[Analytics]
        AA --> AE[WidgetEvent]
    end

    subgraph "Analytics System"
        B --> AF[Track Event]
        AF --> AE
        AG[Cron Job] --> AH[Aggregate Analytics]
        AE --> AH
        AH --> AD
        J --> AD
    end

    subgraph "Display Layer"
        AI[Widget Embed Script] --> AJ[display.js]
        AJ --> Y
        AJ --> AA
        AJ --> AK[Render Testimonials]
    end

    style A fill:#e1f5ff
    style B fill:#fff4e6
    style C fill:#e8f5e9
    style D fill:#e8f5e9
    style F fill:#fff3e0
    style G fill:#fff3e0
    style U fill:#f3e5f5
    style W fill:#e0f2f1
    style X fill:#e0f2f1
    style AA fill:#fce4ec
    style AH fill:#f1f8e9
```

## Data Flow

### 1. Image Upload Flow
```
User Upload → ImageUploader → /api/upload/image → Image Optimizer
→ Sharp Processing → WebP Conversion → S3/R2 Upload → Database Record
→ Return URL → Update Form
```

### 2. Video Upload Flow
```
User Upload/Record → VideoUploader → /api/upload/video → Video Processor
→ [FFmpeg OR Cloudflare Stream] → Compression → Thumbnail Gen
→ S3/R2 Upload → Database Record → Return URL → Update Form
```

### 3. Analytics Flow
```
Widget Event → Track Event → Save to WidgetEvent table
→ Daily Cron Job → Aggregate Analytics → Analytics Table
→ Dashboard Request → Fetch Aggregated Data → Display Charts
```

## Components Overview

### Frontend Components
- **ImageUploader**: Drag-and-drop image upload with preview
- **VideoUploader**: Video upload or webcam recording
- **Widget Embed**: Public-facing testimonial display

### Backend API
- **Upload Endpoints**: Handle file uploads and processing
- **Analytics Endpoint**: Serve aggregated analytics data
- **Testimonial Endpoint**: Create/update testimonials

### Processing Libraries
- **storage.ts**: S3/R2 client operations
- **image-optimizer.ts**: Image compression (Sharp)
- **video-processor.ts**: Video processing (FFmpeg/Stream)
- **analytics.ts**: Event tracking and aggregation

### Database Models
- **Testimonial**: Store testimonial data + media URLs
- **MediaUpload**: Track upload metadata and processing
- **Analytics**: Daily aggregated metrics
- **WidgetEvent**: Real-time event tracking
- **Widget**: Widget configuration
- **Project**: User projects with branding

## Technology Stack

### Core
- **Framework**: Next.js 14 (App Router)
- **Database**: PostgreSQL + Prisma ORM
- **Storage**: AWS S3 / Cloudflare R2
- **Authentication**: NextAuth.js

### Media Processing
- **Images**: Sharp
- **Videos**: FFmpeg (local) or Cloudflare Stream (cloud)
- **Thumbnails**: Automatic generation

### UI Components
- **Upload**: react-dropzone
- **Icons**: lucide-react
- **Styling**: Tailwind CSS

### Analytics
- **Tracking**: Custom event system
- **Aggregation**: Daily cron jobs
- **Visualization**: (Phase 3) Recharts/Chart.js

## Security Considerations

### Upload Security
- File type validation
- File size limits
- Virus scanning (recommended for production)
- Rate limiting per IP

### Storage Security
- Presigned URLs for temporary access
- Public/private file separation
- CORS configuration
- Access token rotation

### API Security
- Authentication required for admin endpoints
- API key validation for public endpoints
- Rate limiting
- Input sanitization

### Database Security
- Prepared statements (Prisma)
- Row-level security policies
- Encrypted connections
- Regular backups

## Scalability Considerations

### Horizontal Scaling
- Stateless API design
- CDN for media delivery
- Database connection pooling
- Background job queue

### Performance Optimization
- Image optimization (WebP)
- Video compression
- Lazy loading
- Caching strategies

### Cost Optimization
- Cloudflare R2 (no egress fees)
- Cloudflare Stream (auto-scaling)
- Image/video compression
- CDN caching
