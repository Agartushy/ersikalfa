import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ImageOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ArtworkItem, formatFileSize, getArtworkUrl } from '../data/artworks';

interface LightboxModalProps {
  artwork: ArtworkItem | null;
  totalCount: number;
  currentPosition: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function LightboxModal({
  artwork,
  totalCount,
  currentPosition,
  onClose,
  onPrevious,
  onNext,
}: LightboxModalProps) {
  const [zoomed, setZoomed] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setZoomed(false);
    setImgError(false);
  }, [artwork?.id]);

  useEffect(() => {
    if (!artwork) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        onPrevious();
      } else if (event.key === 'ArrowRight') {
        onNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [artwork, onClose, onPrevious, onNext]);

  if (!artwork) return null;

  const imageUrl = getArtworkUrl(artwork.filename);

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/92 backdrop-blur-sm flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={artwork.title}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-zinc-800/80 text-zinc-100">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="font-mono-tabular text-xs text-zinc-400">
              {String(currentPosition + 1).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
            </span>
            <h2 className="text-base font-semibold truncate">{artwork.title}</h2>
          </div>
          <p className="text-xs text-zinc-400 truncate mt-0.5">
            {artwork.series} · {artwork.width}×{artwork.height} · {formatFileSize(artwork.sizeBytes)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoomed((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 border border-zinc-700 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label={zoomed ? 'Fit image to screen' : 'View original pixel size'}
          >
            {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            <span>{zoomed ? 'Fit' : '100%'}</span>
          </button>

          <a
            href={imageUrl}
            download={artwork.filename}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-950 bg-white rounded-lg hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
          >
            <Download className="w-4 h-4" />
            <span>Download</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label="Close lightbox"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        className="relative flex-1 overflow-auto flex items-center justify-center p-6"
        onClick={onClose}
      >
        {totalCount > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPrevious();
            }}
            className="fixed left-4 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-zinc-900/90 border border-zinc-700 text-white hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label="Previous artwork"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          className="relative flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          {imgError ? (
            <div className="flex flex-col items-center justify-center px-12 py-16 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400">
              <ImageOff className="w-8 h-8 mb-3" />
              <p className="text-sm font-medium text-zinc-200">{artwork.title}</p>
              <p className="text-xs text-zinc-500 mt-1">{artwork.filename}</p>
            </div>
          ) : (
            <img
              src={imageUrl}
              alt={`${artwork.title} — ${artwork.series}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={
                zoomed
                  ? 'max-w-none rounded-lg shadow-2xl'
                  : 'max-h-[calc(100vh-11rem)] max-w-[calc(100vw-6rem)] w-auto h-auto object-contain rounded-lg shadow-2xl'
              }
            />
          )}
        </div>

        {totalCount > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className="fixed right-4 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-zinc-900/90 border border-zinc-700 text-white hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            aria-label="Next artwork"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="px-5 py-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <span className="font-mono-tabular truncate max-w-full">
          File: {artwork.filename}
        </span>
        <span className="whitespace-nowrap">
          Use Arrow keys to navigate · Press Esc to close
        </span>
      </div>
    </div>
  );
}
