'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/app/components/Navbar';

export default function SignupPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'CANDIDATE' as 'CANDIDATE' | 'EMPLOYER',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, type: 'signup' }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: { id: number; name: string; email: string; role: 'EMPLOYER' | 'CANDIDATE' };
        error?: string;
      };
      if (res.ok && data.token && data.user) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        router.push(data.user.role === 'EMPLOYER' ? '/admin/dashboard' : '/');
      } else {
        setError(data.error || 'Signup failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="p-6 max-w-md mx-auto mt-8 border rounded-xl bg-white shadow-sm space-y-4">
        <h1 className="text-2xl font-bold">Create Account</h1>
        <form onSubmit={handleSignup} className="space-y-3">
          <input
            className="w-full p-2.5 border rounded-lg"
            placeholder="Full Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            className="w-full p-2.5 border rounded-lg"
            type="email"
            placeholder="Email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            className="w-full p-2.5 border rounded-lg"
            type="password"
            placeholder="Password (min 6 chars)"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <select
            className="w-full p-2.5 border rounded-lg bg-white"
            value={form.role}
            onChange={(e) =>
              setForm({ ...form, role: e.target.value as 'CANDIDATE' | 'EMPLOYER' })
            }
          >
            <option value="CANDIDATE">Candidate (Browse &amp; Apply)</option>
            <option value="EMPLOYER">Employer (Post Jobs &amp; Review)</option>
          </select>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-lg font-medium"
          >
            {submitting ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
      </div>
    </>
  );
}
