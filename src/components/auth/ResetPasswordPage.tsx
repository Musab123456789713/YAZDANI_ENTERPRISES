import { useState, type FormEvent } from 'react';
import AuthAlert from '@/components/auth/AuthAlert';
import AuthField from '@/components/auth/AuthField';
import Icon from '@/components/ui/Icon';
import { resetPassword } from '@/lib/auth';

export default function ResetPasswordPage() {
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const signInPath = window.location.pathname.startsWith('/admin') ? '/admin/login' : '/login';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Use a password of at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await resetPassword(token, password, confirmPassword);
      setSuccessMessage(response.message);
      setSuccess(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to reset your password. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-[100dvh] bg-[#0B0B0B] text-[#F5F1E8]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_-15%,rgba(212,175,55,0.09),transparent_50%)]" />

      <main className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[460px] flex-col px-6 py-5 sm:px-8 sm:py-8">
        <div className="flex items-start justify-between gap-4">
          <span className="font-label-kicker text-[10px] uppercase tracking-[0.22em] text-[#D4AF37]">
            Reset Password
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

        <h1 className="mt-4 font-headline-md text-3xl font-semibold leading-tight text-[#F5F1E8] sm:text-headline-md sm:leading-[38px]">
          Reset your password
        </h1>

        <div className="mt-5">
          {!token ? (
            <div className="space-y-3.5">
              <AuthAlert message="This password reset link is invalid or has expired. Please request a new one from the sign in page." />
              <a
                href={signInPath}
                className="flex h-11 w-full items-center justify-center rounded-none bg-[#D4AF37] py-2.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#2A2100] transition-colors hover:bg-[#E5C158]"
              >
                Sign In
              </a>
            </div>
          ) : success ? (
            <div className="space-y-3.5">
              <div
                role="status"
                className="flex items-start gap-2 border-l-2 border-[#D4AF37] bg-[#141414] px-3 py-2.5 font-body-sm text-[13px] leading-relaxed text-[#E5C158]"
              >
                <Icon name="check_circle" className="mt-0.5 text-[18px]" />
                <span>{successMessage || 'Your password has been reset. You can now sign in.'}</span>
              </div>
              <a
                href={signInPath}
                className="flex h-11 w-full items-center justify-center rounded-none bg-[#D4AF37] py-2.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#2A2100] transition-colors hover:bg-[#E5C158]"
              >
                Sign In
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              <p className="font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">
                Choose a new password of at least 8 characters for your account.
              </p>
              {error ? <AuthAlert message={error} /> : null}

              <AuthField
                id="new_password"
                label="New Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={setPassword}
                placeholder="••••••••"
                autoComplete="new-password"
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

              <AuthField
                id="confirm_password"
                label="Confirm Password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="••••••••"
                autoComplete="new-password"
                required
              />

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-none bg-[#D4AF37] py-2.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#2A2100] transition-colors hover:bg-[#E5C158] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2A2100]/30 border-t-[#2A2100]" />
                    Resetting…
                  </>
                ) : (
                  'Reset Password'
                )}
              </button>

              <div className="text-center">
                <a
                  href={signInPath}
                  className="font-label-kicker text-[10px] uppercase tracking-[0.18em] text-[#D4AF37] transition-colors hover:text-[#E5C158] focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/50"
                >
                  Back to Sign In
                </a>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
