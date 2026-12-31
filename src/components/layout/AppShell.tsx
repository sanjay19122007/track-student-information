import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  BookOpen,
  Building2,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';

const navigation = [
  { name: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { name: 'Students', to: '/students', icon: GraduationCap, end: false },
  { name: 'Teachers', to: '/teachers', icon: Users, end: false },
  { name: 'Courses', to: '/courses', icon: BookOpen, end: false },
  { name: 'Departments', to: '/departments', icon: Building2, end: false },
  { name: 'Administrators', to: '/admins', icon: ShieldCheck, end: false },
];

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/students': 'Students',
  '/teachers': 'Teachers',
  '/courses': 'Courses',
  '/departments': 'Departments',
  '/admins': 'Administrators',
};

function getBreadcrumb(pathname: string): string {
  if (pathname.startsWith('/students/')) return 'Students / Student Profile';
  return routeTitles[pathname] ?? 'Overview';
}

export function AppShell({ children }: { children: ReactNode }) {
  const { admin, firebaseUser, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const displayName = admin?.fullName || firebaseUser?.displayName || 'Administrator';
  const displayEmail = admin?.email || firebaseUser?.email || '';
  const roleLabel =
    admin?.role === 'super_admin'
      ? 'Super Admin'
      : admin?.role === 'registrar'
        ? 'Registrar'
        : 'Administrator';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#0B1F3A] via-[#0F2A4D] to-[#08172C] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#FBBF24] to-[#D97706] text-[#0B1F3A] shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight whitespace-nowrap truncate">
            Northgate Registrar
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-md p-1 text-slate-300 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-[#2563EB]/30'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 bg-[#071529]/45">
        <div className="flex items-center gap-3">
          <Avatar name={displayName} src={firebaseUser?.photoURL} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">{displayName}</p>
            <p className="text-xs text-[#93C5FD] truncate">{roleLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-white/15 hover:text-white transition-colors whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1F3A]/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-t-2 border-t-[#2563EB] border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-[#334155] hover:bg-[#EFF6FF]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#64748B] whitespace-nowrap">
                Administration
              </span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0B1F3A] truncate">
                {getBreadcrumb(location.pathname)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-sm font-medium text-[#0F172A] leading-tight whitespace-nowrap">
                {displayName}
              </span>
              <span className="text-xs text-[#2563EB] leading-tight whitespace-nowrap">
                {displayEmail}
              </span>
            </div>
            <Avatar name={displayName} src={firebaseUser?.photoURL} size="sm" />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
