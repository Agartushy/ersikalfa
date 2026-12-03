import { useState } from 'react';
import { Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { PRESET_AVATARS } from '../data/curriculum';
import type { UserAccount } from '../types';

export function AuthPage({ mode }: { mode: 'login' | 'register' | 'forgot' }) {
  const { setSession, navigate } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(PRESET_AVATARS[0].url);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [verifyToken, setVerifyToken] = useState<string | null>(null);
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStage, setResetStage] = useState<'request' | 'confirm'>('request');

  const handleAvatarUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await apiFetch<{ user: UserAccount; token: string }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          }
        );
        setSession(res.user, res.token);
        navigate('home');
      } else if (mode === 'register') {
        let finalAvatar = avatarUrl;
        const res = await apiFetch<{
          user: UserAccount;
          token: string;
          verificationToken?: string;
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            username,
            display_name: displayName,
            avatar_url: finalAvatar.startsWith('data:')
              ? PRESET_AVATARS[0].url
              : finalAvatar,
            bio,
          }),
        });
        setSession(res.user, res.token);

        if (finalAvatar.startsWith('data:')) {
          try {
            const up = await apiFetch<{ url: string }>('/api/upload', {
              method: 'POST',
              body: JSON.stringify({ bucket: 'avatars', dataUrl: finalAvatar }),
            });
            finalAvatar = up.url;
            const prof = await apiFetch<{ user: UserAccount }>('/api/profiles/me', {
              method: 'PATCH',
              body: JSON.stringify({ avatar_url: finalAvatar }),
            });
            setSession(prof.user, res.token);
          } catch {
            // Keep preset avatar if upload fails
          }
        }

        if (res.verificationToken) {
          setVerifyToken(res.verificationToken);
          setInfo('Account created! Click below to verify your email address.');
        } else {
          navigate('home');
        }
      } else if (mode === 'forgot') {
        if (resetStage === 'request') {
          const res = await apiFetch<{ message: string; resetToken?: string }>(
            '/api/auth/forgot-password',
            {
              method: 'POST',
              body: JSON.stringify({ email }),
            }
          );
          if (res.resetToken) {
            setResetTokenInput(res.resetToken);
          }
          setInfo(res.message);
          setResetStage('confirm');
        } else {
          await apiFetch('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({
              token: resetTokenInput,
              password: newPassword,
            }),
          });
          setInfo('Password updated! You can now sign in.');
          setTimeout(() => navigate('login'), 1200);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyNow = async () => {
    if (!verifyToken) return;
    await apiFetch('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token: verifyToken }),
    });
    navigate('home');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="p-6 sm:p-8 rounded-2xl glass-panel space-y-5">
        <div>
          <p className="text-[11px] font-medium text-pink-400 uppercase tracking-wider mb-1">
            Grand Line Academy Account
          </p>
          <h1 className="font-display text-2xl font-bold text-white">
            {mode === 'login'
              ? 'Sign In'
              : mode === 'register'
                ? 'Create Creator Account'
                : 'Reset Password'}
          </h1>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-pink-950/50 border border-pink-500/35 text-xs text-pink-200">
            {error}
          </div>
        )}
        {info && (
          <div className="p-3 rounded-xl bg-cyan-950/50 border border-cyan-500/35 text-xs text-cyan-200 space-y-2">
            <p>{info}</p>
            {verifyToken && (
              <button
                type="button"
                onClick={handleVerifyNow}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white font-semibold cursor-pointer"
              >
                Verify Email & Continue
              </button>
            )}
          </div>
        )}

        {!verifyToken && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'forgot' && resetStage === 'confirm' ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-violet-200 mb-1">
                    Reset Token
                  </label>
                  <input
                    type="text"
                    required
                    value={resetTokenInput}
                    onChange={(e) => setResetTokenInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-violet-200 mb-1">
                    New Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-violet-200 mb-1">
                    {mode === 'login' ? 'Email or Username' : 'Email Address'}
                  </label>
                  <input
                    type={mode === 'login' ? 'text' : 'email'}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white focus:outline-none focus:border-pink-400"
                  />
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <label className="block text-xs font-medium text-violet-200 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white focus:outline-none focus:border-pink-400"
                    />
                  </div>
                )}

                {mode === 'register' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-violet-200 mb-1">
                          Username
                        </label>
                        <input
                          type="text"
                          required
                          pattern="[a-zA-Z0-9_]{3,32}"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="luffy_dev"
                          className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-violet-200 mb-1">
                          Display Name
                        </label>
                        <input
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Monkey D. Luffy"
                          className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-violet-200 mb-1">
                        Biography (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Tell the community what you are building..."
                        className="w-full px-3 py-2 rounded-lg bg-[#0D081D] border border-violet-400/25 text-sm text-white"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-medium text-violet-200">
                          Choose Avatar
                        </label>
                        <label className="inline-flex items-center gap-1 text-xs text-pink-400 cursor-pointer hover:underline">
                          <Upload className="w-3 h-3" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-6 gap-2">
                        {PRESET_AVATARS.map((item) => (
                          <button
                            key={item.url}
                            type="button"
                            onClick={() => setAvatarUrl(item.url)}
                            className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                              avatarUrl === item.url
                                ? 'border-pink-400'
                                : 'border-violet-400/20'
                            }`}
                          >
                            <img
                              src={item.url}
                              alt={item.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-sm font-semibold text-white hover:from-pink-400 hover:to-violet-500 disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Submitting...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : resetStage === 'request'
                      ? 'Send Reset Token'
                      : 'Update Password'}
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-violet-400/15 flex items-center justify-between text-xs text-violet-300/75">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => navigate('forgot-password')}
                className="hover:text-white cursor-pointer"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => navigate('register')}
                className="text-pink-400 hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate('login')}
              className="text-pink-400 hover:underline cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
