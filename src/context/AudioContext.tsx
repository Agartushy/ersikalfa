import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch } from '../lib/api';

export interface MediaTrack {
  id: string;
  title: string;
  filename: string;
  url: string;
  source: 'server' | 'local';
}

export interface MediaVideo {
  filename: string;
  url: string;
  sizeBytes: number;
  path?: string;
  format?: string;
}

interface AudioContextValue {
  tracks: MediaTrack[];
  videos: MediaVideo[];
  currentTrack: MediaTrack | null;
  currentIndex: number;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  audioError: string | null;
  enteredAcademy: boolean;
  backdropEnabled: boolean;
  customVideoUrl: string | null;
  setBackdropEnabled: (enabled: boolean) => void;
  setCustomVideoUrl: (url: string | null) => void;
  addLocalVideos: (files: FileList | null) => void;
  enterAcademy: () => void;
  togglePlay: () => void;
  toggleMute: () => void;
  setVolume: (vol: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectTrack: (index: number) => void;
  addLocalTracks: (files: FileList | null) => void;
}

const VOLUME_STORAGE_KEY = 'gla_audio_volume';
const MUTED_STORAGE_KEY = 'gla_audio_muted';

function buildMusicUrl(filename: string): string {
  return `/assets/music/${encodeURIComponent(filename)}`;
}

function buildVideoUrl(filename: string): string {
  return `/assets/videos/${encodeURIComponent(filename)}`;
}

// Verified real assets downloaded from Agartushy/ersikalfa into public/assets/
const DEFAULT_AUDIO_TRACKS: MediaTrack[] = [
  {
    id: buildMusicUrl('Angry - One Piece OST.m4a'),
    title: 'Angry - One Piece OST',
    filename: 'Angry - One Piece OST.m4a',
    url: buildMusicUrl('Angry - One Piece OST.m4a'),
    source: 'server',
  },
  {
    id: buildMusicUrl('Dance with STEEL BALL RUN - Yugo Kanno.m4a'),
    title: 'Dance with STEEL BALL RUN - Yugo Kanno',
    filename: 'Dance with STEEL BALL RUN - Yugo Kanno.m4a',
    url: buildMusicUrl('Dance with STEEL BALL RUN - Yugo Kanno.m4a'),
    source: 'server',
  },
  {
    id: buildMusicUrl('awake - 岩崎琢.m4a'),
    title: 'awake - 岩崎琢',
    filename: 'awake - 岩崎琢.m4a',
    url: buildMusicUrl('awake - 岩崎琢.m4a'),
    source: 'server',
  },
  {
    id: buildMusicUrl('сасагейо.m4a'),
    title: 'сасагейо',
    filename: 'сасагейо.m4a',
    url: buildMusicUrl('сасагейо.m4a'),
    source: 'server',
  },
];

const DEFAULT_VIDEO_ASSETS: MediaVideo[] = [
  {
    filename: 'tmps24k2cp3.mp4',
    url: buildVideoUrl('tmps24k2cp3.mp4'),
    sizeBytes: 9515509,
    path: 'public/assets/videos/tmps24k2cp3.mp4',
    format: 'mp4',
  },
  {
    filename: 'tmpa1xlxkza.mp4',
    url: buildVideoUrl('tmpa1xlxkza.mp4'),
    sizeBytes: 3716791,
    path: 'public/assets/videos/tmpa1xlxkza.mp4',
    format: 'mp4',
  },
  {
    filename: 'tmpn456yky0.mp4',
    url: buildVideoUrl('tmpn456yky0.mp4'),
    sizeBytes: 2518818,
    path: 'public/assets/videos/tmpn456yky0.mp4',
    format: 'mp4',
  },
];

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const [tracks, setTracks] = useState<MediaTrack[]>(DEFAULT_AUDIO_TRACKS);
  const [videos, setVideos] = useState<MediaVideo[]>(DEFAULT_VIDEO_ASSETS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [volume, setVolumeState] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
      if (raw === null || raw.trim() === '') return 0.55;
      const saved = Number(raw);
      return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.55;
    } catch {
      return 0.55;
    }
  });
  const [audioError, setAudioError] = useState<string | null>(null);
  const [enteredAcademy, setEnteredAcademy] = useState(false);
  const [backdropEnabled, setBackdropEnabled] = useState(true);
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.loop = false;
    audioElRef.current = audio;

    return () => {
      if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
      audio.pause();
      audio.src = '';
    };
  }, []);

  useEffect(() => {
    apiFetch<{
      audio: { filename: string; url: string }[];
      videos: MediaVideo[];
    }>('/api/media/inventory')
      .then((res) => {
        if (res.videos.length > 0) {
          setVideos((prev) => {
            const localOnes = prev.filter((v) => v.url.startsWith('blob:'));
            const byUrl = new Map<string, MediaVideo>();
            for (const v of res.videos) byUrl.set(v.url, v);
            const orderedServer = [
              ...DEFAULT_VIDEO_ASSETS.map((d) => byUrl.get(d.url)).filter(
                (v): v is MediaVideo => Boolean(v)
              ),
              ...res.videos.filter(
                (v) => !DEFAULT_VIDEO_ASSETS.some((d) => d.url === v.url)
              ),
            ];
            return [...orderedServer, ...localOnes];
          });
        }
        if (res.audio.length > 0) {
          setTracks((prev) => {
            const localOnes = prev.filter((t) => t.source === 'local');
            const serverTracks: MediaTrack[] = res.audio.map((item) => ({
              id: item.url,
              title: item.filename.replace(/\.[^/.]+$/, ''),
              filename: item.filename,
              url: item.url,
              source: 'server',
            }));
            return [...serverTracks, ...localOnes];
          });
          setAudioError(null);
        }
      })
      .catch(() => {
        // Keep preloaded DEFAULT_AUDIO_TRACKS and DEFAULT_VIDEO_ASSETS active
      });
  }, []);

  const fadeVolume = useCallback(
    (targetVol: number, durationMs: number, onComplete?: () => void) => {
      const audio = audioElRef.current;
      if (!audio) return;
      if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);

      const startVol = audio.volume;
      const steps = 12;
      const stepTime = Math.max(16, Math.floor(durationMs / steps));
      let step = 0;

      fadeTimerRef.current = window.setInterval(() => {
        step += 1;
        const progress = step / steps;
        audio.volume = Math.min(
          1,
          Math.max(0, startVol + (targetVol - startVol) * progress)
        );
        if (step >= steps) {
          if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
          fadeTimerRef.current = null;
          onComplete?.();
        }
      }, stepTime);
    },
    []
  );

  const currentTrack = tracks[currentIndex] || null;
  const currentTrackId = currentTrack?.id ?? null;
  const currentTrackUrl = currentTrack?.url ?? null;
  const currentTrackFilename = currentTrack?.filename ?? '';

  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio) return;

    const handleEnded = () => {
      if (tracks.length > 1) {
        setCurrentIndex((prev) => (prev + 1) % tracks.length);
      } else if (tracks.length === 1) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        setIsPlaying(false);
      }
    };

    const handleError = () => {
      if (currentTrackFilename) {
        setAudioError(`Failed to load audio file: ${currentTrackFilename}`);
        setIsPlaying(false);
      }
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [tracks.length, currentTrackFilename]);

  // Keep mute and volume synchronized cleanly without interrupting active playback
  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    if (!fadeTimerRef.current && !isMuted) {
      audio.volume = volume;
    }
  }, [isMuted, volume]);

  // Handle track changes and play/pause transitions cleanly
  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio || !currentTrackUrl) return;

    const targetHref = new URL(currentTrackUrl, window.location.origin).href;
    const sourceChanged = audio.src !== targetHref;

    if (sourceChanged) {
      audio.src = currentTrackUrl;
      audio.load();
    }

    audio.muted = mutedRef.current;

    if (isPlaying) {
      // If enterAcademy() or another handler already started this exact source, don't restart fade from 0
      if (!sourceChanged && !audio.paused) {
        return;
      }
      audio.volume = 0;
      audio
        .play()
        .then(() => {
          setAudioError(null);
          fadeVolume(mutedRef.current ? 0 : volumeRef.current, 420);
        })
        .catch(() => {
          setIsPlaying(false);
          setAudioError(
            'Audio playback blocked by browser until user interaction.'
          );
        });
    }
  }, [currentTrackId, currentTrackUrl, isPlaying, fadeVolume]);

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.min(1, Math.max(0, vol));
      setVolumeState(clamped);
      try {
        localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
      } catch {
        // Ignore storage quota errors
      }
      if (fadeTimerRef.current) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      if (audioElRef.current && !isMuted) {
        audioElRef.current.volume = clamped;
      }
    },
    [isMuted]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MUTED_STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      if (audioElRef.current) {
        audioElRef.current.muted = next;
        if (!next && !fadeTimerRef.current) {
          audioElRef.current.volume = volumeRef.current;
        }
      }
      return next;
    });
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioElRef.current;
    if (!currentTrack) {
      setAudioError('No audio files available.');
      return;
    }
    if (!audio) return;

    if (isPlaying) {
      fadeVolume(0, 220, () => {
        audio.pause();
        setIsPlaying(false);
      });
    } else {
      setIsPlaying(true);
    }
  }, [currentTrack, isPlaying, fadeVolume]);

  const switchWithFade = useCallback(
    (computeNextIndex: (prev: number) => number) => {
      if (tracks.length === 0) return;
      const audio = audioElRef.current;
      if (audio && isPlaying) {
        fadeVolume(0, 160, () => {
          setCurrentIndex(computeNextIndex);
        });
      } else {
        setCurrentIndex(computeNextIndex);
      }
    },
    [tracks.length, isPlaying, fadeVolume]
  );

  const nextTrack = useCallback(() => {
    switchWithFade((prev) => (prev + 1) % tracks.length);
  }, [switchWithFade, tracks.length]);

  const prevTrack = useCallback(() => {
    switchWithFade((prev) => (prev - 1 + tracks.length) % tracks.length);
  }, [switchWithFade, tracks.length]);

  const selectTrack = useCallback(
    (index: number) => {
      switchWithFade(() => index);
      setIsPlaying(true);
    },
    [switchWithFade]
  );

  const addLocalTracks = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: MediaTrack[] = Array.from(files).map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      filename: file.name,
      url: URL.createObjectURL(file),
      source: 'local',
    }));
    setTracks((prev) => {
      const next = [...prev, ...added];
      setCurrentIndex(prev.length);
      return next;
    });
    setAudioError(null);
    setIsPlaying(true);
  }, []);

  const addLocalVideos = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: MediaVideo[] = Array.from(files).map((file) => ({
      filename: file.name,
      url: URL.createObjectURL(file),
      sizeBytes: file.size,
      format: file.name.split('.').pop()?.toLowerCase() || 'mp4',
    }));
    setVideos((prev) => [...prev, ...added]);
    setCustomVideoUrl(added[0].url);
  }, []);

  const enterAcademy = useCallback(() => {
    setEnteredAcademy(true);
    const audio = audioElRef.current;
    const first = tracks[currentIndex] || tracks[0];
    if (!audio || !first) return;

    const targetHref = new URL(first.url, window.location.origin).href;
    if (audio.src !== targetHref) {
      audio.src = first.url;
      audio.load();
    }
    audio.muted = mutedRef.current;
    audio.volume = 0;

    // Trigger playback directly inside the user click gesture
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        setAudioError(null);
        fadeVolume(mutedRef.current ? 0 : volumeRef.current, 450);
      })
      .catch(() => {
        setIsPlaying(false);
        setAudioError(
          'Audio playback was prevented by browser settings. Press Play in the audio bar.'
        );
      });
  }, [tracks, currentIndex, fadeVolume]);

  return (
    <AudioContext.Provider
      value={{
        tracks,
        videos,
        currentTrack,
        currentIndex,
        isPlaying,
        isMuted,
        volume,
        audioError,
        enteredAcademy,
        backdropEnabled,
        customVideoUrl,
        setBackdropEnabled,
        setCustomVideoUrl,
        addLocalVideos,
        enterAcademy,
        togglePlay,
        toggleMute,
        setVolume,
        nextTrack,
        prevTrack,
        selectTrack,
        addLocalTracks,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used inside AudioProvider');
  }
  return ctx;
}
