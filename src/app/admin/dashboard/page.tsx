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
    if (!token) return;
    const res = await fetch('/api/applications', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status } : a)),
      );
      setBanner({ type: 'ok', text: `Application status updated to ${status}.` });
    }
  };

  const handleExportCsv = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const res = await fetch('/api/applications/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'applicants-report.csv';
    a.click();
    URL.revokeObjectURL(url);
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
                  <select
                    className="p-2 border rounded-lg bg-white text-sm"
                    value={app.status}
                    onChange={(e) =>
                      void updateApplicationStatus(
                        app.id,
                        e.target.value as ApplicationItem['status'],
                      )
                    }
                  >
                    <option value="APPLIED">APPLIED</option>
                    <option value="REVIEWING">REVIEWING</option>
                    <option value="INTERVIEW">INTERVIEW</option>
                    <option value="OFFERED">OFFERED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
