import { useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Activity, Bot, ChevronDown, FileSearch, GitBranch, LayoutDashboard, Menu, Search, X } from 'lucide-react';
import { useGetDeals } from '@workspace/api-client-react';

const navItems = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/extracts', label: 'Extract review', icon: FileSearch },
  { href: '/mappings', label: 'Field mappings', icon: GitBranch },
  { href: '/assistant', label: 'Analyst assistant', icon: Bot },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const dealsQuery = useGetDeals({ search: query || undefined });
  const deals = dealsQuery.data ?? [];
  const selected = deals[0];

  const pageLabel = useMemo(
    () => navItems.find((item) => item.href === location)?.label ?? 'Overview',
    [location],
  );

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[76px] items-center justify-between border-b border-sidebar-border px-6">
          <Link href="/" data-testid="link-brand" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-sidebar-primary font-bold text-sidebar-primary-foreground">R</span>
            <span>
              <span className="block display text-[17px] font-semibold tracking-tight text-white">REMIC</span>
              <span className="mono block text-[9px] uppercase tracking-[.2em] text-sidebar-foreground/65">intelligence</span>
            </span>
          </Link>
          <button type="button" onClick={() => setMobileOpen(false)} className="rounded-md p-1 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white lg:hidden" data-testid="button-close-menu">
            <X size={18} />
          </button>
        </div>
        <div className="px-4 pt-7">
          <p className="mono mb-3 px-2 text-[10px] uppercase tracking-[.16em] text-sidebar-foreground/45">Workspace</p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = location === item.href;
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} data-testid={`link-nav-${item.label.toLowerCase().replaceAll(' ', '-')}`} className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium ${active ? 'bg-sidebar-accent text-white' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/70 hover:text-white'}`}>
                  <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={active ? 'text-sidebar-primary' : ''} />
                  <span>{item.label}</span>
                  {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary" />}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="mt-auto border-t border-sidebar-border p-4">
          <div className="rounded-md bg-sidebar-accent/70 p-3">
            <div className="mb-2 flex items-center gap-2 text-[11px] text-sidebar-foreground/65"><Activity size={13} className="text-sidebar-primary" /> Pipeline health</div>
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-sidebar/80"><div className="h-full w-[92%] rounded-full bg-sidebar-primary" /></div>
            <div className="flex justify-between mono text-[10px] text-sidebar-foreground/55"><span>92.4% uptime</span><span>Live</span></div>
          </div>
          <div className="mt-4 flex items-center gap-2.5 px-1">
            <div className="grid h-7 w-7 place-items-center rounded-full bg-[#c9a875] text-[11px] font-bold text-[#1b2633]">AR</div>
            <div className="min-w-0"><p className="truncate text-[12px] font-medium text-white">Alex Rivera</p><p className="truncate text-[10px] text-sidebar-foreground/55">Securitization research</p></div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-border bg-background/95 px-5 backdrop-blur lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="rounded-md border border-border bg-card p-2 lg:hidden" data-testid="button-open-menu"><Menu size={18} /></button>
            <div className="min-w-0"><p className="mono text-[10px] uppercase tracking-[.15em] text-muted-foreground">REMIC / {pageLabel}</p><h1 className="truncate display text-[20px] font-semibold tracking-tight">{pageLabel}</h1></div>
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <label className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} data-testid="input-global-search" className="h-9 w-[220px] rounded-md border border-border bg-card pl-9 pr-3 text-[12px] outline-none placeholder:text-muted-foreground focus:border-primary/50 focus:ring-2 focus:ring-primary/10" placeholder="Search deals..." />
            </label>
            <div className="flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-[12px]">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span className="max-w-[145px] truncate">{selected?.name ?? 'Select a deal'}</span>
              <ChevronDown size={14} className="text-muted-foreground" />
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-[11px] font-semibold text-primary">AR</div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-5 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}