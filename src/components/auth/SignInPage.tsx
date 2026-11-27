import { useState, type FormEvent } from 'react';
import AuthAlert from '@/components/auth/AuthAlert';
import AuthField from '@/components/auth/AuthField';
import AuthLayout from '@/components/auth/AuthLayout';
import GoogleButton from '@/components/auth/GoogleButton';
import Icon from '@/components/ui/Icon';
import { signIn } from '@/lib/auth';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  account_disabled: 'This account has been disabled. Please contact an administrator.',
  oauth_cancelled: 'Google sign-in was cancelled.',
  oauth_email_unverified: 'Please verify your Google email address before signing in.',
  oauth_unavailable: 'Google sign-in is not configured yet. Please use email and password.',
};

function readOAuthError(): string {
  const code = new URLSearchParams(window.location.search).get('error');
  if (!code) return '';
  return OAUTH_ERROR_MESSAGES[code] ?? 'Google sign-in could not be completed. Please try again.';
}

export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(readOAuthError);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Enter both your email and password to continue.');
      return;
    }

    setLoading(true);
    try {
      await signIn(email.trim(), password);
      window.location.replace('/admin');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to sign in. Please try again.');
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      kicker="WELCOME BACK"
      title="Sign in to your account"
      description="Sign in to continue to your Yazdani Enterprises account."
      footer={
        <>
          Need an account?{' '}
          <a href="/admin/register" className="font-semibold text-[#E5C158] hover:text-[#F5D97B]">
            Create Account
          </a>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {error ? <AuthAlert message={error} /> : null}

          <AuthField
            id="email"
            label="Email Address"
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
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            trailing={
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#C9B98F] transition-colors hover:bg-[#D4AF37]/10 hover:text-[#E5C158] focus:outline-none focus:ring-1 focus:ring-[#E5C158]/50"
              >
                <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[20px]" />
              </button>
            }
          />

          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] font-label-lg text-[14px] font-bold uppercase tracking-[0.08em] text-[#2A2100] shadow-[0_8px_24px_rgba(212,175,55,0.22)] transition-colors hover:bg-[#E5C158] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2A2100]/30 border-t-[#2A2100]" />
                Signing in…
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <GoogleButton />
      </div>
    </AuthLayout>
  );
}
