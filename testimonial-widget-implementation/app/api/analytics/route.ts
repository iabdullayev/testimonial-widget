// app/api/analytics/route.ts
// Analytics data API endpoints

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAnalytics, getAnalyticsSummary, aggregateDailyAnalytics } from '@/lib/analytics';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const projectId = searchParams.get('projectId');
    const type = searchParams.get('type') || 'summary';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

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

    // Handle different analytics types
    switch (type) {
      case 'summary': {
        const summary = await getAnalyticsSummary(projectId);
        return NextResponse.json({ success: true, data: summary });
      }

      case 'range': {
        if (!startDate || !endDate) {
          return NextResponse.json(
            { error: 'Start date and end date are required' },
            { status: 400 }
          );
        }

        const analytics = await getAnalytics(
          projectId,
          new Date(startDate),
          new Date(endDate)
        );

        return NextResponse.json({ success: true, data: analytics });
      }

      case 'realtime': {
        // Get today's data
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayAnalytics = await prisma.analytics.findUnique({
          where: {
            projectId_date: {
              projectId,
              date: today,
            },
          },
        });

        // Get recent events (last hour)
        const oneHourAgo = new Date();
        oneHourAgo.setHours(oneHourAgo.getHours() - 1);

        const widgets = await prisma.widget.findMany({
          where: { projectId },
          select: { id: true },
        });

        const recentEvents = await prisma.widgetEvent.count({
          where: {
            widgetId: { in: widgets.map(w => w.id) },
            timestamp: { gte: oneHourAgo },
          },
        });

        return NextResponse.json({
          success: true,
          data: {
            today: todayAnalytics,
            recentEvents,
          },
        });
      }

      default:
        return NextResponse.json(
          { error: 'Invalid analytics type' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Analytics API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}

// Trigger manual analytics aggregation
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { projectId, date } = await req.json();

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

    const targetDate = date ? new Date(date) : new Date();
    await aggregateDailyAnalytics(projectId, targetDate);

    return NextResponse.json({
      success: true,
      message: 'Analytics aggregated successfully',
    });
  } catch (error) {
    console.error('Analytics aggregation error:', error);
    return NextResponse.json(
      { error: 'Failed to aggregate analytics' },
      { status: 500 }
    );
  }
}
