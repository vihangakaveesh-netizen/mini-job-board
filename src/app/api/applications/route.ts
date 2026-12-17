import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import {
  validateApplicationCreate,
  validateApplicationStatusUpdate,
} from '@/lib/validation';

export async function GET(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const jobIdParam = searchParams.get('jobId');

  if (user.role === 'CANDIDATE') {
    const applications = await prisma.application.findMany({
      where: { candidateId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            company: true,
            location: true,
            jobType: true,
            salary: true,
          },
        },
      },
    });
    return NextResponse.json(applications);
  }

  const whereClause: { job: { userId: number }; jobId?: number } = {
    job: { userId: user.id },
  };
  if (jobIdParam) {
    const parsedId = Number(jobIdParam);
    if (Number.isInteger(parsedId) && parsedId > 0) {
      whereClause.jobId = parsedId;
    }
  }

  const applications = await prisma.application.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    include: {
      candidate: {
        select: { id: true, name: true, email: true },
      },
      job: {
        select: { id: true, title: true, company: true },
      },
    },
  });
  return NextResponse.json(applications);
}

export async function POST(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'CANDIDATE') {
    return NextResponse.json({ error: 'Only candidates can apply to jobs' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = validateApplicationCreate(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const job = await prisma.job.findUnique({ where: { id: parsed.data.jobId } });
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  if (!job.isOpen) {
    return NextResponse.json({ error: 'This job is no longer accepting applications' }, { status: 400 });
  }

  const existing = await prisma.application.findUnique({
    where: {
      jobId_candidateId: {
        jobId: parsed.data.jobId,
        candidateId: user.id,
      },
    },
  });
  if (existing) {
    return NextResponse.json({ error: 'You have already applied to this job' }, { status: 409 });
  }

  const application = await prisma.application.create({
    data: {
      jobId: parsed.data.jobId,
      candidateId: user.id,
      coverNote: parsed.data.coverNote,
    },
    include: {
      job: {
        select: { id: true, title: true, company: true },
      },
    },
  });

  return NextResponse.json(application, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'EMPLOYER') {
    return NextResponse.json(
      { error: 'Only employers can update application statuses' },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = validateApplicationStatusUpdate(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const existing = await prisma.application.findUnique({
    where: { id: parsed.data.id },
    include: { job: { select: { userId: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }
  if (existing.job.userId !== user.id) {
    return NextResponse.json(
      { error: 'Forbidden: you do not own this job posting' },
      { status: 403 },
    );
  }

  const updated = await prisma.application.update({
    where: { id: parsed.data.id },
    data: { status: parsed.data.status },
  });
  return NextResponse.json(updated);
}
