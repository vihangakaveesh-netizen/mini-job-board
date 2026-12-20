'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

type StoredUser = {
  id: number;
  name: string;
  email: string;
  role: 'EMPLOYER' | 'CANDIDATE';
};

export default function Navbar() {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Preference persistence is best-effort.
    }
    setTheme(next);
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const rawUser = localStorage.getItem('user');
    if (token && rawUser) {
      try {
        setUser(JSON.parse(rawUser) as StoredUser);
      } catch {
        setUser(null);
      }
    } else {
      setUser(null);
    }
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/');
  };

  return (
    <nav className="bg-slate-900 text-white px-6 py-4 flex flex-wrap justify-between items-center gap-4">
      <button
        type="button"
        onClick={() => router.push('/')}
        className="text-xl font-bold tracking-tight hover:text-sky-300"
      >
        Mini Job Board
      </button>

      <div className="flex items-center gap-4 text-sm">
        <button type="button" onClick={() => router.push('/')} className="hover:underline">
          Browse Jobs
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="border border-slate-600 hover:bg-slate-800 px-2.5 py-1 rounded"
        >
          {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
        </button>

        {!user ? (
          <>
            <button
              type="button"
              onClick={() => router.push('/auth/login')}
              className="hover:underline"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => router.push('/auth/signup')}
              className="bg-sky-600 hover:bg-sky-500 px-3 py-1.5 rounded font-medium"
            >
              Sign Up
            </button>
          </>
        ) : (
          <>
            {user.role === 'EMPLOYER' ? (
              <button
                type="button"
                onClick={() => router.push('/admin/dashboard')}
                className="hover:underline text-sky-300 font-medium"
              >
                Employer Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() => router.push('/applications')}
                className="hover:underline text-sky-300 font-medium"
              >
                My Applications
              </button>
            )}
            <span className="text-slate-300 hidden sm:inline">
              {user.name} ({user.role.toLowerCase()})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="text-rose-300 hover:underline"
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
