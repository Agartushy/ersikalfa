import { useState } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  FolderKanban,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppPage } from '../types';

export function Navbar() {
  const {
    user,
    page,
    notifications,
    unreadCount,
    navigate,
    markAllNotificationsRead,
    setSearchOpen,
    logout,
  } = useAuth();

  const [openMenu, setOpenMenu] = useState<'user' | 'notif' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (target: AppPage, opts?: { username?: string }) => {
    setOpenMenu(null);
    setMobileOpen(false);
    navigate(target, opts);
  };

  const navItems: { page: AppPage; label: string }[] = [
    { page: 'home', label: 'Home' },
    { page: 'academy', label: 'Academy' },
    { page: 'resources', label: 'Resources' },
    { page: 'playground', label: 'Playground' },
    { page: 'community', label: 'Community' },
    { page: 'creators', label: 'Creators' },
    { page: 'ai-assistant', label: 'AI Assistant' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#070510]/80 backdrop-blur-xl border-b border-violet-400/15">
      <div className="max-w-[980px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Compact Brand */}
        <button
          type="button"
          onClick={() => go('home')}
          className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
        >
          <span className="w-6 h-6 rounded-lg overflow-hidden border border-pink-400/40 shrink-0">
            <img
              src="/gallery/One%20Piece.jpg"
              alt="Grand Line Academy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </span>
          <span>Grand Line Academy</span>
        </button>

        {/* Compact Centered Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-4 text-xs font-medium text-violet-200/75"
        >
          {navItems.map((item) => {
            const active = page === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => go(item.page)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                  active
                    ? 'text-pink-400'
                    : 'hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#130D24]/90 border border-violet-400/20 text-violet-300 hover:text-white hover:border-pink-400/35 transition-colors cursor-pointer"
            aria-label="Global Search"
            title="Search (⌘K)"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {user ? (
            <>
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((prev) => (prev === 'notif' ? null : 'notif'))
                  }
                  className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#130D24]/90 border border-violet-400/20 text-violet-300 hover:text-white transition-colors cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-pink-500 text-white font-mono-tabular text-[10px] font-semibold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {openMenu === 'notif' && (
                  <div className="absolute right-0 mt-2.5 w-72 rounded-xl glass-panel overflow-hidden z-50">
                    <div className="flex items-center justify-between px-3.5 py-2 border-b border-violet-400/15">
                      <span className="text-xs font-semibold text-white">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] text-pink-400 hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-violet-400/10">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-violet-300/60 text-center">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setOpenMenu(null);
                              if (n.project_id) {
                                navigate('project', { projectId: n.project_id });
                              } else {
                                navigate('profile', { username: n.actor_username });
                              }
                            }}
                            className={`w-full text-left px-3.5 py-2 flex items-start gap-2 hover:bg-violet-500/10 cursor-pointer ${
                              !n.is_read ? 'bg-pink-500/10' : ''
                            }`}
                          >
                            <img
                              src={
                                n.actor_avatar_url ||
                                '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
                              }
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-6 h-6 rounded-full object-cover shrink-0 mt-0.5"
                            />
                            <div className="min-w-0">
                              <p className="text-xs text-violet-100 leading-snug">
                                {n.message}
                              </p>
                              <p className="text-[10px] text-violet-300/55 mt-0.5 font-mono-tabular">
                                {new Date(n.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((prev) => (prev === 'user' ? null : 'user'))
                  }
                  className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-lg bg-[#130D24]/90 border border-violet-400/20 hover:border-pink-400/35 transition-colors cursor-pointer"
                  aria-label="Account menu"
                >
                  <img
                    src={
                      user.avatar_url ||
                      '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg'
                    }
                    alt={user.display_name}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-md object-cover"
                  />
                  <span className="hidden sm:inline text-xs font-medium text-violet-100 max-w-[82px] truncate">
                    {user.username}
                  </span>
                  <ChevronDown className="w-3 h-3 text-violet-300/70" />
                </button>

                {openMenu === 'user' && (
                  <div className="absolute right-0 mt-2.5 w-52 rounded-xl glass-panel p-1.5 z-50">
                    <div className="px-3 py-1.5 border-b border-violet-400/15 mb-1">
                      <p className="text-xs font-semibold text-white truncate">
                        {user.display_name}
                      </p>
                      <p className="text-[11px] text-violet-300/60 truncate">
                        @{user.username}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => go('profile', { username: user.username })}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-violet-100 hover:bg-violet-500/15 cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-cyan-300" />
                      <span>My Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('library')}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-violet-100 hover:bg-violet-500/15 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-violet-300" />
                      <span>My Library</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('studio')}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-violet-100 hover:bg-violet-500/15 cursor-pointer"
                    >
                      <FolderKanban className="w-3.5 h-3.5 text-pink-400" />
                      <span>Creator Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('html-reference')}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-violet-100 hover:bg-violet-500/15 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                      <span>HTML Reference</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('admin')}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-violet-100 hover:bg-violet-500/15 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                      <span>Admin & Moderation</span>
                    </button>
                    <div className="my-1 border-t border-violet-400/15" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-pink-400 hover:bg-pink-500/10 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => go('login')}
                className="px-2.5 py-1.5 text-xs font-medium text-violet-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => go('register')}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-pink-500 to-violet-600 rounded-lg hover:from-pink-400 hover:to-violet-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Register
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((m) => !m)}
            className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#130D24] border border-violet-400/20 text-violet-200"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-violet-400/15 bg-[#070510]/95 px-4 py-3 grid grid-cols-2 gap-2">
          {[
            ...navItems,
            { page: 'explore' as AppPage, label: 'Explore' },
            { page: 'html-reference' as AppPage, label: 'HTML Docs' },
            ...(user
              ? [
                  { page: 'library' as AppPage, label: 'My Library' },
                  { page: 'studio' as AppPage, label: 'Studio' },
                ]
              : []),
          ].map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => go(item.page)}
              className={`text-left px-3 py-2 rounded-lg text-xs font-medium ${
                page === item.page
                  ? 'bg-pink-500/20 text-pink-300 border border-pink-400/30'
                  : 'bg-[#130D24] text-violet-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
