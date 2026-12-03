import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import type { ReportItem } from '../types';

interface AdminOverview {
  stats: {
    total_users: number;
    total_projects: number;
    total_comments: number;
    open_reports: number;
  };
  recentUsers: {
    id: string;
    email: string;
    username: string;
    display_name: string;
    role: string;
    is_suspended: number;
    created_at: string;
  }[];
  reports: ReportItem[];
  recentProjects: {
    id: string;
    title: string;
    category: string;
    visibility: string;
    likes_count: number;
    author_username: string;
  }[];
  categories: { name: string; description: string }[];
}

export function AdminPage() {
  const { user, refreshSession, navigate } = useAuth();
  const [bootstrap, setBootstrap] = useState<{
    hasAdmin: boolean;
    passcodeConfigured: boolean;
    isAdmin: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [newCategory, setNewCategory] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const status = await apiFetch<{
        hasAdmin: boolean;
        passcodeConfigured: boolean;
        isAdmin: boolean;
      }>('/api/admin/bootstrap-status');
      setBootstrap(status);
      if (status.isAdmin) {
        const ov = await apiFetch<AdminOverview>('/api/admin/overview');
        setOverview(ov);
      }
    } catch {
      // Ignore
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">
          Sign in to access Administration
        </h1>
        <button
          type="button"
          onClick={() => navigate('login')}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-sm font-semibold text-white cursor-pointer"
        >
          Go to Login
        </button>
      </div>
    );
  }

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError(null);
    try {
      await apiFetch('/api/admin/claim', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      await refreshSession();
      await loadData();
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Claim failed.');
    }
  };

  if (bootstrap && !bootstrap.isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="p-6 rounded-2xl glass-panel space-y-4">
          <div className="flex items-center gap-2 text-pink-400">
            <ShieldAlert className="w-5 h-5" />
            <h1 className="font-display text-xl font-bold text-white">
              Administrator Authorization
            </h1>
          </div>
          {!bootstrap.hasAdmin || bootstrap.passcodeConfigured ? (
            <form onSubmit={handleClaimAdmin} className="space-y-3">
              <p className="text-xs text-violet-200/75 leading-relaxed">
                {bootstrap.passcodeConfigured
                  ? 'Enter the administrator passcode configured in Settings > Secrets to elevate your account.'
                  : 'No administrator has claimed this instance yet. Claim first-run admin access for your signed-in account.'}
              </p>
              {claimError && (
                <p className="text-xs text-pink-300">{claimError}</p>
              )}
              {bootstrap.passcodeConfigured && (
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Administrator passcode"
                  className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
                />
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
              >
                Claim Admin Role
              </button>
            </form>
          ) : (
            <p className="text-xs text-violet-200/75">
              Administrator privileges are managed by an existing admin.
            </p>
          )}
        </div>
      </div>
    );
  }

  const handleUpdateReport = async (
    id: string,
    status: 'resolved' | 'dismissed'
  ) => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const handleToggleSuspend = async (userId: string, currentlySuspended: boolean) => {
    await apiFetch(`/api/admin/users/${userId}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ suspend: !currentlySuspended }),
    });
    loadData();
  };

  const handleDeleteProject = async (projectId: string) => {
    await apiFetch(`/api/projects/${projectId}`, { method: 'DELETE' });
    loadData();
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await apiFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCategory.trim() }),
    });
    setNewCategory('');
    loadData();
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-cyan-300 flex items-center gap-1.5 uppercase tracking-wider mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Server-Verified Admin Console</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Admin & Moderation
          </h1>
        </div>
      </div>

      {overview && (
        <>
          <div className="grid sm:grid-cols-4 gap-3.5 font-mono-tabular">
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Registered Users</p>
              <p className="text-xl font-bold text-white mt-1">
                {overview.stats.total_users}
              </p>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Published Projects</p>
              <p className="text-xl font-bold text-white mt-1">
                {overview.stats.total_projects}
              </p>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Active Comments</p>
              <p className="text-xl font-bold text-cyan-300 mt-1">
                {overview.stats.total_comments}
              </p>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Open Reports</p>
              <p className="text-xl font-bold text-pink-400 mt-1">
                {overview.stats.open_reports}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Reports Queue */}
            <section className="space-y-3.5">
              <h2 className="font-display text-lg font-bold text-white">
                Moderation Reports
              </h2>
              <div className="rounded-2xl glass-panel divide-y divide-violet-400/15">
                {overview.reports.length === 0 ? (
                  <p className="p-6 text-xs text-violet-300/65">
                    No reports in queue.
                  </p>
                ) : (
                  overview.reports.map((r) => (
                    <div key={r.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-cyan-300">
                          {r.target_type} · {r.status}
                        </span>
                        <span className="text-violet-300/65">
                          by @{r.reporter_username}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-violet-100">{r.reason}</p>
                      {r.status === 'open' && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleUpdateReport(r.id, 'resolved')}
                            className="px-3 py-1 rounded-md bg-cyan-500 text-xs font-semibold text-[#070510] cursor-pointer"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateReport(r.id, 'dismissed')}
                            className="px-3 py-1 rounded-md bg-[#1D1438] text-xs text-violet-200 cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* User Accounts */}
            <section className="space-y-3.5">
              <h2 className="font-display text-lg font-bold text-white">
                User Accounts
              </h2>
              <div className="rounded-2xl glass-panel divide-y divide-violet-400/15 max-h-96 overflow-y-auto">
                {overview.recentUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {u.display_name}{' '}
                        <span className="text-xs text-cyan-300">
                          @{u.username}
                        </span>
                      </p>
                      <p className="text-xs text-violet-300/70 truncate">
                        {u.role} · {u.is_suspended ? 'Suspended' : 'Active'}
                      </p>
                    </div>
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleSuspend(u.id, Boolean(u.is_suspended))
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                          u.is_suspended
                            ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                            : 'bg-[#1D1438] border border-pink-400/30 text-pink-300'
                        }`}
                      >
                        {u.is_suspended ? 'Restore' : 'Suspend'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <section className="space-y-3.5">
              <h2 className="font-display text-lg font-bold text-white">
                Published Projects Moderation
              </h2>
              <div className="rounded-2xl glass-panel divide-y divide-violet-400/15 max-h-80 overflow-y-auto">
                {overview.recentProjects.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {p.title}
                      </p>
                      <p className="text-xs text-violet-300/70">
                        @{p.author_username} · {p.category}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(p.id)}
                      className="p-1.5 rounded-lg bg-[#0D081D] border border-violet-400/20 text-pink-400 cursor-pointer"
                      aria-label="Remove project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3.5">
              <h2 className="font-display text-lg font-bold text-white">
                Categories
              </h2>
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Add category..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
                >
                  Save
                </button>
              </form>
              <div className="grid grid-cols-2 gap-2">
                {overview.categories.map((c) => (
                  <div
                    key={c.name}
                    className="p-3 rounded-xl glass-panel text-xs text-violet-100"
                  >
                    {c.name}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
