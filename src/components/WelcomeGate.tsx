import { useState } from 'react';
import { ArrowRight, Music2, Sparkles, Upload } from 'lucide-react';
import { useAudio } from '../context/AudioContext';

export function WelcomeGate() {
  const {
    enteredAcademy,
    enterAcademy,
    tracks,
    videos,
    addLocalTracks,
    addLocalVideos,
  } = useAudio();

  const [exiting, setExiting] = useState(false);

  if (enteredAcademy) return null;

  const handleEnter = () => {
    setExiting(true);
    enterAcademy();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#070510]/92 backdrop-blur-2xl transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-[#130D24]/88 border border-violet-400/25 p-8 sm:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.65)] overflow-hidden">
        <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-pink-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />

        <div className="relative space-y-6 text-center">
          <div className="flex justify-center -space-x-3">
            {[
              '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg',
              '/gallery/ronoroa%20zoro.jpg',
              '/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art%20Gallery.jpg',
              '/gallery/giorno%20giovanna%20png.jpg',
            ].map((src) => (
              <img
                key={src}
                src={src}
                alt=""
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border-2 border-[#130D24] shadow-md"
              />
            ))}
          </div>

          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-pink-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Dark Anime Coding Academy</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white uppercase">
              WELCOME TO GRAND LINE ACADEMY
            </h1>
            <p className="text-sm sm:text-base text-violet-200/80 max-w-md mx-auto">
              Enter the world of coding.
            </p>
          </div>

          {/* Real media inventory status + direct file loader */}
          <div className="p-3.5 rounded-xl bg-[#1D1438]/70 border border-violet-400/20 text-left space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-violet-200 font-medium">
                <Music2 className="w-3.5 h-3.5 text-pink-400" />
                <span>
                  {tracks.length > 0
                    ? `${tracks.length} audio track(s) ready`
                    : '0 audio files found in project'}
                </span>
              </span>
              <span className="font-mono text-[11px] text-cyan-300">
                {videos.length > 0
                  ? `${videos.length} video edit(s) ready`
                  : '0 video files found'}
              </span>
            </div>

            {(tracks.length === 0 || videos.length === 0) && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#130D24] border border-violet-400/25 text-[11px] text-violet-200 hover:border-pink-400/40 cursor-pointer">
                  <Upload className="w-3 h-3 text-pink-400" />
                  <span>Load Your Music (.mp3/.wav)</span>
                  <input
                    type="file"
                    accept="audio/*"
                    multiple
                    className="hidden"
                    onChange={(e) => addLocalTracks(e.target.files)}
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#130D24] border border-violet-400/25 text-[11px] text-violet-200 hover:border-cyan-400/40 cursor-pointer">
                  <Upload className="w-3 h-3 text-cyan-300" />
                  <span>Load Video Edits (.mp4)</span>
                  <input
                    type="file"
                    accept="video/*"
                    multiple
                    className="hidden"
                    onChange={(e) => addLocalVideos(e.target.files)}
                  />
                </label>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleEnter}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-sm font-semibold text-white hover:from-pink-400 hover:to-violet-500 transition-all shadow-lg shadow-pink-500/20 cursor-pointer"
          >
            <span>ENTER ACADEMY</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
