import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Code2, Play, Sparkles } from 'lucide-react';
import CodeMirror from '@uiw/react-codemirror';
import { html } from '@codemirror/lang-html';
import { oneDark } from '@codemirror/theme-one-dark';
import { useAuth } from '../context/AuthContext';
import { apiFetch, buildSandboxedSrcDoc } from '../lib/api';
import { ACADEMY_LESSONS, MENTORS } from '../data/curriculum';

export function AcademyPage() {
  const { user, navigate } = useAuth();
  const [activeLessonId, setActiveLessonId] = useState(ACADEMY_LESSONS[0].id);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [lessonHtml, setLessonHtml] = useState(ACADEMY_LESSONS[0].starterHtml);
  const [lessonCss, setLessonCss] = useState(ACADEMY_LESSONS[0].starterCss);
  const [lessonJs, setLessonJs] = useState(ACADEMY_LESSONS[0].starterJs);
  const [savingProgress, setSavingProgress] = useState(false);

  const activeLesson = useMemo(
    () => ACADEMY_LESSONS.find((l) => l.id === activeLessonId) || ACADEMY_LESSONS[0],
    [activeLessonId]
  );

  const mentor = useMemo(
    () => MENTORS.find((m) => m.id === activeLesson.mentorId) || MENTORS[0],
    [activeLesson.mentorId]
  );

  useEffect(() => {
    setLessonHtml(activeLesson.starterHtml);
    setLessonCss(activeLesson.starterCss);
    setLessonJs(activeLesson.starterJs);
  }, [activeLesson]);

  useEffect(() => {
    if (!user) {
      setCompletedIds(new Set());
      return;
    }
    apiFetch<{ progress: { lesson_id: string }[] }>('/api/learning-progress')
      .then((res) => {
        setCompletedIds(new Set(res.progress.map((p) => p.lesson_id)));
      })
      .catch(() => {});
  }, [user]);

  const toggleCompleted = async (lessonId: string) => {
    if (!user) {
      navigate('login');
      return;
    }
    setSavingProgress(true);
    try {
      const res = await apiFetch<{ completed: boolean }>(
        '/api/learning-progress/toggle',
        {
          method: 'POST',
          body: JSON.stringify({ lesson_id: lessonId }),
        }
      );
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (res.completed) next.add(lessonId);
        else next.delete(lessonId);
        return next;
      });
    } catch {
      // Ignore
    } finally {
      setSavingProgress(false);
    }
  };

  const isCompleted = completedIds.has(activeLesson.id);
  const completionPct = Math.round(
    (completedIds.size / ACADEMY_LESSONS.length) * 100
  );

  const srcDoc = useMemo(
    () => buildSandboxedSrcDoc(lessonHtml, lessonCss, lessonJs),
    [lessonHtml, lessonCss, lessonJs]
  );

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-pink-400 uppercase tracking-wider mb-1">
            Structured HTML5 & CSS3 Curriculum
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Grand Line HTML Academy
          </h1>
          <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
            Practice each lesson live in the sandbox below, save your progress, or launch into the full CodeMirror IDE.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <p className="text-[11px] text-violet-300/70">Course Progress</p>
            <p className="font-mono-tabular text-xs font-semibold text-white">
              {completedIds.size} / {ACADEMY_LESSONS.length} ({completionPct}%)
            </p>
          </div>
          <div className="w-24 h-2 rounded-full bg-[#1D1438] overflow-hidden border border-violet-400/20">
            <div
              className="h-full bg-gradient-to-r from-pink-500 to-cyan-400 transition-all duration-200"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Curriculum Sidebar */}
        <aside className="lg:col-span-4 space-y-2">
          {ACADEMY_LESSONS.map((lesson) => {
            const active = lesson.id === activeLesson.id;
            const done = completedIds.has(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setActiveLessonId(lesson.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-2.5 ${
                  active
                    ? 'glass-panel border-pink-400/55'
                    : 'bg-[#130D24]/60 border-violet-400/15 hover:border-violet-400/35'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-violet-400/40 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-mono text-cyan-300/80">
                    {lesson.module} · {lesson.duration}
                  </p>
                  <p className="text-xs font-semibold text-white mt-0.5 leading-snug">
                    {lesson.order}. {lesson.title}
                  </p>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Lesson & Interactive Sandbox */}
        <div className="lg:col-span-8 space-y-4">
          {/* Mentor Dialogue Card */}
          <div className="p-4 rounded-2xl glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={mentor.avatar}
                alt={mentor.name}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl object-cover object-top shrink-0 border border-pink-400/35"
              />
              <div>
                <p className="text-[11px] font-medium text-pink-300">
                  Lesson Mentor · {mentor.name}
                </p>
                <p className="text-xs text-violet-100 mt-0.5 italic">
                  "{mentor.quote}"
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={savingProgress}
              onClick={() => toggleCompleted(activeLesson.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isCompleted
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'bg-[#1D1438] border border-violet-400/30 text-white hover:border-pink-400/50'
              }`}
            >
              {isCompleted ? 'Completed ✓' : 'Mark Complete'}
            </button>
          </div>

          {/* Lesson Explanation */}
          <div className="p-5 rounded-2xl glass-panel space-y-3.5">
            <h2 className="font-display text-xl font-bold text-white">
              {activeLesson.title}
            </h2>
            <p className="text-xs sm:text-sm text-violet-200/80 leading-relaxed">
              {activeLesson.explanation}
            </p>
            <div className="grid sm:grid-cols-2 gap-3.5 pt-1">
              <div className="p-3.5 rounded-xl bg-[#0D081D]/80 border border-violet-400/15">
                <h3 className="text-[11px] font-semibold text-cyan-300 mb-2">
                  Learning Objectives
                </h3>
                <ul className="space-y-1.5 text-xs text-violet-100/85">
                  {activeLesson.objectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <span className="text-pink-400">•</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 rounded-xl glass-panel-soft">
                <h3 className="text-[11px] font-semibold text-pink-300 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Practice Challenge</span>
                </h3>
                <p className="text-xs text-violet-100/85 leading-relaxed">
                  {activeLesson.challenge}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Lesson Code + Sandboxed Output */}
          <div className="rounded-2xl glass-panel overflow-hidden">
            <div className="px-4 py-2.5 border-b border-violet-400/15 bg-[#130D24]/90 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-violet-100">
                <Play className="w-3.5 h-3.5 text-cyan-300" />
                <span>Interactive HTML Sandbox</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLessonHtml(activeLesson.starterHtml);
                    setLessonCss(activeLesson.starterCss);
                    setLessonJs(activeLesson.starterJs);
                  }}
                  className="px-2.5 py-1 rounded-md text-xs text-violet-200 bg-[#1D1438] border border-violet-400/20 hover:text-white cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate('playground', {
                      playgroundSeed: {
                        title: activeLesson.title,
                        html: lessonHtml,
                        css: lessonCss,
                        js: lessonJs,
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-gradient-to-r from-pink-500 to-violet-600 text-white hover:from-pink-400 hover:to-violet-500 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Open in Playground</span>
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-violet-400/15">
              <div className="h-[320px] overflow-auto bg-[#0D081D]">
                <CodeMirror
                  value={lessonHtml}
                  height="320px"
                  theme={oneDark}
                  extensions={[html()]}
                  basicSetup={{ lineNumbers: true }}
                  onChange={(val) => setLessonHtml(val)}
                />
              </div>
              <div className="h-[320px] bg-white">
                <iframe
                  title="Lesson Live Preview"
                  sandbox="allow-scripts"
                  srcDoc={srcDoc}
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
