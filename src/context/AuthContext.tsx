import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch, getApiToken, setApiToken } from '../lib/api';
import type {
  AppPage,
  NotificationItem,
  PlaygroundSeed,
  UserAccount,
} from '../types';

interface AuthContextValue {
  user: UserAccount | null;
  loading: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  page: AppPage;
  selectedProjectId: string | null;
  selectedProfileUsername: string | null;
  playgroundSeed: PlaygroundSeed | null;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  navigate: (
    page: AppPage,
    opts?: {
      projectId?: string;
      username?: string;
      playgroundSeed?: PlaygroundSeed;
    }
  ) => void;
  setSession: (user: UserAccount | null, token: string | null) => void;
  refreshSession: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState<AppPage>('home');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedProfileUsername, setSelectedProfileUsername] = useState<string | null>(
    null
  );
  const [playgroundSeed, setPlaygroundSeed] = useState<PlaygroundSeed | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await apiFetch<{ notifications: NotificationItem[] }>(
        '/api/notifications'
      );
      setNotifications(res.notifications);
    } catch {
      setNotifications([]);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: UserAccount | null; token: string | null }>(
        '/api/auth/session'
      );
      setUser(res.user);
      setApiToken(res.token ?? null);
    } catch {
      setUser(null);
      setApiToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  // Real-time SSE notification subscription when logged in
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    refreshNotifications();

    const token = getApiToken();
    const url = token
      ? `/api/notifications/stream`
      : '/api/notifications/stream';
    const eventSource = new EventSource(url, { withCredentials: true });
    eventSource.onmessage = (event) => {
      try {
        const incoming = JSON.parse(event.data) as NotificationItem;
        setNotifications((prev) => [incoming, ...prev]);
      } catch {
        // Ignore malformed heartbeat frames
      }
    };
    return () => {
      eventSource.close();
    };
  }, [user, refreshNotifications]);

  // Global keyboard shortcut Cmd/Ctrl+K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = useCallback(
    (
      nextPage: AppPage,
      opts?: {
        projectId?: string;
        username?: string;
        playgroundSeed?: PlaygroundSeed;
      }
    ) => {
      setPage(nextPage);
      if (opts?.projectId !== undefined) setSelectedProjectId(opts.projectId);
      if (opts?.username !== undefined) setSelectedProfileUsername(opts.username);
      if (opts?.playgroundSeed !== undefined) setPlaygroundSeed(opts.playgroundSeed);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const setSession = useCallback((nextUser: UserAccount | null, token: string | null) => {
    setApiToken(token);
    setUser(nextUser);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await apiFetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // Ignore error
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    setApiToken(null);
    setUser(null);
    setNotifications([]);
    setPage('home');
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notifications,
        unreadCount,
        page,
        selectedProjectId,
        selectedProfileUsername,
        playgroundSeed,
        searchOpen,
        setSearchOpen,
        navigate,
        setSession,
        refreshSession,
        refreshNotifications,
        markAllNotificationsRead,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
