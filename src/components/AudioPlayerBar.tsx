import { useState } from 'react';
import {
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAudio } from '../context/AudioContext';

const ARTWORK_POOL = [
  '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg',
  '/gallery/ronoroa%20zoro.jpg',
  '/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art%20Gallery.jpg',
  '/gallery/giorno%20giovanna%20png.jpg',
  '/gallery/Riuk%20-%20Death%20note%20Illustration%20L_Vu.jpg',
];

export function AudioPlayerBar() {
  const {
    tracks,
    currentTrack,
    currentIndex,
    isPlaying,
    isMuted,
    volume,
    audioError,
    backdropEnabled,
    setBackdropEnabled,
    togglePlay,
    toggleMute,
    setVolume,
    nextTrack,
    prevTrack,
    selectTrack,
    addLocalTracks,
    addLocalVideos,
  } = useAudio();

  const [playlistOpen, setPlaylistOpen] = useState(false);

  const artworkUrl = ARTWORK_POOL[currentIndex % ARTWORK_POOL.length];
  const activelyPlaying = Boolean(currentTrack && isPlaying && !isMuted);

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {playlistOpen && (
        <div className="mb-2.5 w-76 rounded-2xl glass-panel p-3.5 space-y-3">
          <div className="flex items-center justify-between border-b border-violet-400/15 pb-2">
            <span className="text-xs font-semibold text-white">
              Soundtrack Playlist ({tracks.length})
            </span>
            <button
              type="button"
              onClick={() => setPlaylistOpen(false)}
              className="text-violet-300/70 hover:text-white cursor-pointer"
              aria-label="Close playlist"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {audioError && (
            <p className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-500/25 rounded-lg p-2 leading-snug">
              {audioError}
            </p>
          )}

          <div className="max-h-40 overflow-y-auto space-y-1">
            {tracks.length === 0 ? (
              <p className="text-[11px] text-violet-300/70 py-2">
                Add .mp3 or .wav files in <code className="text-cyan-300">public/audio/</code> or load tracks below.
              </p>
            ) : (
              tracks.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTrack(idx)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs truncate cursor-pointer transition-colors ${
                    idx === currentIndex
                      ? 'bg-pink-500/20 text-pink-300 border border-pink-400/30'
                      : 'text-violet-200/80 hover:bg-violet-500/15'
                  }`}
                >
                  {idx + 1}. {t.title}
                </button>
              ))
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1 border-t border-violet-400/15">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-[11px] text-violet-100 hover:border-pink-400/40 cursor-pointer">
              <Upload className="w-3 h-3 text-pink-400" />
              <span>Add Music</span>
              <input
                type="file"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={(e) => addLocalTracks(e.target.files)}
              />
            </label>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-[11px] text-violet-100 hover:border-cyan-400/40 cursor-pointer">
              <Upload className="w-3 h-3 text-cyan-300" />
              <span>Add Video Edits</span>
              <input
                type="file"
                accept="video/*"
                multiple
                className="hidden"
                onChange={(e) => addLocalVideos(e.target.files)}
              />
            </label>
            <button
              type="button"
              onClick={() => setBackdropEnabled(!backdropEnabled)}
              className="px-2.5 py-1.5 rounded-lg bg-[#1D1438] border border-violet-400/25 text-[11px] text-violet-200 cursor-pointer"
            >
              {backdropEnabled ? 'Hide BG' : 'Show BG'}
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl glass-panel text-violet-100 max-w-[calc(100vw-6.5rem)]">
        {/* Anime Album Artwork */}
        <img
          src={artworkUrl}
          alt={currentTrack ? currentTrack.title : 'Academy Soundtrack'}
          referrerPolicy="no-referrer"
          className="w-8 h-8 rounded-lg object-cover border border-pink-400/35 shrink-0"
        />

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={prevTrack}
            disabled={tracks.length === 0}
            className="inline-flex items-center justify-center w-6 h-6 rounded-md text-violet-300 hover:text-white hover:bg-violet-500/20 disabled:opacity-35 cursor-pointer"
            aria-label="Previous track"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white hover:from-pink-400 hover:to-violet-500 transition-colors shrink-0 cursor-pointer"
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={nextTrack}
            disabled={tracks.length === 0}
            className="inline-flex items-center justify-center w-6 h-6 rounded-md text-violet-300 hover:text-white hover:bg-violet-500/20 disabled:opacity-35 cursor-pointer"
            aria-label="Next track"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Track Title + Real-time State Visualizer */}
        <div className="min-w-0 hidden sm:flex items-center gap-2 pr-1">
          <div className="flex items-end gap-0.5 h-3.5 w-4 shrink-0" aria-hidden="true">
            {[0, 1, 2, 3].map((bar) => (
              <span
                key={bar}
                className={`w-0.5 rounded-full transition-all ${
                  activelyPlaying
                    ? 'bg-pink-400 animate-pulse'
                    : 'bg-violet-400/35 h-1'
                }`}
                style={
                  activelyPlaying
                    ? {
                        height: `${bar % 2 === 0 ? 12 : 7}px`,
                        animationDelay: `${bar * 120}ms`,
                      }
                    : undefined
                }
              />
            ))}
          </div>
          <span className="text-xs font-medium text-white truncate max-w-[128px]">
            {currentTrack ? currentTrack.title : 'No Audio Loaded'}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-violet-300 hover:text-white hover:bg-violet-500/20 cursor-pointer"
          aria-label={isMuted ? 'Unmute music' : 'Mute music'}
        >
          {isMuted ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label="Music volume"
          className="w-14 accent-pink-500 hidden md:block cursor-pointer"
        />

        <button
          type="button"
          onClick={() => setPlaylistOpen((o) => !o)}
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-violet-300 hover:text-white hover:bg-violet-500/20 cursor-pointer"
          aria-label="Toggle playlist"
          title="Playlist & media files"
        >
          <ListMusic className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
