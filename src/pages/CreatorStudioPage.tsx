import { useCallback, useEffect, useState } from 'react';
import { Eye, Heart, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { PROJECT_CATEGORIES } from '../data/curriculum';
import type { ProjectItem } from '../types';

interface StudioSummary {
  stats: {
    total_projects: number;
    total_views: number;
    total_likes: number;
    followers_count: number;
  };
  projects: ProjectItem[];
  recentComments: {
    id: string;
    body: string;
    created_at: string;
    project_id: string;
    project_title: string;
    author_display_name: string;
  }[];
}

export function CreatorStudioPage() {
  const { user, navigate } = useAuth();
  const [summary, setSummary] = useState<StudioSummary | null>(null);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<string>(PROJECT_CATEGORIES[0]);
  const [editTags, setEditTags] = useState('');
  const [editVisibility, setEditVisibility] = useState<'public' | 'private'>('public');

  const loadStudio = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<StudioSummary>('/api/studio/summary');
      setSummary(res);
    } catch {
      // Ignore
    }
  }, [user]);

  useEffect(() => {
    loadStudio();
  }, [loadStudio]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">
          Sign in to access Creator Studio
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

  const handleToggleVisibility = async (p: ProjectItem) => {
    const nextVis = p.visibility === 'public' ? 'private' : 'public';
    await apiFetch(`/api/projects/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ visibility: nextVis }),
    });
    loadStudio();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/projects/${id}`, { method: 'DELETE' });
    loadStudio();
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    await apiFetch(`/api/projects/${editingProject.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: editTitle,
        description: editDescription,
        category: editCategory,
        tags: editTags.split(',').map((t) => t.trim()).filter(Boolean),
        visibility: editVisibility,
      }),
    });
    setEditingProject(null);
    loadStudio();
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-pink-400 uppercase tracking-wider mb-1">
            Creator Publishing Dashboard
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Creator Studio
          </h1>
          <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
            Manage publications, visibility, tags, and track audience engagement.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('playground')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-semibold hover:from-pink-400 hover:to-violet-500 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* KPI Summary */}
      {summary && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 font-mono-tabular">
          <div className="p-4 rounded-xl glass-panel">
            <p className="text-[11px] text-violet-300/70">Total Projects</p>
            <p className="text-xl font-bold text-white mt-1">
              {summary.stats.total_projects}
            </p>
          </div>
          <div className="p-4 rounded-xl glass-panel">
            <p className="text-[11px] text-violet-300/70 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-cyan-300" />
              <span>Total Views</span>
            </p>
            <p className="text-xl font-bold text-white mt-1">
              {summary.stats.total_views}
            </p>
          </div>
          <div className="p-4 rounded-xl glass-panel">
            <p className="text-[11px] text-violet-300/70 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-pink-400" />
              <span>Total Likes</span>
            </p>
            <p className="text-xl font-bold text-white mt-1">
              {summary.stats.total_likes}
            </p>
          </div>
          <div className="p-4 rounded-xl glass-panel">
            <p className="text-[11px] text-violet-300/70 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-violet-300" />
              <span>Followers</span>
            </p>
            <p className="text-xl font-bold text-white mt-1">
              {summary.stats.followers_count}
            </p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Projects Table */}
        <section className="lg:col-span-8 space-y-3.5">
          <h2 className="font-display text-lg font-bold text-white">
            Your Publications
          </h2>
          {!summary || summary.projects.length === 0 ? (
            <div className="p-8 rounded-2xl glass-panel text-center space-y-3">
              <p className="text-sm text-violet-200">
                You have not published any projects yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('playground')}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
              >
                Create Your First Project
              </button>
            </div>
          ) : (
            <div className="rounded-2xl glass-panel overflow-hidden divide-y divide-violet-400/15">
              {summary.projects.map((p) => (
                <div
                  key={p.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate('project', { projectId: p.id })}
                      className="text-sm font-semibold text-white hover:text-pink-300 truncate block cursor-pointer"
                    >
                      {p.title}
                    </button>
                    <p className="text-[11px] text-violet-300/70 mt-0.5 font-mono-tabular">
                      {p.category} · {p.visibility} · {p.views_count} views ·{' '}
                      {p.likes_count} likes
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(p)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D081D] border border-violet-400/20 text-[11px] text-violet-200 hover:text-white cursor-pointer"
                    >
                      {p.visibility === 'public' ? 'Make Private' : 'Make Public'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('playground', {
                          playgroundSeed: {
                            title: p.title,
                            html: p.html_code,
                            css: p.css_code,
                            js: p.js_code,
                          },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D081D] border border-violet-400/20 text-[11px] text-cyan-300 hover:text-white cursor-pointer"
                    >
                      Edit Code
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject(p);
                        setEditTitle(p.title);
                        setEditDescription(p.description);
                        setEditCategory(p.category);
                        setEditTags(p.tags.join(', '));
                        setEditVisibility(p.visibility);
                      }}
                      className="p-1.5 rounded-lg bg-[#0D081D] border border-violet-400/20 text-violet-200 hover:text-white cursor-pointer"
                      aria-label="Edit metadata"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 rounded-lg bg-[#0D081D] border border-violet-400/20 text-violet-300 hover:text-pink-400 cursor-pointer"
                      aria-label="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Comments */}
        <aside className="lg:col-span-4 space-y-3.5">
          <h2 className="font-display text-lg font-bold text-white">
            Recent Comments
          </h2>
          <div className="space-y-2.5">
            {!summary || summary.recentComments.length === 0 ? (
              <p className="text-xs text-violet-300/60">
                Comments on your projects will appear here.
              </p>
            ) : (
              summary.recentComments.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigate('project', { projectId: c.project_id })}
                  className="w-full text-left p-3.5 rounded-xl glass-panel hover:border-pink-400/35 cursor-pointer"
                >
                  <p className="text-[11px] text-violet-300/70">
                    <strong className="text-white">{c.author_display_name}</strong>{' '}
                    on {c.project_title}
                  </p>
                  <p className="text-xs text-violet-100 mt-1 line-clamp-2">
                    {c.body}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>

      {/* Edit Metadata Modal */}
      {editingProject && (
        <div className="fixed inset-0 z-50 bg-[#070510]/85 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl glass-panel p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                Edit Project Details
              </h3>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="text-violet-300/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
            />
            <textarea
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-xs text-white"
              >
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={editVisibility}
                onChange={(e) =>
                  setEditVisibility(e.target.value as 'public' | 'private')
                }
                className="px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-xs text-white"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
            <input
              type="text"
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              placeholder="Comma-separated tags"
              className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="px-4 py-2 text-xs text-violet-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
