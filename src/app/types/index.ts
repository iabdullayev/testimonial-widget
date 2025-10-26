// Common type definitions for the application
import { Prisma, PrismaClient } from '@prisma/client';

export type PrismaTransaction = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use'>;

export type Widget = {
  id: string;
  projectId: string;
  type: 'COLLECT' | 'DISPLAY';
  variant: 'FORM' | 'CAROUSEL' | 'GRID' | 'BADGE';
  config?: any;
  publicKey: string;
  createdAt: Date;
  updatedAt: Date;
};

export type Testimonial = {
  id: string;
  projectId: string;
  authorName: string;
  authorEmail?: string;
  roleOrCompany?: string;
  rating?: number;
  text?: string;
  videoUrl?: string;
  imageUrl?: string;
  source: 'MANUAL' | 'WIDGET' | 'GOOGLE' | 'FACEBOOK' | 'TRUSTPILOT';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  consent: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
};

export type Project = {
  id: string;
  userId: string;
  name: string;
  domain?: string;
  branding?: any;
  settings?: any;
  createdAt: Date;
  updatedAt: Date;
  widgets?: Widget[];
  testimonials?: Testimonial[];
};

export type User = {
  id: string;
  clerkId: string;
  email: string;
  name?: string;
  companyName?: string;
  planTier: 'FREE' | 'STARTER' | 'PRO';
  createdAt: Date;
  updatedAt: Date;
  projects?: Project[];
};