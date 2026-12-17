import { parseSkills } from './matching';

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = new Set(['EMPLOYER', 'CANDIDATE'] as const);
const VALID_APP_STATUSES = new Set([
  'APPLIED',
  'REVIEWING',
  'INTERVIEW',
  'OFFERED',
  'REJECTED',
] as const);

export type UserRoleInput = 'EMPLOYER' | 'CANDIDATE';
export type ApplicationStatusInput =
  | 'APPLIED'
  | 'REVIEWING'
  | 'INTERVIEW'
  | 'OFFERED'
  | 'REJECTED';

function asString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

export function validateSignup(body: Record<string, unknown>): ValidationResult<{
  name: string;
  email: string;
  password: string;
  role: UserRoleInput;
}> {
  const name = asString(body.name);
  const email = asString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const rawRole = asString(body.role || 'CANDIDATE').toUpperCase();

  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: 'Name must be between 2 and 80 characters.' };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (!VALID_ROLES.has(rawRole as UserRoleInput)) {
    return { ok: false, error: 'Role must be EMPLOYER or CANDIDATE.' };
  }

  return {
    ok: true,
    data: { name, email, password, role: rawRole as UserRoleInput },
  };
}

export function validateLogin(body: Record<string, unknown>): ValidationResult<{
  email: string;
  password: string;
}> {
  const email = asString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_RE.test(email) || !password) {
    return { ok: false, error: 'Email and password are required.' };
  }

  return { ok: true, data: { email, password } };
}

export function validateJobCreate(body: Record<string, unknown>): ValidationResult<{
  title: string;
  company: string;
  location: string;
  jobType: string;
  salary: string | null;
  skills: string[];
  description: string;
}> {
  const title = asString(body.title);
  const company = asString(body.company);
  const location = asString(body.location);
  const jobType = asString(body.jobType);
  const salary = asString(body.salary) || null;
  const skills = parseSkills(body.skills);
  const description = asString(body.description);

  if (title.length < 2 || title.length > 140) {
    return { ok: false, error: 'Job title must be between 2 and 140 characters.' };
  }
  if (!company || !location || !jobType) {
    return { ok: false, error: 'Company, location, and jobType are required.' };
  }
  if (description.length < 10) {
    return { ok: false, error: 'Description must be at least 10 characters.' };
  }

  return {
    ok: true,
    data: { title, company, location, jobType, salary, skills, description },
  };
}

export function validateJobUpdate(body: Record<string, unknown>): ValidationResult<{
  id: number;
  title?: string;
  company?: string;
  location?: string;
  jobType?: string;
  salary?: string | null;
  description?: string;
  isOpen?: boolean;
}> {
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: 'Valid numeric job id is required.' };
  }

  const update: {
    id: number;
    title?: string;
    company?: string;
    location?: string;
    jobType?: string;
    salary?: string | null;
    skills?: string[];
    description?: string;
    isOpen?: boolean;
  } = { id };

  if (body.title !== undefined) update.title = asString(body.title);
  if (body.company !== undefined) update.company = asString(body.company);
  if (body.location !== undefined) update.location = asString(body.location);
  if (body.jobType !== undefined) update.jobType = asString(body.jobType);
  if (body.salary !== undefined) update.salary = asString(body.salary) || null;
  if (body.skills !== undefined) update.skills = parseSkills(body.skills);
  if (body.description !== undefined) update.description = asString(body.description);
  if (typeof body.isOpen === 'boolean') update.isOpen = body.isOpen;

  return { ok: true, data: update };
}

export function validateApplicationCreate(body: Record<string, unknown>): ValidationResult<{
  jobId: number;
  coverNote: string | null;
}> {
  const jobId = Number(body.jobId);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    return { ok: false, error: 'Valid numeric jobId is required.' };
  }
  const coverNote = asString(body.coverNote) || null;
  if (coverNote && coverNote.length > 2000) {
    return { ok: false, error: 'Cover note cannot exceed 2000 characters.' };
  }
  return { ok: true, data: { jobId, coverNote } };
}

export function validateApplicationStatusUpdate(body: Record<string, unknown>): ValidationResult<{
  id: number;
  status: ApplicationStatusInput;
}> {
  const id = Number(body.id);
  const status = asString(body.status).toUpperCase();
  if (!Number.isInteger(id) || id <= 0) {
    return { ok: false, error: 'Valid numeric application id is required.' };
  }
  if (!VALID_APP_STATUSES.has(status as ApplicationStatusInput)) {
    return { ok: false, error: 'Invalid application status.' };
  }
  return { ok: true, data: { id, status: status as ApplicationStatusInput } };
}
