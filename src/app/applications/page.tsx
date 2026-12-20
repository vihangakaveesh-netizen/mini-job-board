'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import { readSavedJobs, toggleSavedJob, type SavedJob } from '@/lib/savedJobs';

type CandidateApplication = {
  id: number;
  coverNote: string | null;
  status: 'APPLIED' | 'REVIEWING' | 'INTERVIEW' | 'OFFERED' | 'REJECTED';
  createdAt: string;
  job: {
    id: number;
    title: string;
    company: string;
    location: string;
    jobType: string;
    salary: string | null;
  };
};

const STATUS_STYLE: Record<CandidateApplication['status'], string> = {
  APPLIED: 'bg-slate-100 text-slate-800',
  REVIEWING: 'bg-amber-100 text-amber-800',
  INTERVIEW: 'bg-sky-100 text-sky-800',
  OFFERED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<CandidateApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'applications' | 'saved'>('applications');
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const router = useRouter();

  useEffect(() => {
    setSavedJobs(readSavedJobs());
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    fetch('/api/applications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          router.push('/auth/login');
          return;
        }
        if (res.ok) {
          setApplications((await res.json()) as CandidateApplication[]);
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto p-6 space-y-4">
        <h1 className="text-2xl font-bold">My Applications &amp; Saved Jobs</h1>

        <div className="flex gap-2" role="tablist" aria-label="Candidate workspace">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'applications'}
            onClick={() => setTab('applications')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
              tab === 'applications'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Applications ({applications.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'saved'}
            onClick={() => setTab('saved')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
              tab === 'saved'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Saved Jobs ({savedJobs.length})
          </button>
        </div>

        {tab === 'saved' ? (
          savedJobs.length === 0 ? (
            <div className="border rounded-xl p-6 text-slate-600">
              No saved jobs yet. Use the ☆ Save button on the{' '}
              <Link href="/" className="underline">
                job listings
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-3">
              {savedJobs.map((job) => (
                <div
                  key={job.id}
                  className="border rounded-xl p-4 bg-white flex flex-wrap justify-between items-center gap-4"
                >
                  <div>
                    <h2 className="font-semibold text-lg">{job.title}</h2>
                    <p className="text-sm text-slate-600">
                      {job.company} · {job.location} · {job.jobType}
                      {job.salary ? ` · ${job.salary}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link href="/" className="text-sm text-sky-700 underline">
                      Browse &amp; apply
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSavedJobs(toggleSavedJob(job))}
                      className="text-sm text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : loading ? (
          <p className="text-slate-500">Loading applications...</p>
        ) : applications.length === 0 ? (
          <div className="border rounded-xl p-6 text-slate-600">
            You haven&apos;t applied to any jobs yet. Browse open roles on the home page!
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((app) => (
              <div
                key={app.id}
                className="border rounded-xl p-4 bg-white flex flex-wrap justify-between items-center gap-4"
              >
                <div>
                  <h2 className="font-semibold text-lg">{app.job.title}</h2>
                  <p className="text-sm text-slate-600">
                    {app.job.company} · {app.job.location} · {app.job.jobType}
                  </p>
                  {app.coverNote ? (
                    <p className="text-sm text-slate-700 mt-1 italic">“{app.coverNote}”</p>
                  ) : null}
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_STYLE[app.status]}`}>
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
