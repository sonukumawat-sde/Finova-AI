import { ReactNode, useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Receipt,
  Sparkles,
  Wallet,
  BarChart3,
  Settings,
  Sun,
  Moon,
  LogOut,
  Plus,
  Search,
  ChevronsLeft,
  ChevronsRight,
  ChevronRight,
  Menu,
  X,
  User as UserIcon,
  Cpu,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/providers/ThemeProvider';
import { useAuth } from '@/providers/AuthProvider';
import { FinovaLogo } from '@/components/brand/FinovaLogo';
import ExpenseService from '@/services/expense';
import { cn } from '@/lib/utils';

export { FinovaLogo };

const navItems = [
  { path: '/', label: 'Home', icon: Home, end: true },
  { path: '/transactions', label: 'Expenses', icon: Receipt, end: false },
  { path: '/budget', label: 'Budgets', icon: Wallet, end: true },
  { path: '/analytics', label: 'Analytics', icon: BarChart3, end: true },
  { path: '/parse', label: 'Finova AI', icon: Sparkles, end: true },
];

function getInitials(name?: string) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '');
}

export default function AppLayout({
  breadcrumb,
  title,
  subtitle,
  actions,
  children,
}: {
  breadcrumb?: string;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const { data: mlStatus } = useQuery({
    queryKey: ['ml-status'],
    queryFn: () => ExpenseService.getMLStatus(),
    staleTime: 30_000,
    retry: false,
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleNavSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = navSearch.trim();
    navigate(q ? `/transactions?q=${encodeURIComponent(q)}` : '/transactions');
  };

  const activeBreadcrumb = breadcrumb || title || 'Home';

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Left Sidebar — Exact Unstop 2026 Layout */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-background transition-all duration-200 select-none',
          collapsed ? 'w-[76px] px-2.5 py-4' : 'w-[244px] px-4 py-4'
        )}
      >
        {/* Top Logo + Collapse Toggle */}
        <div className={cn('flex items-center mb-4', collapsed ? 'justify-center' : 'justify-between px-1')}>
          <button type="button" onClick={() => navigate('/')} aria-label="Go to dashboard" className="focus:outline-none">
            <FinovaLogo size="sm" showWordmark={!collapsed} />
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-muted-foreground hover:bg-card hover:text-foreground transition-colors"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="mx-auto mb-3 p-1.5 rounded-lg text-muted-foreground hover:bg-card hover:text-foreground transition-colors"
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        )}

        {/* Unstop "You're viewing as" Switcher Card */}
        {!collapsed && (
          <div className="rounded-2xl bg-[#E5EFFB]/85 dark:bg-card border border-[#DCE7F6] dark:border-border p-2.5 mb-3">
            <p className="text-[11px] font-medium text-[#5A6B82] dark:text-muted-foreground px-1.5 mb-1.5">
              Account currency
            </p>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="w-full rounded-xl bg-card px-2.5 py-2 flex items-center justify-between text-xs font-semibold text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-card/80 transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <UserIcon className="h-3.5 w-3.5 text-[#7C3AED] shrink-0" />
                <span className="truncate">{user?.name?.split(' ')[0] || 'Personal'} · {user?.currency || 'INR'}</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </button>
          </div>
        )}

        {/* Signature Unstop "+ Post" Soft Lavender-Bordered Pill CTA */}
        <button
          type="button"
          onClick={() => navigate('/transactions/new')}
          className={cn(
            'unstop-post-btn rounded-full font-semibold flex items-center justify-center gap-1.5 mb-4',
            collapsed ? 'h-10 w-10 mx-auto' : 'h-10 w-full text-sm'
          )}
          title="Add Expense"
        >
          <Plus className="h-4 w-4" />
          {!collapsed && <span>Add Expense</span>}
        </button>

        {/* Clean Flat Navigation Links */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center rounded-xl transition-colors text-[14px]',
                    collapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2.5',
                    isActive
                      ? 'bg-[#E3E7EE]/85 dark:bg-secondary text-foreground font-semibold'
                      : 'text-[#4B5563] dark:text-muted-foreground font-medium hover:bg-white/60 dark:hover:bg-secondary/60 hover:text-foreground'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-[#0B70E0]' : 'text-[#6B7280] dark:text-muted-foreground')} strokeWidth={isActive ? 2.2 : 1.75} />
                    {!collapsed && <span>{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Sticky Settings Row (Unstop "My Activity ›") */}
        <div className="pt-3 mt-3 border-t border-[#DCE5F2] dark:border-border space-y-1">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center rounded-xl transition-colors text-[14px]',
                collapsed ? 'justify-center h-10 w-10 mx-auto' : 'justify-between px-3 py-2.5',
                isActive
                  ? 'bg-[#E3E7EE]/85 dark:bg-secondary text-foreground font-semibold'
                  : 'text-[#4B5563] dark:text-muted-foreground font-medium hover:bg-white/60 dark:hover:bg-secondary/60'
              )
            }
          >
            <span className="flex items-center gap-3">
              <Settings className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
              {!collapsed && <span>Settings</span>}
            </span>
            {!collapsed && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
          </NavLink>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-card border-r border-border p-4 flex flex-col justify-between shadow-xl animate-fadeIn">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <FinovaLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="h-8 w-8 rounded-full border border-border flex items-center justify-center"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/transactions/new');
                }}
                className="unstop-post-btn w-full h-10 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 my-4"
              >
                <Plus className="h-4 w-4" /> Add Expense
              </button>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors',
                          isActive ? 'bg-secondary text-foreground font-semibold' : 'text-muted-foreground hover:bg-secondary/60'
                        )
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
                <NavLink
                  to="/settings"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors',
                      isActive ? 'bg-secondary text-foreground font-semibold' : 'text-muted-foreground hover:bg-secondary/60'
                    )
                  }
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </NavLink>
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 rounded-full border border-border py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-3.5 w-3.5" /> Log out
            </button>
          </div>
        </div>
      )}

      {/* Main White Rounded Container — Signature Unstop Screenshot Frame */}
      <div className="flex-1 min-w-0 lg:pt-3 lg:pr-0 flex flex-col">
        <div className="flex-1 bg-card lg:rounded-tl-[24px] border-t lg:border-l border-[#DDE6F3] dark:border-border flex flex-col min-h-[calc(100vh-12px)]">
          {/* Slim Clean Top Header Inside White Panel */}
          <header className="sticky top-0 z-30 h-16 bg-card lg:rounded-tl-[24px] border-b border-border px-4 sm:px-7 flex items-center justify-between gap-4">
            {/* Left: Mobile Menu + Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden h-9 w-9 rounded-full border border-border flex items-center justify-center shrink-0"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="lg:hidden shrink-0">
                <FinovaLogo size="sm" showWordmark={false} />
              </div>
              <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground min-w-0">
                <button type="button" onClick={() => navigate('/')} aria-label="Home" className="hover:text-foreground transition-colors">
                  <Home className="h-3.5 w-3.5" />
                </button>
                <span className="text-border">/</span>
                <span className="text-foreground font-medium truncate">{activeBreadcrumb}</span>
              </div>
            </div>

            {/* Center: Unstop's Clean Soft-Gray Rounded Search Bar */}
            <form
              onSubmit={handleNavSearch}
              className="hidden md:flex items-center gap-2.5 h-10 w-full max-w-sm rounded-full border border-border bg-[#F9FAFB] dark:bg-secondary/60 px-4 focus-within:border-[#0B70E0] focus-within:bg-card transition-all"
            >
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
              <input
                id="global-search"
                name="search"
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search expenses..."
                aria-label="Search expenses"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </form>

            {/* Right: Soft Blue Status Pill + Theme + Logout + Avatar */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/parse')}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full unstop-status-pill text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>{mlStatus?.online ? 'ML Online' : 'AI Ready'}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className="hidden sm:flex h-9 w-9 rounded-full items-center justify-center text-muted-foreground hover:bg-secondary hover:text-destructive transition-colors"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  title={user.name}
                  aria-label={`Open settings for ${user.name}`}
                  className="h-9 w-9 rounded-full bg-[#1C4980] text-white text-xs font-bold uppercase flex items-center justify-center hover:opacity-90 transition-opacity"
                >
                  {getInitials(user.name)}
                </button>
              )}
            </div>
          </header>

          {/* Main Workspace Content */}
          <main className="flex-1 px-4 sm:px-7 py-6 sm:py-7 max-w-[1220px] w-full animate-fadeIn">
            {(title || actions) && (
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
                <div>
                  {title && (
                    <h1 className="text-2xl sm:text-[30px] font-bold tracking-[-0.025em] text-foreground leading-tight">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
                  )}
                </div>
                {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
