export type SavedJob = {
  id: number;
  title: string;
  company: string;
  location: string;
  jobType: string;
  salary: string | null;
};

export const SAVED_JOBS_KEY = 'savedJobs';

function isSavedJob(value: unknown): value is SavedJob {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'number' &&
    typeof v.title === 'string' &&
    typeof v.company === 'string' &&
    typeof v.location === 'string' &&
    typeof v.jobType === 'string' &&
    (typeof v.salary === 'string' || v.salary === null)
  );
}

/** Reads bookmarked jobs from localStorage. Safe to call only in the browser. */
export function readSavedJobs(): SavedJob[] {
  try {
    const raw = localStorage.getItem(SAVED_JOBS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSavedJob) : [];
  } catch {
    return [];
  }
}

export function writeSavedJobs(jobs: SavedJob[]): void {
  try {
    localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(jobs));
  } catch {
    // Storage may be full or disabled; bookmarks are best-effort.
  }
}

/** Adds the job if absent, removes it if present. Returns the updated list. */
export function toggleSavedJob(job: SavedJob): SavedJob[] {
  const current = readSavedJobs();
  const next = current.some((j) => j.id === job.id)
    ? current.filter((j) => j.id !== job.id)
    : [
        ...current,
        {
          id: job.id,
          title: job.title,
          company: job.company,
          location: job.location,
          jobType: job.jobType,
          salary: job.salary,
        },
      ];
  writeSavedJobs(next);
  return next;
}
