import { useEffect, useMemo, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FolderOpen,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, buildSandboxedSrcDoc } from '../lib/api';
import { PRESET_AVATARS, PROJECT_CATEGORIES } from '../data/curriculum';
import type { CodeSnippet, ProjectItem } from '../types';

const DEFAULT_HTML = `<main class="hero">
  <span class="tag">Grand Line Playground</span>
  <h1>Build Clean Semantic HTML</h1>
  <p>Edit HTML, CSS, or JavaScript on the left and watch your sandboxed preview update immediately.</p>
  <button id="pingBtn" type="button">Test Interaction</button>
  <p id="pingOut" class="out"></p>
</main>`;

const DEFAULT_CSS = `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #070510;
  color: #f3effc;
  font-family: system-ui, sans-serif;
  padding: 24px;
}
.hero {
  max-width: 520px;
  padding: 32px;
  border-radius: 16px;
  background: #130d24;
  border: 1px solid rgba(167, 139, 250, 0.25);
}
.tag {
  font-size: 12px;
  color: #f472b6;
  font-weight: 600;
}
h1 { margin: 8px 0 12px; font-size: 1.8rem; }
p { color: #c4b5fd; line-height: 1.6; }
button {
  margin-top: 16px;
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(90deg, #ec4899, #7c3aed);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
.out { margin-top: 12px; color: #22d3ee; font-family: monospace; font-size: 13px; }`;

const DEFAULT_JS = `const btn = document.getElementById('pingBtn');
const out = document.getElementById('pingOut');
let clicks = 0;
btn.addEventListener('click', () => {
  clicks += 1;
  out.textContent = 'Interactive event fired (' + clicks + 'x)';
});`;

type EditorTab = 'html' | 'css' | 'js';

export function PlaygroundPage() {
  const { user, playgroundSeed, navigate } = useAuth();
  const [activeTab, setActiveTab] = useState<EditorTab>('html');
  const [htmlCode, setHtmlCode] = useState(playgroundSeed?.html || DEFAULT_HTML);
  const [cssCode, setCssCode] = useState(playgroundSeed?.css || DEFAULT_CSS);
  const [jsCode, setJsCode] = useState(playgroundSeed?.js || DEFAULT_JS);
  const [projectTitle, setProjectTitle] = useState(
    playgroundSeed?.title || 'Untitled Grand Line Sketch'
  );
  const [splitPercent, setSplitPercent] = useState(50);
  const [runCounter, setRunCounter] = useState(0);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Publish modal state
  const [publishOpen, setPublishOpen] = useState(false);
  const [pubTitle, setPubTitle] = useState(projectTitle);
  const [pubDescription, setPubDescription] = useState('');
  const [pubCategory, setPubCategory] = useState<string>(PROJECT_CATEGORIES[0]);
  const [pubTags, setPubTags] = useState('html5, css, interactive');
  const [pubVisibility, setPubVisibility] = useState<'public' | 'private'>('public');
  const [pubCover, setPubCover] = useState(PRESET_AVATARS[0].url);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [savedProjects, setSavedProjects] = useState<ProjectItem[]>([]);
  const [savedSnippets, setSavedSnippets] = useState<CodeSnippet[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (playgroundSeed) {
      setHtmlCode(playgroundSeed.html);
      setCssCode(playgroundSeed.css);
      setJsCode(playgroundSeed.js);
      if (playgroundSeed.title) {
        setProjectTitle(playgroundSeed.title);
        setPubTitle(playgroundSeed.title);
      }
    }
  }, [playgroundSeed]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.min(75, Math.max(25, pct)));
    };
    const onMouseUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const srcDoc = useMemo(
    () => buildSandboxedSrcDoc(htmlCode, cssCode, jsCode),
    [htmlCode, cssCode, jsCode]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(srcDoc);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleReset = () => {
    setHtmlCode(DEFAULT_HTML);
    setCssCode(DEFAULT_CSS);
    setJsCode(DEFAULT_JS);
    setProjectTitle('Untitled Grand Line Sketch');
    setRunCounter((c) => c + 1);
  };

  const handleDownload = () => {
    const blob = new Blob([srcDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'sketch'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSnippet = async () => {
    if (!user) {
      navigate('login');
      return;
    }
    try {
      await apiFetch('/api/snippets', {
        method: 'POST',
        body: JSON.stringify({
          title: projectTitle || 'Saved Playground Snippet',
          description: 'Saved from Code Playground',
          html_code: htmlCode,
          css_code: cssCode,
          js_code: jsCode,
          tags: ['playground'],
          visibility: 'private',
        }),
      });
      setStatusMessage('Snippet saved to your profile library.');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const openImportModal = async () => {
    if (!user) {
      navigate('login');
      return;
    }
    setImportOpen(true);
    try {
      const [projRes, snipRes] = await Promise.all([
        apiFetch<{ projects: ProjectItem[] }>(`/api/projects?authorId=${user.id}`),
        apiFetch<{ snippets: CodeSnippet[] }>('/api/snippets'),
      ]);
      setSavedProjects(projRes.projects);
      setSavedSnippets(snipRes.snippets);
    } catch {
      // Ignore
    }
  };

  const handleUploadThumbnail = async (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch<{ url: string }>('/api/upload', {
          method: 'POST',
          body: JSON.stringify({
            bucket: 'thumbnails',
            dataUrl: String(reader.result),
          }),
        });
        setPubCover(res.url);
      } catch (err) {
        setPublishError(err instanceof Error ? err.message : 'Upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('login');
      return;
    }
    setPublishing(true);
    setPublishError(null);
    try {
      const res = await apiFetch<{ project: ProjectItem }>('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: pubTitle,
          description: pubDescription,
          html_code: htmlCode,
          css_code: cssCode,
          js_code: jsCode,
          category: pubCategory,
          tags: pubTags.split(',').map((t) => t.trim()).filter(Boolean),
          cover_url: pubCover,
          visibility: pubVisibility,
        }),
      });
      setPublishOpen(false);
      navigate('project', { projectId: res.project.id });
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Failed to publish.');
    } finally {
      setPublishing(false);
    }
  };

  const extensions = useMemo(() => {
    if (activeTab === 'html') return [html()];
    if (activeTab === 'css') return [css()];
    return [javascript()];
  }, [activeTab]);

  const currentValue =
    activeTab === 'html' ? htmlCode : activeTab === 'css' ? cssCode : jsCode;

  const setCurrentValue = (val: string) => {
    if (activeTab === 'html') setHtmlCode(val);
    else if (activeTab === 'css') setCssCode(val);
    else setJsCode(val);
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 py-6 space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl glass-panel">
        <div className="flex items-center gap-2.5 min-w-0">
          <input
            type="text"
            value={projectTitle}
            onChange={(e) => {
              setProjectTitle(e.target.value);
              setPubTitle(e.target.value);
            }}
            aria-label="Project title"
            className="bg-[#0D081D] border border-violet-400/25 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold text-white w-48 sm:w-64 focus:outline-none focus:border-pink-400"
          />
          {statusMessage && (
            <span className="text-xs text-cyan-300">{statusMessage}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRunCounter((c) => c + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>Run</span>
          </button>

          <button
            type="button"
            onClick={openImportModal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-violet-100 hover:border-pink-400/40 cursor-pointer"
          >
            <FolderOpen className="w-3 h-3" />
            <span>Import</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-violet-100 hover:border-pink-400/40 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3 h-3 text-cyan-300" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-violet-100 hover:border-pink-400/40 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs text-violet-100 hover:border-pink-400/40 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={handleSaveSnippet}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-xs font-medium text-white hover:border-cyan-400/40 cursor-pointer"
          >
            <BookmarkPlus className="w-3 h-3 text-pink-400" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) {
                navigate('login');
                return;
              }
              setPubTitle(projectTitle);
              setPublishOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-semibold hover:from-pink-400 hover:to-violet-500 cursor-pointer"
          >
            <Send className="w-3 h-3" />
            <span>Publish</span>
          </button>
        </div>
      </div>

      {/* Resizable CodeMirror + Sandboxed Live Preview */}
      <div
        ref={containerRef}
        className={`${
          fullscreenPreview
            ? 'fixed inset-4 z-50 flex flex-col'
            : 'h-[calc(100vh-15rem)] min-h-[500px] flex flex-col lg:flex-row'
        } rounded-2xl glass-panel overflow-hidden`}
      >
        {!fullscreenPreview && (
          <div
            className="flex flex-col min-w-0 h-1/2 lg:h-full bg-[#0D081D]"
            style={{ width: window.innerWidth >= 1024 ? `${splitPercent}%` : '100%' }}
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-violet-400/15 bg-[#130D24]/90">
              <div className="flex items-center gap-1">
                {(['html', 'css', 'js'] as EditorTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-md text-xs font-mono uppercase transition-colors cursor-pointer ${
                      activeTab === tab
                        ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white font-semibold'
                        : 'text-violet-300/70 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-cyan-300/80 font-mono">
                CodeMirror 6
              </span>
            </div>

            <div className="flex-1 overflow-auto">
              <CodeMirror
                value={currentValue}
                height="100%"
                theme={oneDark}
                extensions={extensions}
                basicSetup={{ lineNumbers: true }}
                onChange={setCurrentValue}
                className="h-full text-sm"
              />
            </div>
          </div>
        )}

        {!fullscreenPreview && (
          <div
            role="separator"
            aria-orientation="vertical"
            onMouseDown={() => {
              draggingRef.current = true;
            }}
            className="hidden lg:block w-1.5 bg-violet-400/20 hover:bg-pink-400 cursor-col-resize transition-colors shrink-0"
            title="Drag to resize panels"
          />
        )}

        <div className="flex-1 flex flex-col min-w-0 h-1/2 lg:h-full">
          <div className="flex items-center justify-between px-4 py-2 border-b border-violet-400/15 bg-[#130D24]/90">
            <span className="text-xs font-medium text-violet-100">
              Sandboxed Live Preview
            </span>
            <button
              type="button"
              onClick={() => setFullscreenPreview((f) => !f)}
              className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:text-white cursor-pointer"
            >
              {fullscreenPreview ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>
          </div>
          <iframe
            key={runCounter}
            title="Playground Live Output"
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="w-full flex-1 bg-white border-0"
          />
        </div>
      </div>

      {/* Publish Modal */}
      {publishOpen && (
        <div className="fixed inset-0 z-50 bg-[#070510]/85 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handlePublish}
            className="w-full max-w-lg rounded-2xl glass-panel p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Publish Project to Community
              </h2>
              <button
                type="button"
                onClick={() => setPublishOpen(false)}
                className="text-violet-300/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {publishError && (
              <p className="text-xs text-pink-300 bg-pink-950/50 border border-pink-500/35 rounded-lg p-2.5">
                {publishError}
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-violet-200 mb-1">
                Project Title
              </label>
              <input
                type="text"
                required
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white focus:outline-none focus:border-pink-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-violet-200 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={pubDescription}
                onChange={(e) => setPubDescription(e.target.value)}
                placeholder="Explain what this HTML build demonstrates..."
                className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white focus:outline-none focus:border-pink-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-violet-200 mb-1">
                  Category
                </label>
                <select
                  value={pubCategory}
                  onChange={(e) => setPubCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-xs text-white"
                >
                  {PROJECT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-violet-200 mb-1">
                  Visibility
                </label>
                <select
                  value={pubVisibility}
                  onChange={(e) =>
                    setPubVisibility(e.target.value as 'public' | 'private')
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-xs text-white"
                >
                  <option value="public">Public (Visible in Community)</option>
                  <option value="private">Private (Only You)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-violet-200 mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={pubTags}
                onChange={(e) => setPubTags(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-violet-200">
                  Cover Image
                </label>
                <label className="inline-flex items-center gap-1 text-xs text-pink-400 cursor-pointer hover:underline">
                  <Upload className="w-3 h-3" />
                  <span>Upload Thumbnail</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadThumbnail(e.target.files?.[0])}
                  />
                </label>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {PRESET_AVATARS.map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setPubCover(item.url)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                      pubCover === item.url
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
                onClick={() => setPublishOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-violet-200 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={publishing}
                className="px-5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-pink-500 to-violet-600 text-white hover:from-pink-400 hover:to-violet-500 disabled:opacity-50 cursor-pointer"
              >
                {publishing ? 'Publishing...' : 'Publish Project'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Import Saved Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-[#070510]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl glass-panel p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Import Saved Project or Snippet
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="text-violet-300/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-cyan-300">Your Projects</h3>
              {savedProjects.length === 0 ? (
                <p className="text-xs text-violet-300/60">
                  No published or private projects yet.
                </p>
              ) : (
                savedProjects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setHtmlCode(p.html_code);
                      setCssCode(p.css_code);
                      setJsCode(p.js_code);
                      setProjectTitle(p.title);
                      setImportOpen(false);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-[#0D081D] border border-violet-400/20 hover:border-pink-400/40 cursor-pointer"
                  >
                    <p className="text-sm font-medium text-white">{p.title}</p>
                    <p className="text-xs text-violet-300/70">{p.category}</p>
                  </button>
                ))
              )}

              <h3 className="text-xs font-semibold text-pink-300 pt-2">
                Your Snippets
              </h3>
              {savedSnippets.length === 0 ? (
                <p className="text-xs text-violet-300/60">No saved snippets yet.</p>
              ) : (
                savedSnippets.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setHtmlCode(s.html_code);
                      setCssCode(s.css_code);
                      setJsCode(s.js_code);
                      setProjectTitle(s.title);
                      setImportOpen(false);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-[#0D081D] border border-violet-400/20 hover:border-pink-400/40 cursor-pointer"
                  >
                    <p className="text-sm font-medium text-white">{s.title}</p>
                    <p className="text-xs text-violet-300/70">Snippet</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
