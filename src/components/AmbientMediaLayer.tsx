import { useEffect, useMemo, useRef, useState } from 'react';
import { useAudio } from '../context/AudioContext';
import type { AppPage } from '../types';

const COLLAGE_TILES = [
  '/gallery/One%20Piece.jpg',
  '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg',
  '/gallery/ronoroa%20zoro.jpg',
  '/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art%20Gallery.jpg',
  '/gallery/giorno%20giovanna%20png.jpg',
  '/gallery/Riuk%20-%20Death%20note%20Illustration%20L_Vu.jpg',
  '/gallery/Why%20is%20Ereri%20canon_.jpg',
  '/gallery/594967800810709392.jpg',
];

function getPrimaryFilenameForPage(page: AppPage): string {
  if (page === 'home') return 'tmps24k2cp3.mp4';
  if (
    page === 'academy' ||
    page === 'resources' ||
    page === 'html-reference' ||
    page === 'library' ||
    page === 'ai-assistant'
  ) {
    return 'tmpa1xlxkza.mp4';
  }
  return 'tmpn456yky0.mp4';
}

export function AmbientMediaLayer({
  subtleMode = false,
  page = 'home',
}: {
  subtleMode?: boolean;
  page?: AppPage;
}) {
  const { backdropEnabled, customVideoUrl, videos, enteredAcademy } = useAudio();
  const [rotationTick, setRotationTick] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Reset rotation and timer whenever page changes so each section starts on its assigned edit
  useEffect(() => {
    setRotationTick(0);
    if (videos.length <= 1 || customVideoUrl) return;
    const timer = window.setInterval(() => {
      setRotationTick((prev) => prev + 1);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [videos.length, customVideoUrl, page]);

  const activeVideoUrl = useMemo(() => {
    if (customVideoUrl) return customVideoUrl;
    if (videos.length === 0) return null;

    const targetName = getPrimaryFilenameForPage(page);
    const primaryIdx = videos.findIndex((v) => v.filename === targetName);
    const baseIdx = primaryIdx >= 0 ? primaryIdx : 0;
    const idx = (baseIdx + rotationTick) % videos.length;
    return videos[idx]?.url || videos[0].url;
  }, [videos, page, rotationTick, customVideoUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !activeVideoUrl) return;
    vid.defaultMuted = true;
    vid.muted = true;
    vid.play().catch(() => {});
  }, [activeVideoUrl, enteredAcademy]);

  if (!backdropEnabled) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-[#070510] pointer-events-none"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#070510]"
    >
      {/* Full-viewport blended anime collage composition */}
      <div
        className={`absolute inset-0 grid grid-cols-2 sm:grid-cols-4 grid-rows-2 gap-1 scale-105 blur-[18px] transition-opacity duration-700 ${
          subtleMode ? 'opacity-28' : 'opacity-42'
        }`}
      >
        {COLLAGE_TILES.map((src) => (
          <div key={src} className="relative w-full h-full overflow-hidden">
            <img
              src={src}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>

      {/* Silent looping anime video edit assigned per section */}
      {activeVideoUrl && (
        <video
          ref={videoRef}
          key={activeVideoUrl}
          src={activeVideoUrl}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          className={`fixed inset-0 w-full h-full object-cover blur-[5px] transition-opacity duration-700 ${
            subtleMode ? 'opacity-30' : 'opacity-45'
          }`}
        />
      )}

      {/* Dark purple + deep black atmospheric vignette and pink/violet ambient lights */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070510]/76 via-[#0D081D]/80 to-[#070510]/94" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_18%,rgba(236,72,153,0.18),transparent_48%),radial-gradient(ellipse_at_82%_22%,rgba(139,92,246,0.22),transparent_52%),radial-gradient(ellipse_at_50%_88%,rgba(34,211,238,0.08),transparent_48%)]" />
    </div>
  );
}
