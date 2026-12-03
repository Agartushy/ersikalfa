import { useMemo, useState } from 'react';
import { Code2, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buildSandboxedSrcDoc } from '../lib/api';
import { HTML_REFERENCE_DOCS } from '../data/curriculum';

export function HtmlReferencePage() {
  const { navigate } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState(HTML_REFERENCE_DOCS[0].tag);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HTML_REFERENCE_DOCS.filter(
      (d) =>
        !q ||
        d.tag.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
    );
  }, [query]);

  const activeDoc =
    filtered.find((d) => d.tag === selectedTag) ||
    filtered[0] ||
    HTML_REFERENCE_DOCS[0];

  const srcDoc = useMemo(
    () => buildSandboxedSrcDoc(activeDoc.exampleHtml, activeDoc.exampleCss, ''),
    [activeDoc]
  );

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-cyan-300 uppercase tracking-wider mb-1">
            Interactive Element Documentation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            HTML5 Reference
          </h1>
          <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
            Inspect semantic tags, common attributes, and live sandboxed examples.
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-violet-300/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tags (e.g. main, form)..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0D081D] border border-violet-400/25 text-xs sm:text-sm text-white focus:outline-none focus:border-pink-400"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 space-y-2">
          {filtered.map((doc) => (
            <button
              key={doc.tag}
              type="button"
              onClick={() => setSelectedTag(doc.tag)}
              className={`w-full text-left p-3.5 rounded-xl border cursor-pointer transition-colors ${
                activeDoc.tag === doc.tag
                  ? 'glass-panel border-pink-400/55'
                  : 'bg-[#130D24]/65 border-violet-400/15 hover:border-violet-400/35'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs sm:text-sm font-semibold text-cyan-300">
                  {doc.tag}
                </span>
                <span className="text-[10px] text-pink-300">{doc.category}</span>
              </div>
              <p className="text-xs text-violet-200/70 mt-1 line-clamp-2">
                {doc.summary}
              </p>
            </button>
          ))}
        </aside>

        <div className="lg:col-span-8 p-5 rounded-2xl glass-panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-pink-400 font-medium">
                {activeDoc.category}
              </span>
              <h2 className="font-mono text-xl sm:text-2xl font-bold text-white mt-0.5">
                {activeDoc.tag}
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate('playground', {
                  playgroundSeed: {
                    title: `${activeDoc.tag} Example`,
                    html: activeDoc.exampleHtml,
                    css: activeDoc.exampleCss,
                    js: '',
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Try in Playground</span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-violet-200/80 leading-relaxed">
            {activeDoc.summary}
          </p>

          <div>
            <h3 className="text-[11px] font-semibold text-cyan-300 mb-1">
              Common Attributes
            </h3>
            <p className="font-mono text-xs text-violet-100">
              {activeDoc.attributes.join(' · ')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <pre className="p-4 rounded-xl bg-[#0D081D] border border-violet-400/20 text-xs font-mono text-cyan-200 overflow-auto">
              <code>{activeDoc.exampleHtml}</code>
            </pre>
            <iframe
              title={activeDoc.tag}
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              className="w-full h-44 rounded-xl border border-violet-400/20 bg-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
