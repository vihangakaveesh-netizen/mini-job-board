import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { comparePassword, hashPassword, signToken } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rateLimit';
import { validateLogin, validateSignup } from '@/lib/validation';

async function ensureDemoData() {
  const employerEmail = 'employer@demo.jobboard.dev';
  const candidateEmail = 'candidate@demo.jobboard.dev';

  let employer = await prisma.user.findUnique({ where: { email: employerEmail } });
  if (!employer) {
    employer = await prisma.user.create({
      data: {
        name: 'Demo Telco Hiring Team',
        email: employerEmail,
        password: await hashPassword('DemoPass123!'),
        role: 'EMPLOYER',
      },
    });
  }

  let candidate = await prisma.user.findUnique({ where: { email: candidateEmail } });
  if (!candidate) {
    candidate = await prisma.user.create({
      data: {
        name: 'Demo Candidate',
        email: candidateEmail,
        password: await hashPassword('DemoPass123!'),
        role: 'CANDIDATE',
      },
    });
  }

  const jobCount = await prisma.job.count();
  if (jobCount === 0) {
    await prisma.job.createMany({
      data: [
        {
          title: 'DevOps & Release Engineer',
          company: 'Virtusa Cloud Ops',
          location: 'Colombo, Sri Lanka (Hybrid)',
          jobType: 'Full-Time',
          salary: '$2,200 - $3,000 / mo',
          skills: ['Docker', 'GitHub Actions', 'Kubernetes', 'Linux', 'AWS'],
          description:
            'Manage GitHub Actions CI/CD pipelines, Dockerized microservices, release readiness validation, and KTLO incident response.',
          userId: employer.id,
          postedBy: employer.email,
        },
        {
          title: 'ITSM & Application Support Analyst',
          company: 'Lanka Telco Systems',
          location: 'Remote',
          jobType: 'Remote',
          salary: '$1,800 - $2,400 / mo',
          skills: ['Jira', 'Postman', 'SoapUI', 'SQL', 'REST APIs'],
          description:
            'Own Change Request (CR) delivery, Jira Service Management queues, REST/SOAP endpoint validation with Postman & SoapUI, and root-cause analysis.',
          userId: employer.id,
          postedBy: employer.email,
        },
        {
          title: 'Full-Stack TypeScript Engineer',
          company: 'Bevolv Mobility',
          location: 'Colombo, Sri Lanka',
          jobType: 'Full-Time',
          salary: '$2,000 - $2,800 / mo',
          skills: ['TypeScript', 'Next.js', 'Node.js', 'PostgreSQL', 'Docker'],
          description:
            'Build Next.js, Node.js, and PostgreSQL integrations for EV charging infrastructure and real-time telemetry dashboards.',
          userId: employer.id,
          postedBy: employer.email,
        },
      ],
    });
  }

  return { employer, candidate };
}

export async function POST(req: Request) {
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const rl = checkRateLimit(`auth:${clientIp}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many authentication requests. Please retry shortly.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const type = typeof body.type === 'string' ? body.type : '';

  if (type === 'signup') {
    const parsed = validateSignup(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { name, email, password, role } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 });
    }

    const hashed = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, password: hashed, role },
    });

    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    return NextResponse.json(
      {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      },
      { status: 201 },
    );
  }

  if (type === 'login') {
    const parsed = validateLogin(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    return NextResponse.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  }

  if (type === 'demo') {
    const demoRole = body.demoRole === 'EMPLOYER' ? 'EMPLOYER' : 'CANDIDATE';
    const { employer, candidate } = await ensureDemoData();
    const chosen = demoRole === 'EMPLOYER' ? employer : candidate;
    const token = signToken({
      id: chosen.id,
      email: chosen.email,
      name: chosen.name,
      role: chosen.role,
    });
    return NextResponse.json({
      token,
      user: { id: chosen.id, name: chosen.name, email: chosen.email, role: chosen.role },
    });
  }

  return NextResponse.json({ error: 'Invalid request type' }, { status: 400 });
}
