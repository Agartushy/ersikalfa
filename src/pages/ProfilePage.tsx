import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Code2,
  Pencil,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { ACADEMY_LESSONS, LEARNING_RESOURCES, PRESET_AVATARS } from '../data/curriculum';
import { ProjectCard } from '../components/ProjectCard';
import type { CodeSnippet, CollectionItem, ProjectItem, UserAccount } from '../types';

type ProfileTab =
  | 'overview'
  | 'projects'
  | 'snippets'
  | 'resources'
  | 'activity'
  | 'about';

interface ProfileResponse {
  profile: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string;
    bio: string;
    role: string;
    created_at: string;
    is_following: boolean;
    stats: {
      projects_count: number;
      total_likes: number;
      total_views: number;
      followers_count: number;
      following_count: number;
      completed_lessons: number;
    };
  };
  projects: ProjectItem[];
  snippets: CodeSnippet[];
  followers: { id: string; username: string; display_name: string; avatar_url: string }[];
  following: { id: string; username: string; display_name: string; avatar_url: string }[];
  completedLessons: { lesson_id: string; completed_at: string }[];
  recentComments: {
    id: string;
    body: string;
    created_at: string;
    project_id: string;
    project_title: string;
  }[];
  collections: CollectionItem[];
}

export function ProfilePage() {
  const { user, selectedProfileUsername, navigate, setSession } = useAuth();
  const targetUsername = selectedProfileUsername || user?.username;
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [error, setError] = useState<string | null>(null);
  const [followListModal, setFollowListModal] = useState<'followers' | 'following' | null>(
    null
  );

  const [editOpen, setEditOpen] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!targetUsername) return;
    setError(null);
    try {
      const res = await apiFetch<ProfileResponse>(
        `/api/profiles/${encodeURIComponent(targetUsername)}`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profile not found.');
    }
  }, [targetUsername]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleFollow = async () => {
    if (!user || !data) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ following: boolean }>(
      `/api/profiles/${data.profile.id}/follow`,
      { method: 'POST' }
    );
    setData((prev) =>
      prev
        ? {
            ...prev,
            profile: {
              ...prev.profile,
              is_following: res.following,
              stats: {
                ...prev.profile.stats,
                followers_count:
                  prev.profile.stats.followers_count + (res.following ? 1 : -1),
              },
            },
          }
        : null
    );
  };

  const handleUploadAvatar = async (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch<{ url: string }>('/api/upload', {
          method: 'POST',
          body: JSON.stringify({
            bucket: 'avatars',
            dataUrl: String(reader.result),
          }),
        });
        setEditAvatar(res.url);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Avatar upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ user: UserAccount }>('/api/profiles/me', {
        method: 'PATCH',
        body: JSON.stringify({
          display_name: editDisplayName,
          bio: editBio,
          avatar_url: editAvatar,
        }),
      });
      setSession(res.user, null);
      setEditOpen(false);
      loadProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <p className="text-pink-400">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-[980px] mx-auto px-4 py-10">
        <div className="h-64 rounded-2xl glass-panel animate-pulse" />
      </div>
    );
  }

  const { profile, projects, snippets, followers, following, completedLessons, recentComments } =
    data;
  const isOwner = user?.id === profile.id;

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      {/* Profile Hero Banner */}
      <section className="p-5 sm:p-6 rounded-2xl glass-panel flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <img
            src={
              profile.avatar_url ||
              '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
            }
            alt={profile.display_name}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border border-pink-400/40 shrink-0"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-white">
                {profile.display_name}
              </h1>
              <span className="text-xs font-mono text-cyan-300">
                @{profile.username}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-violet-200/80 max-w-xl leading-relaxed">
              {profile.bio || 'Creator at Grand Line Academy.'}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-violet-300/75 font-mono-tabular">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-pink-400" />
                Joined {new Date(profile.created_at).toLocaleDateString()}
              </span>
              <button
                type="button"
                onClick={() => setFollowListModal('followers')}
                className="hover:text-white cursor-pointer"
              >
                <strong className="text-white">{profile.stats.followers_count}</strong>{' '}
                Followers
              </button>
              <button
                type="button"
                onClick={() => setFollowListModal('following')}
                className="hover:text-white cursor-pointer"
              >
                <strong className="text-white">{profile.stats.following_count}</strong>{' '}
                Following
              </button>
              <span>
                <strong className="text-pink-300">{profile.stats.total_likes}</strong>{' '}
                Total Likes
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isOwner ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditDisplayName(profile.display_name);
                  setEditBio(profile.bio);
                  setEditAvatar(profile.avatar_url);
                  setEditOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D1438] border border-violet-400/25 text-xs font-semibold text-white hover:border-pink-400/40 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('studio')}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white hover:from-pink-400 hover:to-violet-500 cursor-pointer"
              >
                Creator Studio
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleFollow}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                profile.is_following
                  ? 'bg-[#1D1438] border border-violet-400/30 text-violet-100'
                  : 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{profile.is_following ? 'Following' : 'Follow'}</span>
            </button>
          )}
        </div>
      </section>

      {/* 6 Profile Tabs */}
      <div className="flex flex-wrap gap-1 p-1 glass-panel rounded-xl w-fit">
        {(
          [
            ['overview', 'Overview'],
            ['projects', `Projects (${projects.length})`],
            ['snippets', `Code Snippets (${snippets.length})`],
            ['resources', 'Resources'],
            ['activity', 'Activity'],
            ['about', 'About'],
          ] as [ProfileTab, string][]
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              activeTab === tab
                ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                : 'text-violet-300/75 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-4 gap-3.5 font-mono-tabular">
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Published Projects</p>
              <p className="text-xl font-bold text-white mt-1">
                {profile.stats.projects_count}
              </p>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Total Likes</p>
              <p className="text-xl font-bold text-pink-400 mt-1">
                {profile.stats.total_likes}
              </p>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Project Views</p>
              <p className="text-xl font-bold text-cyan-300 mt-1">
                {profile.stats.total_views}
              </p>
            </div>
            <div className="p-4 rounded-xl glass-panel">
              <p className="text-[11px] text-violet-300/70">Academy Lessons</p>
              <p className="text-xl font-bold text-violet-200 mt-1">
                {profile.stats.completed_lessons} / {ACADEMY_LESSONS.length}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.slice(0, 6).map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.length === 0 ? (
            <p className="text-sm text-violet-300/70 col-span-3 py-8 text-center">
              No projects published yet.
            </p>
          ) : (
            projects.map((p) => <ProjectCard key={p.id} project={p} />)
          )}
        </div>
      )}

      {activeTab === 'snippets' && (
        <div className="grid md:grid-cols-2 gap-4">
          {snippets.length === 0 ? (
            <p className="text-sm text-violet-300/70 col-span-2 py-8 text-center">
              No code snippets saved yet.
            </p>
          ) : (
            snippets.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl glass-panel flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white truncate">
                    {s.title}
                  </h3>
                  <p className="text-xs text-violet-300/70 mt-0.5 truncate">
                    {s.description || 'HTML/CSS/JS snippet'}
                  </p>
                </div>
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-white hover:border-pink-400/40 shrink-0 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Open</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'resources' && (
        <div className="grid md:grid-cols-2 gap-4">
          {LEARNING_RESOURCES.map((res) => (
            <div
              key={res.id}
              className="p-4 rounded-xl glass-panel flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs text-cyan-300">{res.category}</p>
                <h3 className="text-sm font-semibold text-white mt-0.5">
                  {res.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('playground', {
                    playgroundSeed: {
                      title: res.title,
                      html: res.html,
                      css: res.css,
                      js: res.js,
                    },
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-white hover:border-pink-400/40 shrink-0 cursor-pointer"
              >
                Try Code
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="space-y-3">
          {recentComments.length === 0 ? (
            <p className="text-sm text-violet-300/70 py-8 text-center">
              No public activity yet.
            </p>
          ) : (
            recentComments.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate('project', { projectId: c.project_id })}
                className="w-full text-left p-4 rounded-xl glass-panel hover:border-pink-400/35 cursor-pointer"
              >
                <p className="text-xs text-violet-300/70">
                  Commented on{' '}
                  <strong className="text-white">{c.project_title}</strong> ·{' '}
                  {new Date(c.created_at).toLocaleDateString()}
                </p>
                <p className="text-xs sm:text-sm text-violet-100 mt-1">{c.body}</p>
              </button>
            ))
          )}
        </div>
      )}

      {activeTab === 'about' && (
        <div className="p-5 rounded-2xl glass-panel space-y-4 max-w-2xl">
          <h2 className="font-display text-lg font-bold text-white">
            About {profile.display_name}
          </h2>
          <p className="text-sm text-violet-100 leading-relaxed">
            {profile.bio || 'No biography added yet.'}
          </p>
          <div className="pt-3 border-t border-violet-400/15 text-xs text-violet-300/75 space-y-1 font-mono-tabular">
            <p>Username: @{profile.username}</p>
            <p>Role: {profile.role}</p>
            <p>
              Completed HTML Academy Lessons: {completedLessons.length} of{' '}
              {ACADEMY_LESSONS.length}
            </p>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-[#070510]/85 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md rounded-2xl glass-panel p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="text-violet-300/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-violet-200 mb-1">
                Display Name
              </label>
              <input
                type="text"
                required
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-violet-200 mb-1">
                Biography
              </label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-violet-200">
                  Avatar
                </label>
                <label className="inline-flex items-center gap-1 text-xs text-pink-400 cursor-pointer hover:underline">
                  <Upload className="w-3 h-3" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadAvatar(e.target.files?.[0])}
                  />
                </label>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_AVATARS.map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setEditAvatar(item.url)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                      editAvatar === item.url
                        ? 'border-pink-400'
                        : 'border-violet-400/20'
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 text-xs text-violet-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Followers / Following Modal */}
      {followListModal && (
        <div className="fixed inset-0 z-50 bg-[#070510]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl glass-panel p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white capitalize">
                {followListModal}
              </h2>
              <button
                type="button"
                onClick={() => setFollowListModal(null)}
                className="text-violet-300/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {(followListModal === 'followers' ? followers : following).length === 0 ? (
              <p className="text-xs text-violet-300/65">No users in this list yet.</p>
            ) : (
              <div className="space-y-2">
                {(followListModal === 'followers' ? followers : following).map(
                  (u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setFollowListModal(null);
                        navigate('profile', { username: u.username });
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-[#0D081D] border border-violet-400/20 flex items-center gap-3 hover:border-pink-400/40 cursor-pointer"
                    >
                      <img
                        src={
                          u.avatar_url ||
                          '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
                        }
                        alt={u.display_name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-sm font-medium text-white">
                          {u.display_name}
                        </p>
                        <p className="text-xs text-violet-300/70">@{u.username}</p>
                      </div>
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
