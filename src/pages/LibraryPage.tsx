import { useCallback, useEffect, useState } from 'react';
import { Code2, FolderPlus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { ACADEMY_LESSONS, LEARNING_RESOURCES } from '../data/curriculum';
import { ProjectCard } from '../components/ProjectCard';
import type { CodeSnippet, CollectionItem, ProjectItem } from '../types';

interface LibraryResponse {
  bookmarks: ProjectItem[];
  recentlyViewed: ProjectItem[];
  snippets: CodeSnippet[];
  collections: CollectionItem[];
  completedLessons: { lesson_id: string; completed_at: string }[];
}

export function LibraryPage() {
  const { user, navigate } = useAuth();
  const [library, setLibrary] = useState<LibraryResponse | null>(null);
  const [tab, setTab] = useState<
    'bookmarks' | 'snippets' | 'collections' | 'recent' | 'materials'
  >('bookmarks');
  const [newColName, setNewColName] = useState('');
  const [newColVis, setNewColVis] = useState<'private' | 'public'>('private');

  const loadLibrary = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<LibraryResponse>('/api/library');
      setLibrary(res);
    } catch {
      // Ignore
    }
  }, [user]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">
          Sign in to access My Library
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

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    await apiFetch('/api/collections', {
      method: 'POST',
      body: JSON.stringify({ name: newColName.trim(), visibility: newColVis }),
    });
    setNewColName('');
    loadLibrary();
  };

  const handleDeleteCollection = async (id: string) => {
    await apiFetch(`/api/collections/${id}`, { method: 'DELETE' });
    loadLibrary();
  };

  const handleDeleteSnippet = async (id: string) => {
    await apiFetch(`/api/snippets/${id}`, { method: 'DELETE' });
    loadLibrary();
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6">
        <p className="text-[11px] font-medium text-cyan-300 uppercase tracking-wider mb-1">
          Private Workspace Vault
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          My Library
        </h1>
        <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
          Organize bookmarked projects, saved code snippets, custom collections, and recently viewed builds.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 p-1 glass-panel rounded-xl w-fit">
        {(
          [
            ['bookmarks', `Bookmarks (${library?.bookmarks.length ?? 0})`],
            ['snippets', `Saved Code (${library?.snippets.length ?? 0})`],
            ['collections', `Collections (${library?.collections.length ?? 0})`],
            ['recent', `Recently Viewed (${library?.recentlyViewed.length ?? 0})`],
            ['materials', 'Learning Materials'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === id
                ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                : 'text-violet-300/75 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'bookmarks' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {!library || library.bookmarks.length === 0 ? (
            <p className="text-sm text-violet-300/70 col-span-3 py-8 text-center">
              No bookmarked projects yet. Bookmark builds from Community or Explore.
            </p>
          ) : (
            library.bookmarks.map((p) => <ProjectCard key={p.id} project={p} />)
          )}
        </div>
      )}

      {tab === 'snippets' && (
        <div className="grid md:grid-cols-2 gap-4">
          {!library || library.snippets.length === 0 ? (
            <p className="text-sm text-violet-300/70 col-span-2 py-8 text-center">
              No saved code snippets yet. Save snippets directly from Code Playground.
            </p>
          ) : (
            library.snippets.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl glass-panel flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">
                    {s.title}
                  </h3>
                  <p className="text-xs text-violet-300/70 mt-0.5 font-mono-tabular">
                    Updated {new Date(s.updated_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('playground', {
                        playgroundSeed: {
                          title: s.title,
                          html: s.html_code,
                          css: s.css_code,
                          js: s.js_code,
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-white hover:border-pink-400/40 cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Open</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSnippet(s.id)}
                    className="p-1.5 rounded-lg bg-[#0D081D] border border-violet-400/20 text-violet-300 hover:text-pink-400 cursor-pointer"
                    aria-label="Delete snippet"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'collections' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCollection}
            className="flex flex-wrap items-center gap-3 p-4 rounded-2xl glass-panel"
          >
            <input
              type="text"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="New collection name..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
            />
            <select
              value={newColVis}
              onChange={(e) =>
                setNewColVis(e.target.value as 'private' | 'public')
              }
              className="px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-xs text-white"
            >
              <option value="private">Private Collection</option>
              <option value="public">Public Collection</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Create Collection</span>
            </button>
          </form>

          {!library || library.collections.length === 0 ? (
            <p className="text-sm text-violet-300/70 py-8 text-center">
              Create collections to group saved community projects.
            </p>
          ) : (
            <div className="space-y-5">
              {library.collections.map((col) => (
                <div
                  key={col.id}
                  className="p-5 rounded-2xl glass-panel space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        {col.name}
                      </h3>
                      <p className="text-xs text-violet-300/70 capitalize">
                        {col.visibility} · {col.items?.length ?? 0} projects
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCollection(col.id)}
                      className="text-xs text-violet-300/70 hover:text-pink-400 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  {col.items && col.items.length > 0 && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {col.items.map((p) => (
                        <ProjectCard key={p.id} project={p} />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'recent' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {!library || library.recentlyViewed.length === 0 ? (
            <p className="text-sm text-violet-300/70 col-span-3 py-8 text-center">
              Projects you inspect will appear in Recently Viewed.
            </p>
          ) : (
            library.recentlyViewed.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))
          )}
        </div>
      )}

      {tab === 'materials' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl glass-panel">
            <h3 className="font-display text-base font-bold text-white mb-2">
              Completed HTML Academy Lessons ({library?.completedLessons.length ?? 0}/
              {ACADEMY_LESSONS.length})
            </h3>
            <div className="grid sm:grid-cols-2 gap-2">
              {ACADEMY_LESSONS.map((l) => {
                const done = library?.completedLessons.some(
                  (c) => c.lesson_id === l.id
                );
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => navigate('academy')}
                    className="text-left p-3 rounded-xl bg-[#0D081D] border border-violet-400/20 flex items-center justify-between cursor-pointer hover:border-pink-400/35"
                  >
                    <span className="text-xs text-violet-100">{l.title}</span>
                    <span
                      className={`text-[11px] font-mono ${
                        done ? 'text-cyan-300' : 'text-violet-400/60'
                      }`}
                    >
                      {done ? 'Completed' : 'Pending'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {LEARNING_RESOURCES.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-xl glass-panel flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-cyan-300">{r.category}</p>
                  <h4 className="text-sm font-semibold text-white mt-0.5">
                    {r.title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate('playground', {
                      playgroundSeed: {
                        title: r.title,
                        html: r.html,
                        css: r.css,
                        js: r.js,
                      },
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-white cursor-pointer"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
