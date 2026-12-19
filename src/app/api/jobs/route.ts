import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@/generated/prisma';
import prisma from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { computeSkillMatch, parseSkills } from '@/lib/matching';
import { validateJobCreate, validateJobUpdate } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const q = (searchParams.get('q') || '').trim();
  const location = (searchParams.get('location') || '').trim();
  const jobType = (searchParams.get('jobType') || '').trim();
  const candidateSkills = parseSkills(searchParams.get('skills') || '');
  const mine = searchParams.get('mine') === 'true';
  const skip = Math.max(0, parseInt(searchParams.get('skip') || '0', 10) || 0);
  const take = Math.min(50, Math.max(1, parseInt(searchParams.get('take') || '20', 10) || 20));

  const where: Prisma.JobWhereInput = {};

  if (mine) {
    const user = getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    where.userId = user.id;
  }

  if (location) {
    where.location = { contains: location, mode: 'insensitive' };
  }

  if (jobType) {
    where.jobType = { equals: jobType, mode: 'insensitive' };
  }

  if (q) {
    // `has` on a String[] column is exact-match, so try common casings of the keyword.
    const titleCase = q.charAt(0).toUpperCase() + q.slice(1).toLowerCase();
    const skillVariants = Array.from(new Set([q, q.toLowerCase(), q.toUpperCase(), titleCase]));
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { company: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { skills: { hasSome: skillVariants } },
    ];
  }

  try {
    const jobs = await prisma.job.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        _count: {
          select: { applications: true },
        },
      },
    });
    if (candidateSkills.length > 0) {
      const enriched = jobs.map((job) => {
        const match = computeSkillMatch(candidateSkills, job.skills);
        return { ...job, matchScore: match.score, matchedSkills: match.matched };
      });
      return NextResponse.json(enriched);
    }
    return NextResponse.json(jobs);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'EMPLOYER') {
    return NextResponse.json({ error: 'Only employers can post jobs' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = validateJobCreate(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const job = await prisma.job.create({
    data: {
      ...parsed.data,
      userId: user.id,
      postedBy: user.email,
    },
    include: {
      _count: {
        select: { applications: true },
      },
    },
  });

  return NextResponse.json(job, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'EMPLOYER') {
    return NextResponse.json({ error: 'Only employers can update jobs' }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = validateJobUpdate(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const existing = await prisma.job.findUnique({ where: { id: parsed.data.id } });
  if (!existing) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  if (existing.userId !== user.id) {
    return NextResponse.json({ error: 'Forbidden: you do not own this job' }, { status: 403 });
  }

  const { id, ...fields } = parsed.data;
  const updated = await prisma.job.update({
    where: { id },
    data: fields,
    include: {
      _count: {
        select: { applications: true },
      },
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Valid numeric job id is required' }, { status: 400 });
  }

  const existing = await prisma.job.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  if (existing.userId !== user.id) {
    return NextResponse.json({ error: 'Forbidden: you do not own this job' }, { status: 403 });
  }

  const deleted = await prisma.job.delete({ where: { id } });
  return NextResponse.json(deleted);
}
