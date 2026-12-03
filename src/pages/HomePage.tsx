import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Code2,
  Compass,
  FileCode2,
  GraduationCap,
  Layers,
  LayoutGrid,
  Play,
  Sparkles,
  Terminal,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import {
  ACADEMY_LESSONS,
  LEARNING_RESOURCES,
  MENTORS,
} from '../data/curriculum';
import { ProjectCard } from '../components/ProjectCard';
import type { CreatorSummary, ProjectItem } from '../types';

export function HomePage() {
  const { user, navigate } = useAuth();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [creators, setCreators] = useState<CreatorSummary[]>([]);

  useEffect(() => {
    apiFetch<{ projects: ProjectItem[] }>('/api/projects?sort=popular&limit=3')
      .then((res) => setProjects(res.projects))
      .catch(() => {});
    apiFetch<{ creators: CreatorSummary[] }>('/api/creators?sort=reputation')
      .then((res) => setCreators(res.creators.slice(0, 4)))
      .catch(() => {});
  }, []);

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
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...p, viewer_liked: res.liked, likes_count: res.likes_count }
            : p
        )
      );
    } catch {
      // Ignore transient error
    }
  };

  const handleBookmark = async (projectId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    try {
      const res = await apiFetch<{
        bookmarked: boolean;
        bookmarks_count: number;
      }>(`/api/projects/${projectId}/bookmark`, { method: 'POST' });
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
    } catch {
      // Ignore transient error
    }
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 py-10 space-y-12">
      {/* HERO SECTION */}
      <section className="rounded-2xl glass-panel p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-pink-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-cyan-400/10 blur-3xl pointer-events-none" />

        <div className="relative grid md:grid-cols-12 gap-8 items-center">
          {/* Hero Copy Left */}
          <div className="md:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
              <span className="px-2.5 py-1 rounded-md bg-pink-500/15 text-pink-300 border border-pink-400/25">
                HTML5 Academy
              </span>
              <span className="px-2.5 py-1 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                Live Sandbox
              </span>
              <span className="px-2.5 py-1 rounded-md bg-violet-500/20 text-violet-200 border border-violet-400/25">
                Creator Hub
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white leading-[1.1] text-balance">
              Create Your Own Website with HTML
            </h1>

            <p className="text-sm sm:text-base text-violet-200/80 leading-relaxed max-w-xl">
              Explore the world of web development through interactive lessons, practical examples, and your own creative projects.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('academy')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-sm font-semibold text-white hover:from-pink-400 hover:to-violet-500 transition-all shadow-lg shadow-pink-500/20 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Start Learning</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('resources')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D1438]/85 border border-violet-400/30 text-sm font-semibold text-violet-100 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-cyan-300" />
                <span>Explore Resources</span>
              </button>
            </div>
          </div>

          {/* Layered Anime Character Illustrations + Floating Info Cards Right */}
          <div className="md:col-span-5 relative min-h-[290px] flex items-center justify-center">
            <div className="relative w-full max-w-[330px] h-[285px]">
              {/* Secondary Back Character */}
              <div className="absolute right-1 top-3 w-36 h-44 rounded-xl overflow-hidden border border-violet-400/30 shadow-xl animate-float-delayed">
                <img
                  src="/gallery/ronoroa%20zoro.jpg"
                  alt="Roronoa Zoro Mentor"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070510]/80 via-transparent to-transparent" />
              </div>

              {/* Accent Character Bottom-Left */}
              <div className="absolute left-0 bottom-5 w-28 h-36 rounded-xl overflow-hidden border border-cyan-400/35 shadow-xl animate-float-delayed">
                <img
                  src="/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art%20Gallery.jpg"
                  alt="Mikasa Ackerman Mentor"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070510]/75 via-transparent to-transparent" />
              </div>

              {/* Primary Center Foreground Character */}
              <div className="absolute left-12 top-6 w-44 h-56 rounded-2xl overflow-hidden border-2 border-pink-400/45 shadow-2xl shadow-pink-500/15 animate-float-slow">
                <img
                  src="/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg"
                  alt="Monkey D. Luffy Mentor"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070510]/85 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3">
                  <p className="text-[10px] font-mono text-pink-300">CAPTAIN MENTOR</p>
                  <p className="text-xs font-semibold text-white">Monkey D. Luffy</p>
                </div>
              </div>

              {/* Floating Info Card 1 */}
              <div className="absolute top-0 left-3 px-3 py-1.5 rounded-lg bg-[#130D24]/95 border border-pink-400/35 shadow-lg animate-float-slow">
                <p className="text-[10px] font-mono text-pink-300">&lt;main&gt;</p>
                <p className="text-[11px] font-medium text-white">Semantic HTML5</p>
              </div>

              {/* Floating Info Card 2 */}
              <div className="absolute bottom-0 right-1 px-3 py-2 rounded-lg bg-[#130D24]/95 border border-cyan-400/35 shadow-lg animate-float-delayed">
                <p className="text-[10px] font-mono text-cyan-300">SANDBOXED</p>
                <p className="text-[11px] font-medium text-white">Live CodeMirror IDE</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: HTML — THE FOUNDATION OF EVERY WEBSITE */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-pink-400 uppercase tracking-wider">
              01 · Core Markup
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              HTML — The Foundation of Every Website
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('html-reference')}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>HTML Reference</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3.5">
          {[
            {
              icon: LayoutGrid,
              tag: '<header> <main> <footer>',
              title: 'Semantic Structure',
              desc: 'Organize documents with meaningful landmarks that assistive tools and search engines understand.',
              accent: 'text-pink-400',
            },
            {
              icon: FileCode2,
              tag: '<form> <label> <input>',
              title: 'Accessible Controls',
              desc: 'Build clean interactive forms with native validation, keyboard navigation, and paired labels.',
              accent: 'text-cyan-300',
            },
            {
              icon: Layers,
              tag: '<figure> <article> <details>',
              title: 'Modern Components',
              desc: 'Use native disclosure widgets, media containers, and crisp cards with minimal JavaScript.',
              accent: 'text-violet-300',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl glass-panel p-4 space-y-2 hover:border-pink-400/35 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <Icon className={`w-4 h-4 ${item.accent}`} />
                  <span className="font-mono text-[10px] text-violet-300/70">
                    {item.tag}
                  </span>
                </div>
                <h3 className="font-display text-sm font-semibold text-white">
                  {item.title}
                </h3>
                <p className="text-xs text-violet-200/70 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: YOUR DEVELOPER TOOLKIT */}
      <section className="space-y-4">
        <div>
          <p className="text-[11px] font-medium text-cyan-300 uppercase tracking-wider">
            02 · Integrated Workspace
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
            Your Developer Toolkit
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              icon: Code2,
              title: 'CodeMirror 6 Editor',
              desc: 'HTML, CSS, and JS tabs with syntax colors, line numbers, and instant sandbox rendering.',
              target: 'playground' as const,
              color: 'text-pink-400',
            },
            {
              icon: Terminal,
              title: 'Safe Live Iframe',
              desc: 'Run user-authored code in an isolated sandboxed iframe without risking the parent app.',
              target: 'playground' as const,
              color: 'text-cyan-300',
            },
            {
              icon: Bot,
              title: 'AI Mentor Chat',
              desc: 'Review markup, debug flexbox bugs, and ask questions with pasted code context.',
              target: 'ai-assistant' as const,
              color: 'text-violet-300',
            },
            {
              icon: Compass,
              title: 'Creator Publishing',
              desc: 'Ship full HTML pages, fork community templates, and collect likes and bookmarks.',
              target: 'community' as const,
              color: 'text-pink-300',
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.title}
                type="button"
                onClick={() => navigate(tool.target)}
                className="text-left rounded-xl glass-panel p-4 space-y-2 hover:border-cyan-400/35 transition-colors cursor-pointer"
              >
                <Icon className={`w-4 h-4 ${tool.color}`} />
                <h3 className="font-display text-sm font-semibold text-white">
                  {tool.title}
                </h3>
                <p className="text-xs text-violet-200/70 leading-relaxed">
                  {tool.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE LEARNING */}
      <section className="rounded-2xl glass-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-pink-400 uppercase tracking-wider">
              03 · Practice Live
            </p>
            <h2 className="font-display text-xl font-bold text-white mt-0.5">
              Interactive Learning
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('playground')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white hover:from-pink-400 hover:to-violet-500 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Launch Playground</span>
          </button>
        </div>

        <div className="grid md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-7 rounded-xl bg-[#090614] border border-violet-400/20 p-4 font-mono text-xs text-violet-100 space-y-1.5 overflow-x-auto">
            <p className="text-[10px] text-violet-300/60 pb-1 border-b border-violet-400/15">
              index.html · Starter Snippet
            </p>
            <pre className="leading-relaxed text-[11px] sm:text-xs text-cyan-200">
{`<main class="academy-card">
  <h1>Build Clean Semantic HTML</h1>
  <p>Edit live code and preview instantly.</p>
  <button type="button">Run Example</button>
</main>`}
            </pre>
          </div>

          <div className="md:col-span-5 rounded-xl glass-panel-soft p-4 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={MENTORS[0].avatar}
                alt={MENTORS[0].name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-xl object-cover border border-pink-400/35 shrink-0"
              />
              <div>
                <p className="text-xs font-semibold text-white">
                  {MENTORS[0].name}
                </p>
                <p className="text-[11px] text-pink-300">{MENTORS[0].title}</p>
              </div>
            </div>
            <p className="text-xs text-violet-200/80 italic leading-relaxed">
              "{MENTORS[0].quote}"
            </p>
            <button
              type="button"
              onClick={() => navigate('academy')}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Open Lesson 01</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 4: HTML LEARNING ROADMAP */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-violet-300 uppercase tracking-wider">
              04 · Step-by-Step Curriculum
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              HTML Learning Roadmap
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('academy')}
            className="text-xs font-medium text-pink-400 hover:text-pink-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>All Lessons</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {ACADEMY_LESSONS.map((lesson) => {
            const mentor = MENTORS.find((m) => m.id === lesson.mentorId);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => navigate('academy')}
                className="text-left rounded-xl glass-panel p-3.5 flex flex-col justify-between gap-3 hover:border-pink-400/40 transition-colors cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
                    <span>STEP 0{lesson.order}</span>
                    <span>{lesson.duration}</span>
                  </div>
                  <h3 className="font-display text-xs font-semibold text-white leading-snug">
                    {lesson.title}
                  </h3>
                </div>
                {mentor && (
                  <div className="flex items-center gap-2 pt-2 border-t border-violet-400/15">
                    <img
                      src={mentor.avatar}
                      alt={mentor.name}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span className="text-[11px] text-violet-200/75 truncate">
                      {mentor.name}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 5: POPULAR RESOURCES */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-cyan-300 uppercase tracking-wider">
              05 · Templates & Cheatsheets
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              Popular Resources
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('resources')}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Browse Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          {LEARNING_RESOURCES.map((res) => (
            <div
              key={res.id}
              className="rounded-xl glass-panel p-4 flex flex-col justify-between gap-3 hover:border-cyan-400/35 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-pink-400 font-medium">{res.category}</span>
                  <span className="font-mono text-violet-300/70">
                    {res.level} · {res.readTime}
                  </span>
                </div>
                <h3 className="font-display text-sm font-semibold text-white">
                  {res.title}
                </h3>
                <p className="text-xs text-violet-200/70 leading-relaxed">
                  {res.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-violet-400/15">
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
                  className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Open Starter in IDE</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 6: AI CODING ASSISTANT */}
      <section className="rounded-2xl glass-panel p-5 sm:p-6">
        <div className="grid md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-8 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-pink-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>06 · AI Mentorship</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              AI Coding Assistant
            </h2>
            <p className="text-xs sm:text-sm text-violet-200/75 leading-relaxed max-w-xl">
              Debug tricky CSS layouts, validate semantic markup, and ask anime mentors for clear code examples tailored to your snippet.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => navigate('ai-assistant')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white hover:from-pink-400 hover:to-violet-500 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Ask AI Mentor</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-4 flex items-center justify-end gap-2">
            {MENTORS.slice(0, 4).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => navigate('ai-assistant')}
                title={`Ask ${m.name}`}
                className="w-12 h-12 rounded-xl overflow-hidden border border-violet-400/30 hover:border-pink-400/60 transition-colors cursor-pointer shrink-0"
              >
                <img
                  src={m.avatar}
                  alt={m.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: COMMUNITY PROJECTS */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-pink-400 uppercase tracking-wider">
              07 · Live HTML Publications
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              Community Projects
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('community')}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>View Community</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onLikeToggle={handleLike}
              onBookmarkToggle={handleBookmark}
            />
          ))}
        </div>
      </section>

      {/* SECTION 8: FEATURED CREATORS */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-violet-300 uppercase tracking-wider">
              08 · Community Builders
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              Featured Creators
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('creators')}
            className="text-xs font-medium text-pink-400 hover:text-pink-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Creator Rankings</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {creators.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate('profile', { username: c.username })}
              className="text-left rounded-xl glass-panel p-3.5 flex items-center gap-3 hover:border-pink-400/35 transition-colors cursor-pointer"
            >
              <img
                src={
                  c.avatar_url ||
                  '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
                }
                alt={c.display_name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-violet-400/30 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {c.display_name}
                </p>
                <p className="text-[11px] text-violet-300/70 truncate">
                  @{c.username}
                </p>
                <p className="text-[10px] font-mono-tabular text-cyan-300 mt-0.5">
                  {c.projects_count} builds · {c.total_likes} likes
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
