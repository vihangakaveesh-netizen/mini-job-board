'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '../../components/Navbar';

type Job = {
  id: number;
  title: string;
  company: string;
  location: string;
  jobType: string;
  salary: string | null;
  description: string;
  isOpen: boolean;
  createdAt: string;
  _count?: { applications: number };
};

const PIPELINE_STAGES = ['APPLIED', 'REVIEWING', 'INTERVIEW', 'OFFERED', 'REJECTED'] as const;

const STAGE_STYLES: Record<(typeof PIPELINE_STAGES)[number], string> = {
  APPLIED: 'bg-slate-100 text-slate-700',
  REVIEWING: 'bg-amber-100 text-amber-800',
  INTERVIEW: 'bg-sky-100 text-sky-800',
  OFFERED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
};

type ApplicationItem = {
  id: number;
  jobId: number;
  coverNote: string | null;
  status: 'APPLIED' | 'REVIEWING' | 'INTERVIEW' | 'OFFERED' | 'REJECTED';
  createdAt: string;
  candidate: { id: number; name: string; email: string };
  job: { id: number; title: string; company: string };
};

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    jobType: 'Full-Time',
    salary: '',
    skills: '',
    description: '',
  });
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const router = useRouter();

  const loadWorkspace = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    const [jobsRes, appsRes] = await Promise.all([
      fetch('/api/jobs?mine=true', { headers: { Authorization: `Bearer ${token}` } }),
      fetch('/api/applications', { headers: { Authorization: `Bearer ${token}` } }),
    ]);

    if (jobsRes.status === 401) {
      router.push('/auth/login');
      return;
    }

    if (jobsRes.ok) {
      setJobs((await jobsRes.json()) as Job[]);
    }
    if (appsRes.ok) {
      setApplications((await appsRes.json()) as ApplicationItem[]);
    }
  }, [router]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleCreateJob = async (e: FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return;

    setBanner(null);
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(form),
    });

    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      setBanner({ type: 'ok', text: 'Job posted successfully.' });
      setForm({
        title: '',
        company: '',
        location: '',
        jobType: 'Full-Time',
        salary: '',
        skills: '',
        description: '',
      });
      void loadWorkspace();
    } else {
      setBanner({ type: 'err', text: data.error || 'Failed to create job.' });
    }
  };

  const toggleJobOpen = async (job: Job) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const res = await fetch('/api/jobs', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id: job.id, isOpen: !job.isOpen }),
    });
    if (res.ok) {
      void loadWorkspace();
    }
  };

  const deleteJob = async (id: number) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const res = await fetch('/api/jobs', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setJobs((prev) => prev.filter((job) => job.id !== id));
      setApplications((prev) => prev.filter((app) => app.jobId !== id));
      setBanner({ type: 'ok', text: 'Job deleted.' });
    }
  };

  const updateApplicationStatus = async (
    id: number,
    status: ApplicationItem['status'],
  ) => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }
    const previous = applications.find((a) => a.id === id);
    if (!previous || previous.status === status) return;

    // Optimistic update so the pipeline reflects the change immediately.
    setBanner(null);
    setUpdatingId(id);
    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));

    try {
      const res = await fetch('/api/applications', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setBanner({ type: 'ok', text: `Application moved to ${status}.` });
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setApplications((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: previous.status } : a)),
        );
        setBanner({ type: 'err', text: data.error || 'Failed to update application status.' });
      }
    } catch {
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: previous.status } : a)),
      );
      setBanner({ type: 'err', text: 'Network error while updating application status.' });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }
    setBanner(null);
    try {
      const res = await fetch('/api/applications/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setBanner({ type: 'err', text: data.error || 'Failed to export CSV.' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'applicants-report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setBanner({ type: 'err', text: 'Network error while exporting CSV.' });
    }
  };

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto p-6 space-y-8">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">Employer Dashboard</h1>
            <p className="text-slate-600 text-sm">
              Post roles, manage open listings, and advance candidates through hiring stages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="border border-slate-300 hover:bg-slate-50 px-3 py-2 rounded-lg text-sm font-medium"
          >
            Export Applicants CSV (Power BI)
          </button>
        </div>

        {banner ? (
          <div
            className={`p-3 rounded-lg border text-sm ${
              banner.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {banner.text}
          </div>
        ) : null}

        <section className="border rounded-xl p-5 bg-white shadow-sm">
          <h2 className="text-lg font-semibold mb-3">Post a New Job</h2>
          <form onSubmit={handleCreateJob} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              className="p-2 border rounded-lg"
              placeholder="Job Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <input
              className="p-2 border rounded-lg"
              placeholder="Company"
              required
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
            <input
              className="p-2 border rounded-lg"
              placeholder="Location"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <select
              className="p-2 border rounded-lg bg-white"
              value={form.jobType}
              onChange={(e) => setForm({ ...form, jobType: e.target.value })}
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
            </select>
            <input
              className="p-2 border rounded-lg"
              placeholder="Salary Range (optional, e.g. $2,000 - $2,800 / mo)"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: e.target.value })}
            />
            <input
              className="p-2 border rounded-lg"
              placeholder="Skills (comma-separated, e.g. Docker, TypeScript, AWS)"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
            />
            <textarea
              className="p-2 border rounded-lg md:col-span-2"
              rows={3}
              placeholder="Role Description (min 10 chars)"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <button
              type="submit"
              className="bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-lg font-medium md:w-fit"
            >
              Publish Job
            </button>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Your Job Postings ({jobs.length})</h2>
          {jobs.map((job) => (
            <div key={job.id} className="border rounded-xl p-4 bg-white flex flex-wrap justify-between gap-4">
              <div>
                <h3 className="font-semibold text-lg">{job.title}</h3>
                <p className="text-sm text-slate-600">
                  {job.company} · {job.location} · {job.jobType}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {job._count?.applications ?? 0} applications · {job.isOpen ? 'Open' : 'Closed'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void toggleJobOpen(job)}
                  className="border px-3 py-1.5 rounded-lg text-sm"
                >
                  {job.isOpen ? 'Close' : 'Reopen'}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteJob(job.id)}
                  className="text-rose-600 hover:underline text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Incoming Applications ({applications.length})</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {PIPELINE_STAGES.map((stage) => (
              <span key={stage} className={`px-2.5 py-1 rounded-full font-medium ${STAGE_STYLES[stage]}`}>
                {stage}: {applications.filter((a) => a.status === stage).length}
              </span>
            ))}
          </div>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-500">No applications received yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="border rounded-xl p-4 bg-white flex flex-wrap justify-between items-center gap-4"
                >
                  <div>
                    <div className="font-semibold">
                      {app.candidate.name}{' '}
                      <span className="text-sm font-normal text-slate-500">
                        ({app.candidate.email})
                      </span>
                    </div>
                    <div className="text-sm text-slate-600">
                      Applied for <strong>{app.job.title}</strong>
                    </div>
                    {app.coverNote ? (
                      <p className="text-sm text-slate-700 mt-1 italic">“{app.coverNote}”</p>
                    ) : null}
                  </div>
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label={`Pipeline stage for ${app.candidate.name}`}
                  >
                    {PIPELINE_STAGES.map((stage) => {
                      const active = app.status === stage;
                      return (
                        <button
                          key={stage}
                          type="button"
                          disabled={updatingId === app.id}
                          aria-pressed={active}
                          onClick={() => void updateApplicationStatus(app.id, stage)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium border disabled:opacity-60 ${
                            active
                              ? `${STAGE_STYLES[stage]} border-current`
                              : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {stage}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
