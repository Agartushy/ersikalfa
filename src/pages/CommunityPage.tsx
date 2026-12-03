import { useEffect, useState } from 'react';
import { Award, Compass, Flame, Plus, Sparkles, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { ProjectCard } from '../components/ProjectCard';
import type { CreatorSummary, ProjectItem } from '../types';

export function CommunityPage() {
  const { user, navigate } = useAuth();
  const [featured, setFeatured] = useState<ProjectItem[]>([]);
  const [latest, setLatest] = useState<ProjectItem[]>([]);
  const [mostLiked, setMostLiked] = useState<ProjectItem[]>([]);
  const [mostViewed, setMostViewed] = useState<ProjectItem[]>([]);
  const [followingFeed, setFollowingFeed] = useState<ProjectItem[]>([]);
  const [creators, setCreators] = useState<CreatorSummary[]>([]);
  const [activeFeedTab, setActiveFeedTab] = useState<'all' | 'following'>('all');

  useEffect(() => {
    Promise.all([
      apiFetch<{ projects: ProjectItem[] }>('/api/projects?featured=true&limit=3'),
      apiFetch<{ projects: ProjectItem[] }>('/api/projects?sort=newest&limit=6'),
      apiFetch<{ projects: ProjectItem[] }>('/api/projects?sort=likes&limit=3'),
      apiFetch<{ projects: ProjectItem[] }>('/api/projects?sort=views&limit=3'),
      apiFetch<{ creators: CreatorSummary[] }>('/api/creators?sort=reputation'),
    ])
      .then(([feat, lat, liked, viewed, creat]) => {
        setFeatured(feat.projects);
        setLatest(lat.projects);
        setMostLiked(liked.projects);
        setMostViewed(viewed.projects);
        setCreators(creat.creators);
      })
      .catch(() => {});

    if (user) {
      apiFetch<{ projects: ProjectItem[] }>('/api/projects?feed=following&limit=6')
        .then((res) => setFollowingFeed(res.projects))
        .catch(() => {});
    }
  }, [user]);

  const handleLike = async (projectId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    try {
      const res = await apiFetch<{ liked: boolean; likes_count: number }>(
        `/api/projects/${projectId}/like`,
        { method: 'POST' }
      );
      const patch = (list: ProjectItem[]) =>
        list.map((p) =>
          p.id === projectId
            ? { ...p, viewer_liked: res.liked, likes_count: res.likes_count }
            : p
        );
      setFeatured(patch);
      setLatest(patch);
      setMostLiked(patch);
      setMostViewed(patch);
      setFollowingFeed(patch);
    } catch {
      // Ignore
    }
  };

  const handleBookmark = async (projectId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    try {
      const res = await apiFetch<{ bookmarked: boolean; bookmarks_count: number }>(
        `/api/projects/${projectId}/bookmark`,
        { method: 'POST' }
      );
      const patch = (list: ProjectItem[]) =>
        list.map((p) =>
          p.id === projectId
            ? {
                ...p,
                viewer_bookmarked: res.bookmarked,
                bookmarks_count: res.bookmarks_count,
              }
            : p
        );
      setFeatured(patch);
      setLatest(patch);
      setMostLiked(patch);
      setMostViewed(patch);
      setFollowingFeed(patch);
    } catch {
      // Ignore
    }
  };

  const htmlExamples = latest.filter(
    (p) =>
      p.category === 'Educational Examples' ||
      p.tags.includes('html') ||
      p.tags.includes('html5')
  );

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-10">
      {/* Developer Community Header */}
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-cyan-300 uppercase tracking-wider mb-1">
            Developer Showcase & Open HTML Ecosystem
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Creator Community
          </h1>
          <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
            Discover working HTML, CSS, and JavaScript publications, inspect source code, and follow active developers.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D1438] border border-violet-400/25 text-xs font-medium text-violet-100 hover:border-cyan-400/45 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-cyan-300" />
            <span>Filter Directory</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('playground')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-semibold hover:from-pink-400 hover:to-violet-500 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Publish Code</span>
          </button>
        </div>
      </div>

      {/* Personalized Following vs Global Tabs */}
      {user && (
        <section className="space-y-4">
          <div className="flex items-center gap-1 p-1 glass-panel rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setActiveFeedTab('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                activeFeedTab === 'all'
                  ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                  : 'text-violet-300/75 hover:text-white'
              }`}
            >
              Global Highlights
            </button>
            <button
              type="button"
              onClick={() => setActiveFeedTab('following')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                activeFeedTab === 'following'
                  ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                  : 'text-violet-300/75 hover:text-white'
              }`}
            >
              Following Feed ({followingFeed.length})
            </button>
          </div>

          {activeFeedTab === 'following' && (
            <div>
              {followingFeed.length === 0 ? (
                <div className="p-8 rounded-2xl glass-panel text-center">
                  <p className="text-sm text-violet-200">
                    No publications from creators you follow yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('creators')}
                    className="mt-3 px-4 py-2 rounded-lg bg-[#1D1438] border border-violet-400/30 text-xs text-white hover:border-pink-400/50 cursor-pointer"
                  >
                    Discover Creators
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {followingFeed.map((p) => (
                    <ProjectCard
                      key={p.id}
                      project={p}
                      onLikeToggle={handleLike}
                      onBookmarkToggle={handleBookmark}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Featured Projects */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-pink-400" />
          <h2 className="font-display text-xl font-bold text-white">
            Featured Projects
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featured.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onLikeToggle={handleLike}
              onBookmarkToggle={handleBookmark}
            />
          ))}
        </div>
      </section>

      {/* Latest Publications */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">
            Latest Publications
          </h2>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="text-xs text-cyan-300 hover:underline cursor-pointer"
          >
            View All
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {latest.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onLikeToggle={handleLike}
              onBookmarkToggle={handleBookmark}
            />
          ))}
        </div>
      </section>

      {/* Most Liked & Most Viewed */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="p-5 rounded-2xl glass-panel space-y-3.5">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-pink-400" />
            <h2 className="font-display text-base font-bold text-white">
              Most Liked Projects
            </h2>
          </div>
          <div className="space-y-2.5">
            {mostLiked.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate('project', { projectId: p.id })}
                className="w-full text-left p-3 rounded-xl bg-[#0D081D]/80 border border-violet-400/15 hover:border-pink-400/40 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tabular text-xs text-violet-300/60">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {p.title}
                    </p>
                    <p className="text-[11px] text-violet-300/70 truncate">
                      by {p.author.display_name} · {p.category}
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-pink-400 shrink-0">
                  {p.likes_count} likes
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl glass-panel space-y-3.5">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-cyan-300" />
            <h2 className="font-display text-base font-bold text-white">
              Most Viewed & Weekly Highlights
            </h2>
          </div>
          <div className="space-y-2.5">
            {mostViewed.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate('project', { projectId: p.id })}
                className="w-full text-left p-3 rounded-xl bg-[#0D081D]/80 border border-violet-400/15 hover:border-cyan-400/40 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-tabular text-xs text-violet-300/60">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {p.title}
                    </p>
                    <p className="text-[11px] text-violet-300/70 truncate">
                      by {p.author.display_name} · {p.category}
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-cyan-300 shrink-0">
                  {p.views_count} views
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Popular Creators & New Members */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-300" />
            <h2 className="font-display text-xl font-bold text-white">
              Popular Creators & New Members
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('creators')}
            className="text-xs text-cyan-300 hover:underline cursor-pointer"
          >
            See Rankings
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {creators.slice(0, 5).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate('profile', { username: c.username })}
              className="text-left p-3.5 rounded-xl glass-panel hover:border-pink-400/35 space-y-2.5 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src={c.avatar_url || '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'}
                  alt={c.display_name}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover border border-violet-400/30"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {c.display_name}
                  </p>
                  <p className="text-[11px] text-violet-300/65 truncate">@{c.username}</p>
                </div>
              </div>
              <div className="text-[11px] text-cyan-300 font-mono-tabular">
                {c.projects_count} projects · {c.followers_count} followers
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recommended HTML Examples */}
      {htmlExamples.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Recommended Code & HTML Examples
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {htmlExamples.slice(0, 3).map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onLikeToggle={handleLike}
                onBookmarkToggle={handleBookmark}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
