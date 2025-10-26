import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _: NextRequest,
  context: { params: Promise<{ publicKey: string }> }
) {
  const { publicKey } = await context.params;
  const widget = await prisma.widget.findUnique({ where: { publicKey } });
  if (!widget) return NextResponse.json({ error: 'Invalid widget' }, { status: 404 });

  const testimonials = await prisma.testimonial.findMany({
    where: { projectId: widget.projectId, status: 'APPROVED' },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  return NextResponse.json(testimonials);
}