import { useState } from 'react';
import { Code2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LEARNING_RESOURCES } from '../data/curriculum';

export function ResourcesPage() {
  const { navigate } = useAuth();
  const [filter, setFilter] = useState<string>('All');

  const categories = ['All', 'Starter Kit', 'Layout Guide', 'Accessibility', 'Cheatsheet'];
  const items = LEARNING_RESOURCES.filter(
    (r) => filter === 'All' || r.category === filter
  );

  return (
    <div className="max-w-[980px] mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl glass-panel p-5 sm:p-6">
        <p className="text-[11px] font-medium text-cyan-300 uppercase tracking-wider mb-1">
          Educational Resource Hub
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Resource Library
        </h1>
        <p className="text-xs sm:text-sm text-violet-200/75 mt-1">
          Starter boilerplates, layout patterns, accessibility checklists, and sandbox security guides ready to open in Playground.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilter(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              filter === c
                ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white'
                : 'bg-[#130D24]/80 border border-violet-400/20 text-violet-200 hover:border-pink-400/40'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {items.map((res) => (
          <article
            key={res.id}
            className="p-5 rounded-2xl glass-panel flex flex-col justify-between gap-4 hover:border-cyan-400/35 transition-colors"
          >
            <div>
              <p className="text-[11px] text-pink-400 font-mono-tabular">
                {res.category} · {res.level} · {res.readTime}
              </p>
              <h2 className="font-display text-lg font-bold text-white mt-1">
                {res.title}
              </h2>
              <p className="text-xs sm:text-sm text-violet-200/75 mt-1.5 leading-relaxed">
                {res.description}
              </p>
            </div>

            <pre className="p-3.5 rounded-xl bg-[#0D081D] border border-violet-400/20 text-xs font-mono text-cyan-200 overflow-x-auto">
              <code>{res.html}</code>
            </pre>

            <div className="flex justify-end">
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-xs font-semibold text-white hover:from-pink-400 hover:to-violet-500 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Open in Playground</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
