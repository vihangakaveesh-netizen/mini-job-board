'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from './components/Navbar';
import { readSavedJobs, toggleSavedJob } from '@/lib/savedJobs';

type JobItem = {
  id: number;
  title: string;
  company: string;
  location: string;
  jobType: string;
  salary: string | null;
  skills?: string[];
  matchScore?: number;
  matchedSkills?: string[];
  description: string;
  isOpen: boolean;
  createdAt: string;
  _count?: { applications: number };
};

type StoredUser = {
  id: number;
  name: string;
  email: string;
  role: 'EMPLOYER' | 'CANDIDATE';
};

export default function HomePage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [minMatch, setMinMatch] = useState(0);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [applyingJobId, setApplyingJobId] = useState<number | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);

  useEffect(() => {
    setSavedIds(readSavedJobs().map((j) => j.id));
  }, []);

  const handleToggleSave = (job: JobItem) => {
    const next = toggleSavedJob({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      jobType: job.jobType,
      salary: job.salary,
    });
    setSavedIds(next.map((j) => j.id));
  };

  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      try {
        setUser(JSON.parse(rawUser) as StoredUser);
      } catch {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      const params = new URLSearchParams({ skip: '0', take: '25' });
      if (q.trim()) params.set('q', q.trim());
      if (location.trim()) params.set('location', location.trim());
      if (jobType) params.set('jobType', jobType);
      if (skillsFilter.trim()) params.set('skills', skillsFilter.trim());

      try {
        const res = await fetch(`/api/jobs?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as JobItem[];
          setJobs(data);
        }
      } finally {
        setLoading(false);
      }
    };

    void fetchJobs();
  }, [q, location, jobType, skillsFilter]);

  const hasSkillsFilter = skillsFilter.trim().length > 0;
  const matchedJobs =
    hasSkillsFilter && minMatch > 0
      ? jobs.filter((job) => (job.matchScore ?? 0) >= minMatch)
      : jobs;
  const visibleJobs = savedOnly ? matchedJobs.filter((job) => savedIds.includes(job.id)) : matchedJobs;
  const filtersActive = Boolean(
    q.trim() || location.trim() || jobType || hasSkillsFilter || savedOnly,
  );

  const clearFilters = () => {
    setQ('');
    setLocation('');
    setJobType('');
    setSkillsFilter('');
    setMinMatch(0);
    setSavedOnly(false);
  };

  const handleApply = async (jobId: number) => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }
    setBanner(null);
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ jobId, coverNote }),
    });
    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      setBanner({ type: 'ok', text: 'Application submitted! Track it in My Applications.' });
      setApplyingJobId(null);
      setCoverNote('');
    } else {
      setBanner({ type: 'err', text: data.error || 'Could not submit application.' });
    }
  };

  return (
    <>
      <Navbar />

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="bg-slate-50 border rounded-xl p-6">
          <h1 className="text-3xl font-bold text-slate-900">Find Your Next Engineering Role</h1>
          <p className="text-slate-600 mt-1">
            Role-based job board with PostgreSQL search, applicant tracking, and automated API validation.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-4">
            <input
              type="text"
              className="p-2.5 border rounded-lg bg-white"
              placeholder="Search title, company, or skill..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <input
              type="text"
              className="p-2.5 border rounded-lg bg-white"
              placeholder="Location (e.g. Colombo, Remote)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <select
              className="p-2.5 border rounded-lg bg-white"
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
            >
              <option value="">All Job Types</option>
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
            </select>
            <input
              type="text"
              className="p-2.5 border rounded-lg bg-white"
              placeholder="Your skills (e.g. Docker, AWS)"
              value={skillsFilter}
              onChange={(e) => setSkillsFilter(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
            <label className="flex items-center gap-2 text-slate-700">
              <span>Min skill match: {minMatch}%</span>
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={minMatch}
                disabled={!hasSkillsFilter}
                onChange={(e) => setMinMatch(Number(e.target.value))}
                aria-label="Minimum skill match percentage"
              />
            </label>
            {!hasSkillsFilter ? (
              <span className="text-xs text-slate-500">Enter your skills to enable match filtering.</span>
            ) : null}
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={savedOnly}
                onChange={(e) => setSavedOnly(e.target.checked)}
              />
              <span>Saved jobs only ({savedIds.length})</span>
            </label>
            {filtersActive ? (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto border px-3 py-1 rounded-lg bg-white hover:bg-slate-50"
              >
                Clear filters
              </button>
            ) : null}
          </div>
          {!loading ? (
            <p className="text-xs text-slate-500 mt-2">
              {visibleJobs.length} {visibleJobs.length === 1 ? 'job' : 'jobs'} found
            </p>
          ) : null}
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

        {loading ? (
          <p className="text-slate-500">Loading job listings...</p>
        ) : visibleJobs.length === 0 ? (
          <div className="border rounded-xl p-6 text-center text-slate-600">
            No jobs match your filters. Sign in with a 1-click demo account on the Login page to seed sample jobs.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleJobs.map((job) => (
              <div key={job.id} className="border rounded-xl p-5 bg-white shadow-sm space-y-2">
                <div className="flex flex-wrap justify-between items-start gap-2">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">{job.title}</h2>
                    <p className="text-slate-600 text-sm">
                      {job.company} · {job.location}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-800 font-medium">
                      {job.jobType}
                    </span>
                    {job.salary ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-medium">
                        {job.salary}
                      </span>
                    ) : null}
                    {typeof job.matchScore === 'number' && job.skills && job.skills.length > 0 ? (
                      <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 font-semibold">
                        {job.matchScore}% Skill Match
                      </span>
                    ) : null}
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      {job._count?.applications ?? 0} applicants
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleSave(job)}
                      aria-pressed={savedIds.includes(job.id)}
                      className={`px-2.5 py-1 rounded-full border font-medium ${
                        savedIds.includes(job.id)
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {savedIds.includes(job.id) ? '★ Saved' : '☆ Save'}
                    </button>
                  </div>
                </div>

                {job.skills && job.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : null}

                <p className="text-slate-700 text-sm leading-relaxed">{job.description}</p>

                {!job.isOpen ? (
                  <p className="text-xs text-rose-600 font-medium">Applications closed</p>
                ) : user?.role === 'EMPLOYER' ? (
                  <p className="text-xs text-slate-500">Signed in as Employer</p>
                ) : applyingJobId === job.id ? (
                  <div className="pt-2 space-y-2">
                    <textarea
                      className="w-full p-2 border rounded-lg text-sm"
                      rows={2}
                      placeholder="Short cover note (optional)..."
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleApply(job.id)}
                        className="bg-sky-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium"
                      >
                        Submit Application
                      </button>
                      <button
                        type="button"
                        onClick={() => setApplyingJobId(null)}
                        className="border px-4 py-1.5 rounded-lg text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        router.push('/auth/login');
                      } else {
                        setApplyingJobId(job.id);
                      }
                    }}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-1.5 rounded-lg text-sm font-medium"
                  >
                    {user ? 'Apply Now' : 'Sign in to Apply'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
