import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { PROJECT_CATEGORIES } from '../data/curriculum';
import { ProjectCard } from '../components/ProjectCard';
import type { ProjectItem } from '../types';

export function ExplorePage() {
  const { user, navigate } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [total, setTotal] = useState(0);
  const [category, setCategory] = useState('All');
  const [tag, setTag] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const limit = 9;

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      sort,
      page: String(page),
      limit: String(limit),
    });
    if (category !== 'All') params.set('category', category);
    if (tag.trim()) params.set('tag', tag.trim().toLowerCase());
    if (search.trim()) params.set('search', search.trim());

    apiFetch<{ projects: ProjectItem[]; total: number }>(
      `/api/projects?${params.toString()}`
    )
      .then((res) => {
        setProjects(res.projects);
        setTotal(res.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, tag, search, sort, page]);

  const handleLike = async (projectId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ liked: boolean; likes_count: number }>(
      `/api/projects/${projectId}/like`,
      { method: 'POST' }
    );
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, viewer_liked: res.liked, likes_count: res.likes_count }
          : p
      )
    );
  };

  const handleBookmark = async (projectId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ bookmarked: boolean; bookmarks_count: number }>(
      `/api/projects/${projectId}/bookmark`,
      { method: 'POST' }
    );
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              viewer_bookmarked: res.bookmarked,
              bookmarks_count: res.bookmarks_count,
            }
          : p
      )
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Explore Published Projects
        </h1>
        <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
          Filter community HTML creations by category, tag, or popularity.
        </p>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-1.5">
        {['All', ...PROJECT_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              category === cat
                ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                : 'bg-[#130D24]/80 border border-violet-400/20 text-violet-200 hover:border-pink-400/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search & Sorting Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-violet-300/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search projects..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#130D24]/90 border border-violet-400/25 text-xs sm:text-sm text-white placeholder:text-violet-300/50 focus:outline-none focus:border-pink-400"
          />
        </div>

        <input
          type="text"
          value={tag}
          onChange={(e) => {
            setTag(e.target.value);
            setPage(1);
          }}
          placeholder="Tag (e.g. html5)"
          className="px-3 py-2 rounded-xl bg-[#130D24]/90 border border-violet-400/25 text-xs sm:text-sm text-white placeholder:text-violet-300/50 w-44 focus:outline-none focus:border-pink-400"
        />

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[#130D24]/90 border border-violet-400/25 text-xs font-medium text-white"
        >
          <option value="newest">Newest</option>
          <option value="popular">Most Popular</option>
          <option value="likes">Most Liked</option>
          <option value="views">Most Viewed</option>
        </select>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 rounded-2xl glass-panel animate-pulse"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="py-14 text-center rounded-2xl glass-panel">
          <p className="text-sm text-violet-200">No projects match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setTag('');
              setSearch('');
            }}
            className="mt-3 px-4 py-2 rounded-lg bg-[#1D1438] border border-violet-400/30 text-xs text-white cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onLikeToggle={handleLike}
              onBookmarkToggle={handleBookmark}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 rounded-lg bg-[#130D24] border border-violet-400/25 text-xs text-violet-200 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="font-mono-tabular text-xs text-violet-300/75 px-3">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg bg-[#130D24] border border-violet-400/25 text-xs text-violet-200 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
