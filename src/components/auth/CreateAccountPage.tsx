import { useState, type FormEvent } from 'react';
import AuthAlert from '@/components/auth/AuthAlert';
import AuthField from '@/components/auth/AuthField';
import AuthLayout from '@/components/auth/AuthLayout';
import GoogleButton from '@/components/auth/GoogleButton';
import Icon from '@/components/ui/Icon';
import { signUp } from '@/lib/auth';

export default function CreateAccountPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim()) {
      setError('Enter your full name and email address.');
      return;
    }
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
      await signUp(fullName.trim(), email.trim(), password);
      window.location.replace('/admin');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to create account. Please try again.');
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      kicker="GET STARTED"
      title="Create your account"
      description="Create your Yazdani Enterprises account."
      footer={
        <>
          Already registered?{' '}
          <a href="/admin/login" className="font-semibold text-[#E5C158] hover:text-[#F5D97B]">
            Sign In
          </a>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {error ? <AuthAlert message={error} /> : null}

          <AuthField
            id="full_name"
            label="Full Name"
            value={fullName}
            onChange={setFullName}
            placeholder="Enter your full name"
            autoComplete="name"
            required
          />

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
            placeholder="At least 8 characters"
            autoComplete="new-password"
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

          <AuthField
            id="confirm_password"
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Repeat your password"
            autoComplete="new-password"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] font-label-lg text-[14px] font-bold uppercase tracking-[0.08em] text-[#2A2100] shadow-[0_8px_24px_rgba(212,175,55,0.22)] transition-colors hover:bg-[#E5C158] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2A2100]/30 border-t-[#2A2100]" />
                Creating account…
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <GoogleButton />
      </div>
    </AuthLayout>
  );
}
