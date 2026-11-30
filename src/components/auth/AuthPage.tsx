import { useEffect, useState, type FormEvent } from 'react';
import AuthAlert from '@/components/auth/AuthAlert';
import AuthField from '@/components/auth/AuthField';
import GoogleButton from '@/components/auth/GoogleButton';
import Icon from '@/components/ui/Icon';
import { requestPasswordReset, signIn, signUp } from '@/lib/auth';

type AuthTab = 'signin' | 'signup';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  account_disabled: 'This account has been disabled. Please contact an administrator.',
  oauth_cancelled: 'Google sign-in was cancelled.',
  oauth_email_unverified: 'Please verify your Google email address before signing in.',
  oauth_unavailable: 'Google sign-in is not configured yet. Please use email and password.',
};

function getTabFromPath(pathname: string): AuthTab {
  return pathname === '/register' || pathname === '/admin/register' ? 'signup' : 'signin';
}

function readOAuthError(): string {
  const code = new URLSearchParams(window.location.search).get('error');
  if (!code) return '';
  return OAUTH_ERROR_MESSAGES[code] ?? 'Google sign-in could not be completed. Please try again.';
}

export default function AuthPage() {
  const initialPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const [routePrefix] = useState(() => (initialPath.startsWith('/admin') ? '/admin' : ''));
  const [tab, setTab] = useState<AuthTab>(() => getTabFromPath(initialPath));
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(readOAuthError);
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  useEffect(() => {
    const syncTabWithRoute = () => {
      const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
      setTab(getTabFromPath(pathname));
      setError('');
      setForgotOpen(false);
    };
    window.addEventListener('popstate', syncTabWithRoute);
    return () => window.removeEventListener('popstate', syncTabWithRoute);
  }, []);

  function closeForgot() {
    setForgotOpen(false);
    setForgotError('');
    setForgotMessage('');
  }

  function switchTab(next: AuthTab) {
    if (next === tab) return;
    setTab(next);
    setError('');
    closeForgot();
    window.history.pushState({}, '', `${routePrefix}${next === 'signin' ? '/login' : '/register'}`);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (tab === 'signin') {
      if (!email.trim() || !password) {
        setError('Enter both your email and password to continue.');
        return;
      }
    } else if (!fullName.trim() || !email.trim() || !password) {
      setError('Enter your full name, email, and password to continue.');
      return;
    } else if (password.length < 8) {
      setError('Use a password of at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const response =
        tab === 'signin'
          ? await signIn(email.trim(), password)
          : await signUp(fullName.trim(), email.trim(), password);
      window.location.replace(response.user.role === 'admin' ? '/admin' : '/');
    } catch (caught) {
      const fallback = tab === 'signin' ? 'Unable to sign in. Please try again.' : 'Unable to create your account. Please try again.';
      setError(caught instanceof Error && caught.message ? caught.message : fallback);
      setLoading(false);
    }
  }

  async function handleForgotSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setForgotError('');
    if (!forgotEmail.trim()) {
      setForgotError('Enter your email address.');
      return;
    }

    setForgotLoading(true);
    try {
      const response = await requestPasswordReset(forgotEmail.trim());
      setForgotMessage(response.message);
    } catch (caught) {
      setForgotError(caught instanceof Error ? caught.message : 'Unable to send the reset link. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  }

  const isSignIn = tab === 'signin';
  const showForgotForm = isSignIn && forgotOpen;

  return (
    <div className="relative min-h-[100dvh] bg-[#0B0B0B] text-[#F5F1E8]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_-15%,rgba(212,175,55,0.09),transparent_50%)]" />

      <main className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[460px] flex-col px-6 py-5 sm:px-8 sm:py-8">
        <div className="flex items-start justify-between gap-4">
          <span className="font-label-kicker text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
            {showForgotForm ? 'Reset Password' : isSignIn ? 'Sign In' : 'Create Account'}
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => window.location.assign('/')}
            className="flex h-8 w-8 items-center justify-center text-[#C9B98F] transition-colors hover:text-[#E5C158] focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/50"
          >
            <Icon name="close" className="text-[22px]" />
          </button>
        </div>

        <h1
          className={
            isSignIn && !showForgotForm
              ? 'mt-4 whitespace-nowrap font-headline-md text-[clamp(1.55rem,6.6vw,2.15rem)] font-semibold leading-tight text-[#F5F1E8]'
              : 'mt-4 font-headline-md text-3xl font-semibold leading-tight text-[#F5F1E8] sm:text-headline-md sm:leading-[38px]'
          }
        >
          {showForgotForm ? 'Reset your password' : isSignIn ? 'Sign in to your account' : 'Create your account'}
        </h1>

        {!showForgotForm ? (
          <div
            role="tablist"
            aria-label="Authentication"
            className="mt-4 mb-5 grid w-full grid-cols-2 border-b border-[#D4AF37]/20"
          >
            {([
              { id: 'signin' as const, label: 'Sign In' },
              { id: 'signup' as const, label: 'Create Account' },
            ]).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={active}
                  aria-controls="auth-panel"
                  onClick={() => switchTab(item.id)}
                  className={`relative flex h-10 items-center justify-center font-label-kicker text-[11px] uppercase tracking-[0.18em] transition-colors focus:outline-none ${
                    active ? 'text-[#D4AF37]' : 'text-[#8C8578] hover:text-[#F5F1E8]'
                  }`}
                >
                  {item.label}
                  {active ? <span className="absolute inset-x-0 -bottom-px h-[2px] bg-[#D4AF37]" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}

        <div
          key={showForgotForm ? 'forgot' : tab}
          role="tabpanel"
          id="auth-panel"
          aria-labelledby={showForgotForm ? undefined : `tab-${tab}`}
          className={`animate-fade-in ${showForgotForm ? 'mt-5' : ''}`}
        >
          {showForgotForm ? (
            <div className="space-y-3.5">
              {forgotMessage ? (
                <div
                  role="status"
                  className="border-l-2 border-[#D4AF37] bg-[#141414] px-3 py-2.5 font-body-sm text-[13px] leading-relaxed text-[#E5C158]"
                >
                  {forgotMessage}
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} className="space-y-3.5" noValidate>
                  <p className="font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">
                    Enter your email and we&apos;ll send you a link to reset your password.
                  </p>
                  {forgotError ? <AuthAlert message={forgotError} /> : null}
                  <AuthField
                    id="forgot_email"
                    label="Email"
                    type="email"
                    value={forgotEmail}
                    onChange={setForgotEmail}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-[#D4AF37] py-2.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#2A2100] transition-colors hover:bg-[#E5C158] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {forgotLoading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2A2100]/30 border-t-[#2A2100]" />
                        Sending…
                      </>
                    ) : (
                      'Send Reset Link'
                    )}
                  </button>
                </form>
              )}

              <div className="text-center">
                <button
                  type="button"
                  onClick={closeForgot}
                  className="font-label-kicker text-[10px] uppercase tracking-[0.18em] text-[#D4AF37] transition-colors hover:text-[#E5C158] focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/50"
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              {error ? <AuthAlert message={error} /> : null}

              {!isSignIn ? (
                <AuthField
                  id="full_name"
                  label="Full Name"
                  value={fullName}
                  onChange={setFullName}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              ) : null}

              <AuthField
                id="email"
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />

              <AuthField
                id="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={setPassword}
                placeholder="••••••••"
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                required
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="flex h-8 w-8 items-center justify-center text-[#8C8578] transition-colors hover:text-[#E5C158] focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/50"
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[20px]" />
                  </button>
                }
              />

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-[#D4AF37] py-2.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#2A2100] transition-colors hover:bg-[#E5C158] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2A2100]/30 border-t-[#2A2100]" />
                    Please wait…
                  </>
                ) : isSignIn ? (
                  'Sign In'
                ) : (
                  'Create Account'
                )}
              </button>

              {isSignIn ? <GoogleButton /> : null}
            </form>
          )}
        </div>

        {isSignIn && !forgotOpen ? (
          <div className="mt-3.5 text-center">
            <button
              type="button"
              onClick={() => {
                setForgotEmail(email.trim());
                setForgotError('');
                setForgotMessage('');
                setForgotOpen(true);
              }}
              className="font-label-kicker text-[10px] uppercase tracking-[0.18em] text-[#D4AF37] transition-colors hover:text-[#E5C158] focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/50"
            >
              Forgot password?
            </button>
          </div>
        ) : null}
      </main>
    </div>
  );
}
