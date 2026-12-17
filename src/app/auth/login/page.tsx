'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/app/components/Navbar';

type AuthResponse = {
  token?: string;
  user?: { id: number; name: string; email: string; role: 'EMPLOYER' | 'CANDIDATE' };
  error?: string;
};

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const finishAuth = (data: AuthResponse) => {
    if (data.token && data.user) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      router.push(data.user.role === 'EMPLOYER' ? '/admin/dashboard' : '/');
      return;
    }
    setError(data.error || 'Authentication failed');
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        body: JSON.stringify({ ...form, type: 'login' }),
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json()) as AuthResponse;
      finishAuth(data);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (demoRole: 'EMPLOYER' | 'CANDIDATE') => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        body: JSON.stringify({ type: 'demo', demoRole }),
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json()) as AuthResponse;
      finishAuth(data);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="p-6 max-w-md mx-auto mt-8 border rounded-xl bg-white shadow-sm space-y-4">
        <h1 className="text-2xl font-bold">Sign In</h1>

        <form onSubmit={handleLogin} className="space-y-3">
          <input
            className="w-full p-2.5 border rounded-lg"
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            className="w-full p-2.5 border rounded-lg"
            type="password"
            required
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-lg font-medium"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="border-t pt-4 space-y-2">
          <p className="text-xs text-slate-500 uppercase tracking-wide font-semibold">
            1-Click Recruiter Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleDemo('EMPLOYER')}
              className="border border-slate-300 hover:bg-slate-50 px-3 py-2 rounded-lg text-sm font-medium"
            >
              Demo Employer
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleDemo('CANDIDATE')}
              className="border border-slate-300 hover:bg-slate-50 px-3 py-2 rounded-lg text-sm font-medium"
            >
              Demo Candidate
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
