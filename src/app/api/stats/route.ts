import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const [totalJobs, openJobs, totalApplications, jobsByTypeRaw, funnelRaw] =
      await Promise.all([
        prisma.job.count(),
        prisma.job.count({ where: { isOpen: true } }),
        prisma.application.count(),
        prisma.job.groupBy({
          by: ['jobType'],
          _count: { _all: true },
        }),
        prisma.application.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
      ]);

    return NextResponse.json({
      totalJobs,
      openJobs,
      totalApplications,
      jobsByType: jobsByTypeRaw.map((r) => ({
        jobType: r.jobType,
        count: r._count._all,
      })),
      applicationFunnel: funnelRaw.map((r) => ({
        status: r.status,
        count: r._count._all,
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Failed to load marketplace stats' }, { status: 500 });
  }
}
