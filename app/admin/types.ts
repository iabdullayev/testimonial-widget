import { PrismaClient } from '@prisma/client';

export type TestimonialStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Project {
  id: string;
  name: string;
}

export interface TestimonialWithProject {
  id: string;
  projectId: string;
  authorName: string;
  authorEmail: string | null;
  roleOrCompany: string | null;
  rating: number | null;
  text: string | null;
  videoUrl: string | null;
  imageUrl: string | null;
  source: string;
  status: TestimonialStatus;
  consent: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  project: Project;
}

declare global {
  // allow global `prisma` type for singleton usage
  var prisma: PrismaClient;
}