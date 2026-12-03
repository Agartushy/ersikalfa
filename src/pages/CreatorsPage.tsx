import { useEffect, useState } from 'react';
import { Award, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import type { CreatorSummary } from '../types';

export function CreatorsPage() {
  const { user, navigate } = useAuth();
  const [creators, setCreators] = useState<CreatorSummary[]>([]);
  const [sort, setSort] = useState<
    'reputation' | 'likes' | 'followers' | 'projects' | 'newest'
  >('reputation');

  useEffect(() => {
    apiFetch<{ creators: CreatorSummary[] }>(`/api/creators?sort=${sort}`)
      .then((res) => setCreators(res.creators))
      .catch(() => {});
  }, [sort]);

  const handleFollow = async (creatorId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ following: boolean }>(
      `/api/profiles/${creatorId}/follow`,
      { method: 'POST' }
    );
    setCreators((prev) =>
      prev.map((c) =>
        c.id === creatorId
          ? {
              ...c,
              is_following: res.following,
              followers_count: c.followers_count + (res.following ? 1 : -1),
            }
          : c
      )
    );
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-pink-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" />
            <span>Transparent Community Rankings</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Creators & Community Leaderboard
          </h1>
          <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
            Rankings are calculated directly from genuine public activity: Likes (×3) + Published Projects (×5) + Followers (×4) + Comments (×2).
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#0D081D]/80 rounded-xl border border-violet-400/20 w-fit shrink-0">
          {(
            [
              ['reputation', 'Top Active'],
              ['likes', 'Most Liked'],
              ['followers', 'Most Followed'],
              ['projects', 'Most Projects'],
              ['newest', 'New Members'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSort(id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                sort === id
                  ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                  : 'text-violet-300/75 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {creators.map((c, idx) => (
          <article
            key={c.id}
            className="p-4 rounded-2xl glass-panel flex flex-col justify-between gap-3.5 hover:border-pink-400/35 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => navigate('profile', { username: c.username })}
                className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
              >
                <img
                  src={
                    c.avatar_url ||
                    '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
                  }
                  alt={c.display_name}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover shrink-0 border border-violet-400/30"
                />
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-white truncate">
                    {c.display_name}
                  </p>
                  <p className="text-xs text-violet-300/70 truncate">@{c.username}</p>
                </div>
              </button>
              <span className="font-mono-tabular text-xs font-semibold text-cyan-300">
                #{idx + 1}
              </span>
            </div>

            <p className="text-xs text-violet-200/75 line-clamp-2 leading-relaxed">
              {c.bio || 'Building HTML & frontend experiments at Grand Line Academy.'}
            </p>

            <div className="grid grid-cols-4 gap-2 pt-3 border-t border-violet-400/15 text-center font-mono-tabular">
              <div>
                <p className="text-xs font-bold text-white">{c.projects_count}</p>
                <p className="text-[10px] text-violet-300/60">Projects</p>
              </div>
              <div>
                <p className="text-xs font-bold text-white">{c.total_likes}</p>
                <p className="text-[10px] text-violet-300/60">Likes</p>
              </div>
              <div>
                <p className="text-xs font-bold text-white">{c.followers_count}</p>
                <p className="text-[10px] text-violet-300/60">Followers</p>
              </div>
              <div>
                <p className="text-xs font-bold text-pink-400">
                  {c.activity_score}
                </p>
                <p className="text-[10px] text-violet-300/60">Score</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('profile', { username: c.username })}
                className="text-xs font-medium text-cyan-300 hover:text-white cursor-pointer"
              >
                View Profile
              </button>

              {user?.id !== c.id && (
                <button
                  type="button"
                  onClick={() => handleFollow(c.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    c.is_following
                      ? 'bg-[#1D1438] border border-violet-400/30 text-violet-100'
                      : 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{c.is_following ? 'Following' : 'Follow'}</span>
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
