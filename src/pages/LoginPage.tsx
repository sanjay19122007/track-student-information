import { GraduationCap, ShieldCheck, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { signIn, error, clearError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left visual panel */}
      <div className="relative hidden lg:block lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#0B1F3A]">
        <img
          src="/src/assets/images/campus_login_hero_1798715436229.jpg"
          alt="Northgate campus library and atrium at dusk"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#071529]/92 via-[#0B1F3A]/45 to-[#1D4ED8]/18" />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-14 text-white">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#FCD34D]">
            <GraduationCap className="h-5 w-5" />
            <span>Northgate University</span>
          </div>
          <h1 className="mt-4 max-w-xl text-3xl xl:text-4xl font-semibold tracking-tight leading-tight text-balance">
            Academic records, faculty rosters, and enrollment workflows in one administrative portal.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-200/90">
            Manage students, instructors, degree programs, and departments with live relational database storage and role-based administrator access.
          </p>
        </div>
      </div>

      {/* Right authentication panel */}
      <div className="flex flex-col justify-between lg:col-span-6 xl:col-span-5 px-6 py-10 sm:px-12 lg:px-14 bg-white border-t-4 border-t-[#2563EB] lg:border-t-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#FBBF24] to-[#D97706] text-[#0B1F3A] shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-[#0B1F3A]">
            Northgate Registrar
          </span>
        </div>

        <div className="mx-auto w-full max-w-sm py-12">
          <h2 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            Administrator sign in
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Use your authorized Google account to access the student administration dashboard.
          </p>

          {error && (
            <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={clearError}
                  className="mt-1 text-xs font-semibold underline hover:no-underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors shadow-sm shadow-[#1D4ED8]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#FFFFFF"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            </button>
          </div>

          <div className="mt-8 border-t border-[#E2E8F0] pt-6">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#64748B]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF]" />
              <p>
                Access is protected with verified token authentication and role permissions managed in the Administrators console.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#64748B]">
          Northgate University Registrar Office
        </p>
      </div>
    </div>
  );
}
