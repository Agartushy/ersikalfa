import { useEffect, useState } from 'react';
import { BookOpen, Code2, FolderGit2, Search, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import {
  HTML_REFERENCE_DOCS,
  LEARNING_RESOURCES,
  PROJECT_CATEGORIES,
} from '../data/curriculum';
import type { CodeSnippet, ProjectItem } from '../types';

interface SearchUser {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
}

export function SearchModal() {
  const { searchOpen, setSearchOpen, navigate } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('popular');
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [snippets, setSnippets] = useState<CodeSnippet[]>([]);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = setTimeout(async () => {
      if (!query.trim() && !category) {
        setProjects([]);
        setUsers([]);
        setSnippets([]);
        return;
      }
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (category) params.set('category', category);
        params.set('sort', sort);
        const res = await apiFetch<{
          projects: ProjectItem[];
          users: SearchUser[];
          snippets: CodeSnippet[];
        }>(`/api/search?${params.toString()}`);
        setProjects(res.projects);
        setUsers(res.users);
        setSnippets(res.snippets);
      } catch {
        // Ignore
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query, category, sort, searchOpen]);

  if (!searchOpen) return null;

  const qLower = query.trim().toLowerCase();
  const matchedDocs = qLower
    ? HTML_REFERENCE_DOCS.filter(
        (d) =>
          d.tag.toLowerCase().includes(qLower) ||
          d.summary.toLowerCase().includes(qLower)
      )
    : [];
  const matchedResources = qLower
    ? LEARNING_RESOURCES.filter(
        (r) =>
          r.title.toLowerCase().includes(qLower) ||
          r.description.toLowerCase().includes(qLower)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070510]/80 backdrop-blur-md flex items-start justify-center pt-16 px-4"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-2xl glass-panel overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3.5 border-b border-violet-400/15 flex items-center gap-3">
          <Search className="w-4 h-4 text-pink-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creators, projects, snippets, docs, resources..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-violet-300/45 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="p-1 text-violet-300/70 hover:text-white cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2 border-b border-violet-400/15 bg-[#1D1438]/40 flex flex-wrap items-center gap-2.5 text-xs">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-[#130D24] border border-violet-400/20 rounded-lg px-2.5 py-1 text-violet-100"
          >
            <option value="">All Categories</option>
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="bg-[#130D24] border border-violet-400/20 rounded-lg px-2.5 py-1 text-violet-100"
          >
            <option value="popular">Most Popular</option>
            <option value="newest">Newest</option>
            <option value="likes">Most Liked</option>
            <option value="views">Most Viewed</option>
          </select>

          {loading && <span className="text-violet-300/60">Searching...</span>}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {!qLower && !category ? (
            <p className="text-xs text-violet-300/60 py-8 text-center">
              Search across creators, published HTML projects, snippets, and reference docs.
            </p>
          ) : (
            <>
              {projects.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-violet-300 flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5 text-pink-400" />
                    <span>Projects ({projects.length})</span>
                  </h4>
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate('project', { projectId: p.id });
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg bg-[#1D1438]/60 hover:bg-[#1D1438] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {p.title}
                        </p>
                        <p className="text-[11px] text-violet-300/70 truncate">
                          by {p.author.display_name} · {p.category}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-pink-300 shrink-0">
                        {p.likes_count} likes
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {users.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-violet-300 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Creators ({users.length})</span>
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {users.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('profile', { username: u.username });
                        }}
                        className="text-left p-2.5 rounded-lg bg-[#1D1438]/60 hover:bg-[#1D1438] flex items-center gap-2.5 cursor-pointer"
                      >
                        <img
                          src={
                            u.avatar_url ||
                            '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
                          }
                          alt={u.display_name}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {u.display_name}
                          </p>
                          <p className="text-[11px] text-violet-300/70 truncate">
                            @{u.username}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {snippets.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-violet-300 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-violet-300" />
                    <span>Code Snippets ({snippets.length})</span>
                  </h4>
                  {snippets.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate('playground', {
                          playgroundSeed: {
                            title: s.title,
                            html: s.html_code,
                            css: s.css_code,
                            js: s.js_code,
                          },
                        });
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg bg-[#1D1438]/60 hover:bg-[#1D1438] cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-white">
                        {s.title}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {(matchedDocs.length > 0 || matchedResources.length > 0) && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-violet-300 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Documentation & Resources</span>
                  </h4>
                  {matchedDocs.map((d) => (
                    <button
                      key={d.tag}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate('html-reference');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg bg-[#1D1438]/60 hover:bg-[#1D1438] cursor-pointer"
                    >
                      <p className="font-mono text-xs text-cyan-300">{d.tag}</p>
                      <p className="text-xs text-violet-200/70 truncate">
                        {d.summary}
                      </p>
                    </button>
                  ))}
                  {matchedResources.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate('resources');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg bg-[#1D1438]/60 hover:bg-[#1D1438] cursor-pointer"
                    >
                      <p className="text-xs font-medium text-white">{r.title}</p>
                      <p className="text-[11px] text-violet-200/70 truncate">
                        {r.category} · {r.level}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
