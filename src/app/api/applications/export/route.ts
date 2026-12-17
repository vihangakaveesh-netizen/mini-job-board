import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

function csvEscape(val: string | number | null | undefined): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  const user = getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'EMPLOYER') {
    return NextResponse.json({ error: 'Only employers can export applicant reports' }, { status: 403 });
  }

  const applications = await prisma.application.findMany({
    where: { job: { userId: user.id } },
    orderBy: { createdAt: 'desc' },
    include: {
      candidate: { select: { name: true, email: true } },
      job: { select: { title: true, company: true } },
    },
  });

  const header = 'application_id,job_title,company,candidate_name,candidate_email,status,applied_at';
  const rows = applications.map((a) =>
    [
      a.id,
      csvEscape(a.job.title),
      csvEscape(a.job.company),
      csvEscape(a.candidate.name),
      csvEscape(a.candidate.email),
      a.status,
      a.createdAt.toISOString(),
    ].join(','),
  );

  return new NextResponse([header, ...rows].join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="applicants-report.csv"',
    },
  });
}
