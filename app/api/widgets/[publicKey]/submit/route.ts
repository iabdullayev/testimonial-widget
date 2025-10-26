import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ publicKey: string }> }
) {
  const { publicKey } = await context.params;
  const widget = await prisma.widget.findUnique({ where: { publicKey } });
  if (!widget) return NextResponse.json({ error: 'Invalid widget' }, { status: 404 });

  const { authorName, text } = await req.json();
  const testimonial = await prisma.testimonial.create({
    data: { 
      projectId: widget.projectId,
      authorName,
      text,
      source: 'WIDGET',
      status: 'PENDING',
      consent: true 
    },
  });

  return NextResponse.json({ ok: true, id: testimonial.id });
}