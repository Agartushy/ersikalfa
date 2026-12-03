import { useState } from 'react';
import { ImageOff, Maximize2 } from 'lucide-react';
import { ArtworkItem, formatFileSize, getArtworkUrl } from '../data/artworks';

interface ArtworkCardProps {
  artwork: ArtworkItem;
  onSelect: (artwork: ArtworkItem) => void;
}

export function ArtworkCard({ artwork, onSelect }: ArtworkCardProps) {
  const [hasError, setHasError] = useState(false);
  const imageUrl = getArtworkUrl(artwork.filename);

  return (
    <article className="group break-inside-avoid mb-6">
      <button
        type="button"
        onClick={() => onSelect(artwork)}
        className="w-full text-left block rounded-2xl bg-white border border-zinc-200 overflow-hidden transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2"
        aria-label={`Inspect ${artwork.title}`}
      >
        <div
          className="relative w-full bg-zinc-100 overflow-hidden"
          style={{ aspectRatio: `${artwork.width} / ${artwork.height}` }}
        >
          {hasError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-zinc-100 to-zinc-200 text-zinc-500">
              <ImageOff className="w-7 h-7 mb-2 text-zinc-400" strokeWidth={1.5} />
              <span className="text-sm font-medium text-zinc-700">{artwork.title}</span>
              <span className="text-xs text-zinc-500 mt-1">{artwork.series}</span>
            </div>
          ) : (
            <img
              src={imageUrl}
              alt={`${artwork.title} — ${artwork.series}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setHasError(true)}
              className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-end justify-between p-4 pointer-events-none">
            <span className="text-xs font-medium text-white tracking-wide">
              Inspect Full Resolution
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/90 text-zinc-900">
              <Maximize2 className="w-4 h-4" />
            </span>
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold text-zinc-900 leading-snug truncate">
              {artwork.title}
            </h2>
            <span className="font-mono-tabular text-xs text-zinc-400 shrink-0">
              {String(artwork.index).padStart(2, '0')}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
            <span>{artwork.series}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {artwork.width}×{artwork.height}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatFileSize(artwork.sizeBytes)}</span>
          </div>
        </div>
      </button>
    </article>
  );
}
