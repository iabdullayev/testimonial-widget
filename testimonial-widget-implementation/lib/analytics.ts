// lib/analytics.ts
// Analytics tracking and aggregation utilities

import { prisma } from './prisma';
import { EventType } from '@prisma/client';

/**
 * Track a widget event
 */
export async function trackEvent(
  widgetId: string,
  eventType: EventType,
  metadata?: Record<string, any>,
  request?: Request
) {
  const ipAddress = request?.headers.get('x-forwarded-for')?.split(',')[0] || 
                   request?.headers.get('x-real-ip') || 
                   'unknown';
  
  const userAgent = request?.headers.get('user-agent') || 'unknown';
  const referer = request?.headers.get('referer') || null;

  await prisma.widgetEvent.create({
    data: {
      widgetId,
      eventType,
      metadata,
      ipAddress,
      userAgent,
      referer,
    },
  });
}

/**
 * Aggregate daily analytics for a project
 */
export async function aggregateDailyAnalytics(projectId: string, date: Date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  // Get widget IDs for this project
  const widgets = await prisma.widget.findMany({
    where: { projectId },
    select: { id: true },
  });

  const widgetIds = widgets.map(w => w.id);

  // Count events
  const [
    widgetViews,
    widgetClicks,
    formViews,
    formSubmissions,
  ] = await Promise.all([
    prisma.widgetEvent.count({
      where: {
        widgetId: { in: widgetIds },
        eventType: 'WIDGET_VIEW',
        timestamp: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.widgetEvent.count({
      where: {
        widgetId: { in: widgetIds },
        eventType: 'WIDGET_CLICK',
        timestamp: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.widgetEvent.count({
      where: {
        widgetId: { in: widgetIds },
        eventType: 'FORM_VIEW',
        timestamp: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.widgetEvent.count({
      where: {
        widgetId: { in: widgetIds },
        eventType: 'FORM_SUBMIT',
        timestamp: { gte: startOfDay, lte: endOfDay },
      },
    }),
  ]);

  // Count testimonials by status
  const testimonialCounts = await prisma.testimonial.groupBy({
    by: ['status'],
    where: {
      projectId,
      createdAt: { gte: startOfDay, lte: endOfDay },
    },
    _count: true,
  });

  const approvedTestimonials = testimonialCounts.find(t => t.status === 'APPROVED')?._count || 0;
  const pendingTestimonials = testimonialCounts.find(t => t.status === 'PENDING')?._count || 0;
  const rejectedTestimonials = testimonialCounts.find(t => t.status === 'REJECTED')?._count || 0;
  const totalTestimonials = testimonialCounts.reduce((acc, t) => acc + t._count, 0);

  // Count media types
  const [videoTestimonials, imageTestimonials] = await Promise.all([
    prisma.testimonial.count({
      where: {
        projectId,
        videoUrl: { not: null },
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
    }),
    prisma.testimonial.count({
      where: {
        projectId,
        imageUrl: { not: null },
        videoUrl: null,
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
    }),
  ]);

  const textOnlyTestimonials = totalTestimonials - videoTestimonials - imageTestimonials;

  // Calculate rates
  const clickThroughRate = widgetViews > 0 ? (widgetClicks / widgetViews) * 100 : 0;
  const conversionRate = formViews > 0 ? (formSubmissions / formViews) * 100 : 0;

  // Upsert analytics record
  await prisma.analytics.upsert({
    where: {
      projectId_date: {
        projectId,
        date: startOfDay,
      },
    },
    update: {
      totalTestimonials,
      approvedTestimonials,
      pendingTestimonials,
      rejectedTestimonials,
      widgetViews,
      widgetClicks,
      formSubmissions,
      formViews,
      clickThroughRate,
      conversionRate,
      videoTestimonials,
      imageTestimonials,
      textOnlyTestimonials,
    },
    create: {
      projectId,
      date: startOfDay,
      totalTestimonials,
      approvedTestimonials,
      pendingTestimonials,
      rejectedTestimonials,
      widgetViews,
      widgetClicks,
      formSubmissions,
      formViews,
      clickThroughRate,
      conversionRate,
      videoTestimonials,
      imageTestimonials,
      textOnlyTestimonials,
    },
  });
}

/**
 * Get analytics for a date range
 */
export async function getAnalytics(
  projectId: string,
  startDate: Date,
  endDate: Date
) {
  return await prisma.analytics.findMany({
    where: {
      projectId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: {
      date: 'asc',
    },
  });
}

/**
 * Get analytics summary
 */
export async function getAnalyticsSummary(projectId: string) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const analytics = await prisma.analytics.findMany({
    where: {
      projectId,
      date: { gte: thirtyDaysAgo },
    },
  });

  const summary = analytics.reduce(
    (acc, day) => ({
      totalTestimonials: acc.totalTestimonials + day.totalTestimonials,
      approvedTestimonials: acc.approvedTestimonials + day.approvedTestimonials,
      pendingTestimonials: acc.pendingTestimonials + day.pendingTestimonials,
      widgetViews: acc.widgetViews + day.widgetViews,
      widgetClicks: acc.widgetClicks + day.widgetClicks,
      formSubmissions: acc.formSubmissions + day.formSubmissions,
      formViews: acc.formViews + day.formViews,
    }),
    {
      totalTestimonials: 0,
      approvedTestimonials: 0,
      pendingTestimonials: 0,
      widgetViews: 0,
      widgetClicks: 0,
      formSubmissions: 0,
      formViews: 0,
    }
  );

  // Calculate average rates
  const avgClickThroughRate = summary.widgetViews > 0 
    ? (summary.widgetClicks / summary.widgetViews) * 100 
    : 0;
  
  const avgConversionRate = summary.formViews > 0 
    ? (summary.formSubmissions / summary.formViews) * 100 
    : 0;

  return {
    ...summary,
    avgClickThroughRate,
    avgConversionRate,
    periodDays: 30,
  };
}

/**
 * Get top performing testimonials
 */
export async function getTopTestimonials(projectId: string, limit: number = 10) {
  // This would require tracking individual testimonial clicks
  // For now, return most recent approved testimonials
  return await prisma.testimonial.findMany({
    where: {
      projectId,
      status: 'APPROVED',
    },
    orderBy: {
      submittedAt: 'desc',
    },
    take: limit,
  });
}
