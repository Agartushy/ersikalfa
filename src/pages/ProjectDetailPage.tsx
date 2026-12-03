import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Code2,
  Copy,
  Eye,
  Flag,
  FolderPlus,
  Heart,
  MessageSquare,
  Pencil,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, buildSandboxedSrcDoc } from '../lib/api';
import { ProjectCard } from '../components/ProjectCard';
import type { CollectionItem, CommentItem, ProjectItem } from '../types';

export function ProjectDetailPage() {
  const { user, selectedProjectId, navigate } = useAuth();
  const [project, setProject] = useState<ProjectItem | null>(null);
  const [related, setRelated] = useState<ProjectItem[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'preview' | 'html' | 'css' | 'js'>('preview');
  const [copied, setCopied] = useState(false);

  const [commentBody, setCommentBody] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [commentSort, setCommentSort] = useState<'newest' | 'likes' | 'oldest'>('newest');

  const [reportTarget, setReportTarget] = useState<{
    type: 'project' | 'comment';
    id: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const [collectionMenuOpen, setCollectionMenuOpen] = useState(false);

  const loadProject = useCallback(async () => {
    if (!selectedProjectId) return;
    setError(null);
    try {
      const res = await apiFetch<{ project: ProjectItem; related: ProjectItem[] }>(
        `/api/projects/${selectedProjectId}`
      );
      setProject(res.project);
      setRelated(res.related);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load project.');
    }
  }, [selectedProjectId]);

  const loadComments = useCallback(async () => {
    if (!selectedProjectId) return;
    try {
      const res = await apiFetch<{ comments: CommentItem[] }>(
        `/api/projects/${selectedProjectId}/comments?sort=${commentSort}`
      );
      setComments(res.comments);
    } catch {
      // Ignore
    }
  }, [selectedProjectId, commentSort]);

  useEffect(() => {
    loadProject();
    if (selectedProjectId) {
      apiFetch(`/api/projects/${selectedProjectId}/view`, { method: 'POST' }).catch(
        () => {}
      );
    }
  }, [loadProject, selectedProjectId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ collections: CollectionItem[] }>('/api/library')
      .then((res) => setCollections(res.collections))
      .catch(() => {});
  }, [user]);

  const srcDoc = useMemo(() => {
    if (!project) return '';
    return buildSandboxedSrcDoc(project.html_code, project.css_code, project.js_code);
  }, [project]);

  const handleCopyCode = async () => {
    if (!project) return;
    await navigator.clipboard.writeText(srcDoc);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleLike = async () => {
    if (!user || !project) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ liked: boolean; likes_count: number }>(
      `/api/projects/${project.id}/like`,
      { method: 'POST' }
    );
    setProject((prev) =>
      prev ? { ...prev, viewer_liked: res.liked, likes_count: res.likes_count } : null
    );
  };

  const handleBookmark = async () => {
    if (!user || !project) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ bookmarked: boolean; bookmarks_count: number }>(
      `/api/projects/${project.id}/bookmark`,
      { method: 'POST' }
    );
    setProject((prev) =>
      prev
        ? {
            ...prev,
            viewer_bookmarked: res.bookmarked,
            bookmarks_count: res.bookmarks_count,
          }
        : null
    );
  };

  const handleFollowAuthor = async () => {
    if (!user || !project) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ following: boolean }>(
      `/api/profiles/${project.author.id}/follow`,
      { method: 'POST' }
    );
    setProject((prev) =>
      prev
        ? { ...prev, author: { ...prev.author, is_following: res.following } }
        : null
    );
  };

  const handleAddToCollection = async (collectionId: string) => {
    if (!project) return;
    await apiFetch(`/api/collections/${collectionId}/items`, {
      method: 'POST',
      body: JSON.stringify({ project_id: project.id }),
    });
    setCollectionMenuOpen(false);
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !project) {
      navigate('login');
      return;
    }
    if (!commentBody.trim()) return;
    await apiFetch(`/api/projects/${project.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        body: commentBody.trim(),
        parent_id: replyToId,
      }),
    });
    setCommentBody('');
    setReplyToId(null);
    loadComments();
  };

  const handleLikeComment = async (commentId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    const res = await apiFetch<{ liked: boolean; likes_count: number }>(
      `/api/comments/${commentId}/like`,
      { method: 'POST' }
    );
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? { ...c, viewer_liked: res.liked, likes_count: res.likes_count }
          : c
      )
    );
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    await apiFetch(`/api/comments/${commentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ body: editBody }),
    });
    setEditingCommentId(null);
    loadComments();
  };

  const handleDeleteComment = async (commentId: string) => {
    await apiFetch(`/api/comments/${commentId}`, { method: 'DELETE' });
    loadComments();
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify({
        target_type: reportTarget.type,
        target_id: reportTarget.id,
        reason: reportReason,
      }),
    });
    setReportStatus('Report submitted for moderation review.');
    setTimeout(() => {
      setReportTarget(null);
      setReportReason('');
      setReportStatus(null);
    }, 1500);
  };

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-base font-semibold text-pink-400">{error}</p>
        <button
          type="button"
          onClick={() => navigate('community')}
          className="px-4 py-2 rounded-lg bg-[#1D1438] border border-violet-400/30 text-xs text-white cursor-pointer"
        >
          Back to Community
        </button>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-[980px] mx-auto px-4 py-10">
        <div className="h-96 rounded-2xl glass-panel animate-pulse" />
      </div>
    );
  }

  const rootComments = comments.filter((c) => !c.parent_id);
  const repliesByParent = new Map<string, CommentItem[]>();
  for (const c of comments) {
    if (c.parent_id) {
      const list = repliesByParent.get(c.parent_id) || [];
      list.push(c);
      repliesByParent.set(c.parent_id, list);
    }
  }

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      {/* Project Header */}
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-violet-300/75">
            <span className="text-cyan-300 font-medium">{project.category}</span>
            <span>·</span>
            <span className="font-mono-tabular">
              Published {new Date(project.created_at).toLocaleDateString()}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-mono-tabular">
              <Eye className="w-3.5 h-3.5" />
              {project.views_count} views
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {project.title}
          </h1>
          <p className="text-xs sm:text-sm text-violet-200/80 max-w-2xl">
            {project.description}
          </p>
          {project.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs font-mono text-pink-300/80 pt-1">
              {project.tags.map((t) => (
                <span key={t}>#{t}</span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLike}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              project.viewer_liked
                ? 'bg-pink-500/20 border-pink-400/50 text-pink-300'
                : 'bg-[#1D1438] border-violet-400/25 text-violet-100 hover:border-pink-400/40'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${project.viewer_liked ? 'fill-current' : ''}`}
            />
            <span className="font-mono-tabular">{project.likes_count}</span>
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              project.viewer_bookmarked
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-[#1D1438] border-violet-400/25 text-violet-100 hover:border-cyan-400/40'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${project.viewer_bookmarked ? 'fill-current' : ''}`}
            />
            <span className="font-mono-tabular">{project.bookmarks_count}</span>
          </button>

          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setCollectionMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D1438] border border-violet-400/25 text-xs text-violet-100 hover:border-pink-400/40 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Collection</span>
              </button>
              {collectionMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl glass-panel p-1.5 z-40">
                  {collections.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => navigate('library')}
                      className="w-full text-left px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/15 rounded-lg cursor-pointer"
                    >
                      Create a collection in Library
                    </button>
                  ) : (
                    collections.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleAddToCollection(c.id)}
                        className="w-full text-left px-3 py-2 text-xs text-violet-100 hover:bg-violet-500/15 rounded-lg cursor-pointer"
                      >
                        + {c.name}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D1438] border border-violet-400/25 text-xs text-violet-100 hover:border-cyan-400/40 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-cyan-300" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate('playground', {
                playgroundSeed: {
                  title: project.title,
                  html: project.html_code,
                  css: project.css_code,
                  js: project.js_code,
                  projectId: project.id,
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-semibold hover:from-pink-400 hover:to-violet-500 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Open in Playground</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setReportTarget({ type: 'project', id: project.id })}
              className="p-2 rounded-xl bg-[#1D1438] border border-violet-400/25 text-violet-300 hover:text-pink-400 cursor-pointer"
              title="Report project"
              aria-label="Report project"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Creator Bar */}
      <div className="p-4 rounded-2xl glass-panel flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() =>
            navigate('profile', { username: project.author.username })
          }
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <img
            src={
              project.author.avatar_url ||
              '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
            }
            alt={project.author.display_name}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-violet-400/30"
          />
          <div>
            <p className="text-sm font-semibold text-white">
              {project.author.display_name}
            </p>
            <p className="text-xs text-violet-300/70">@{project.author.username}</p>
          </div>
        </button>

        {user?.id !== project.author.id && (
          <button
            type="button"
            onClick={handleFollowAuthor}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              project.author.is_following
                ? 'bg-[#1D1438] border border-violet-400/30 text-violet-100'
                : 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{project.author.is_following ? 'Following' : 'Follow Creator'}</span>
          </button>
        )}
      </div>

      {/* Sandboxed Live Preview & Source Code Switcher */}
      <div className="rounded-2xl glass-panel overflow-hidden">
        <div className="px-4 py-2.5 border-b border-violet-400/15 flex items-center gap-2 bg-[#130D24]/85">
          {(
            [
              ['preview', 'Live Preview (Sandboxed)'],
              ['html', 'HTML'],
              ['css', 'CSS'],
              ['js', 'JavaScript'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                viewMode === mode
                  ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                  : 'text-violet-300/75 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {viewMode === 'preview' ? (
          <iframe
            title={project.title}
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="w-full h-[460px] bg-white border-0"
          />
        ) : (
          <pre className="p-5 overflow-auto max-h-[460px] bg-[#0D081D] text-xs font-mono text-cyan-100 leading-relaxed">
            <code>
              {viewMode === 'html'
                ? project.html_code
                : viewMode === 'css'
                  ? project.css_code || '/* No CSS */'
                  : project.js_code || '// No JavaScript'}
            </code>
          </pre>
        )}
      </div>

      {/* Comments Section */}
      <section className="grid lg:grid-cols-12 gap-6 pt-2">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-pink-400" />
              <span>Discussion ({comments.length})</span>
            </h2>
            <select
              value={commentSort}
              onChange={(e) =>
                setCommentSort(e.target.value as 'newest' | 'likes' | 'oldest')
              }
              className="px-3 py-1.5 rounded-lg bg-[#130D24] border border-violet-400/25 text-xs text-violet-100"
            >
              <option value="newest">Newest First</option>
              <option value="likes">Most Liked</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          <form onSubmit={handlePostComment} className="space-y-2.5">
            {replyToId && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#1D1438] text-xs text-violet-200">
                <span>Replying to comment</span>
                <button
                  type="button"
                  onClick={() => setReplyToId(null)}
                  className="text-pink-400 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
            <textarea
              rows={3}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder={
                user
                  ? 'Share feedback, questions, or tips...'
                  : 'Sign in to join the conversation...'
              }
              className="w-full px-4 py-3 rounded-xl bg-[#130D24]/90 border border-violet-400/25 text-xs sm:text-sm text-white placeholder:text-violet-300/50 focus:outline-none focus:border-pink-400"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-semibold hover:from-pink-400 hover:to-violet-500 cursor-pointer"
              >
                {replyToId ? 'Post Reply' : 'Post Comment'}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {rootComments.length === 0 ? (
              <p className="text-xs text-violet-300/60 py-4">
                No comments yet. Be the first to share feedback!
              </p>
            ) : (
              rootComments.map((c) => {
                const replies = repliesByParent.get(c.id) || [];
                const canModify =
                  user && (user.id === c.author_id || user.role === 'admin');
                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl glass-panel space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigate('profile', { username: c.author.username })
                        }
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <img
                          src={
                            c.author.avatar_url ||
                            '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
                          }
                          alt={c.author.display_name}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-full object-cover"
                        />
                        <span className="text-xs font-semibold text-white">
                          {c.author.display_name}
                        </span>
                        <span className="text-[11px] text-violet-300/60 font-mono-tabular">
                          {new Date(c.created_at).toLocaleDateString()}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 text-xs text-violet-300/70">
                        <button
                          type="button"
                          onClick={() => handleLikeComment(c.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            c.viewer_liked ? 'text-pink-400' : 'hover:text-white'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              c.viewer_liked ? 'fill-current' : ''
                            }`}
                          />
                          <span className="font-mono-tabular">{c.likes_count}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyToId(c.id)}
                          className="hover:text-white cursor-pointer"
                        >
                          Reply
                        </button>
                        {canModify && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(c.id);
                                setEditBody(c.body);
                              }}
                              className="hover:text-white cursor-pointer"
                              aria-label="Edit comment"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(c.id)}
                              className="hover:text-pink-400 cursor-pointer"
                              aria-label="Delete comment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {user && (
                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({ type: 'comment', id: c.id })
                            }
                            className="hover:text-pink-400 cursor-pointer"
                            aria-label="Report comment"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {editingCommentId === c.id ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editBody}
                          onChange={(e) => setEditBody(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-[#0D081D] border border-violet-400/25 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveCommentEdit(c.id)}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 text-xs font-semibold text-[#070510] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs sm:text-sm text-violet-100 leading-relaxed">
                        {c.body}
                      </p>
                    )}

                    {/* Nested Replies */}
                    {replies.length > 0 && (
                      <div className="pl-4 pt-2 space-y-2 border-t border-violet-400/15">
                        {replies.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-lg bg-[#0D081D]/80 border border-violet-400/15 space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-white">
                                {r.author.display_name}
                              </span>
                              <div className="flex items-center gap-2 text-violet-300/65">
                                <button
                                  type="button"
                                  onClick={() => handleLikeComment(r.id)}
                                  className={`inline-flex items-center gap-1 cursor-pointer ${
                                    r.viewer_liked ? 'text-pink-400' : ''
                                  }`}
                                >
                                  <Heart className="w-3 h-3" />
                                  <span>{r.likes_count}</span>
                                </button>
                                {(user?.id === r.author_id ||
                                  user?.role === 'admin') && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(r.id)}
                                    className="hover:text-pink-400 cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-violet-200/85">{r.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Related Projects */}
        <aside className="lg:col-span-4 space-y-3.5">
          <h2 className="font-display text-base font-bold text-white">
            Related Projects
          </h2>
          <div className="space-y-3.5">
            {related.map((item) => (
              <ProjectCard key={item.id} project={item} />
            ))}
          </div>
        </aside>
      </section>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-[#070510]/85 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-2xl glass-panel p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-white">
              Report Content
            </h3>
            {reportStatus ? (
              <p className="text-xs text-cyan-300">{reportStatus}</p>
            ) : (
              <>
                <textarea
                  rows={3}
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe why this content should be reviewed..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportTarget(null)}
                    className="px-3 py-1.5 text-xs text-violet-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    Submit Report
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
