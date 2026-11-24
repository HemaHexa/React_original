import { useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Bot,
  Briefcase,
  ExternalLink,
  FileSearch,
  GitBranch,
  BookOpenText,
  LayoutDashboard,
  TrendingUp,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  CircleDollarSign,
  X,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { fundManagerUrl, analystUrl, bondTraderUrl } from "@/lib/remic-api";

const navItems = [
  {
    href: "/",
    label: "Overview",
    description: "Coverage metrics, recent processing, and deal register",
    icon: LayoutDashboard,
  },
  // {
  //   href: "/upload",
  //   label: "Document upload",
  //   description: "Submit PDFs for extraction and review backend source files",
  //   icon: FileUp,
  // },
  {
    href: "/extracts",
    label: "Extract review",
    description: "Compare source documents against extracted values",
    icon: FileSearch,
  },
  {
    href: "/remic-viewer",
    label: "REMIC Viewer",
    description: "Browse source document sections and Markdown content",
    icon: BookOpenText,
  },
  {
    href: "/mappings",
    label: "Field mappings",
    description: "Review source fields against the normalized schema",
    icon: GitBranch,
  },
  {
    href: "/visualizations",
    label: "Visualizations",
    description: "Charts from multi-valued numeric extraction fields",
    icon: BarChart3,
  },
  {
    href: "/assistant",
    label: "Analyst assistant",
    description: "Ask deal questions grounded in retrieved evidence",
    icon: Bot,
  },
  
];

const redirectItems = [
  {
    href: fundManagerUrl,
    label: "Fund Manager",
    description: "Open cashflow analytics in a new tab",
    icon: Briefcase,
  },
  {
    href: analystUrl,
    label: "Analyst",
    description: "Open analyst in a new tab",
    icon: TrendingUp,
  },
  {
    href: bondTraderUrl,
    label: "Bond Trader",
    description: "Open bond trader in a new tab",
    icon: CircleDollarSign,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const activeItem = useMemo(
    () => navItems.find((item) => item.href === location) ?? navItems[0],
    [location],
  );

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width,transform] duration-200 lg:translate-x-0 ${sidebarCollapsed ? "lg:w-[76px]" : "lg:w-[252px]"} ${mobileOpen ? "translate-x-0 w-[252px]" : "-translate-x-full w-[252px]"}`}
      >
        <div
          className={`flex h-[76px] items-center border-b border-sidebar-border ${sidebarCollapsed ? "justify-center px-3" : "justify-between px-4"}`}
        >
          <Link
            href="/"
            data-testid="link-brand"
            className="flex min-w-0 items-center gap-3"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sidebar-primary font-bold text-sidebar-primary-foreground">
              R
            </span>
            <span className={sidebarCollapsed ? "hidden" : ""}>
              <span className="block display text-[17px] font-semibold tracking-tight text-white">
                REMIC
              </span>
              <span className="mono block text-[9px] uppercase tracking-[.2em] text-sidebar-foreground/65">
                intelligence
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white lg:hidden"
            data-testid="button-close-menu"
          >
            <X size={18} />
          </button>
        </div>
        <div className={`flex-1 overflow-y-auto pt-7 ${sidebarCollapsed ? "px-3" : "px-4"}`}>
          <p
            className={`mono mb-3 px-2 text-[10px] uppercase tracking-[.16em] text-sidebar-foreground/45 ${sidebarCollapsed ? "sr-only" : ""}`}
          >
            Workspace
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = location === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={sidebarCollapsed ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  data-testid={`link-nav-${item.label.toLowerCase().replaceAll(" ", "-")}`}
                  className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium ${sidebarCollapsed ? "justify-center" : ""} ${active ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/70 hover:text-white"}`}
                >
                  <Icon
                    size={17}
                    strokeWidth={active ? 2.2 : 1.8}
                    className={active ? "text-sidebar-primary" : ""}
                  />
                  <span className={sidebarCollapsed ? "hidden" : ""}>
                    {item.label}
                  </span>
                  {active && !sidebarCollapsed && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary" />
                  )}
                </Link>
              );
            })}
          </nav>
          <p
            className={`mono mb-3 mt-7 px-2 text-[10px] uppercase tracking-[.16em] text-sidebar-foreground/45 ${sidebarCollapsed ? "sr-only" : ""}`}
          >
            Redirects
          </p>
          <nav className="space-y-1">
            {redirectItems.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={sidebarCollapsed ? item.label : item.description}
                  onClick={() => setMobileOpen(false)}
                  data-testid={`link-nav-${item.label.toLowerCase().replaceAll(" ", "-")}`}
                  className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/70 hover:text-white ${sidebarCollapsed ? "justify-center" : ""}`}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span className={sidebarCollapsed ? "hidden" : ""}>
                    {item.label}
                  </span>
                  {!sidebarCollapsed && (
                    <ExternalLink
                      size={13}
                      className="ml-auto opacity-50 group-hover:opacity-80"
                    />
                  )}
                </a>
              );
            })}
          </nav>
        </div>
        <div
          className={`hidden border-t border-sidebar-border p-3 lg:block ${sidebarCollapsed ? "px-2" : ""}`}
        >
          <button
            type="button"
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[12px] font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white ${sidebarCollapsed ? "justify-center" : ""}`}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            data-testid="button-toggle-sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
            <span className={sidebarCollapsed ? "hidden" : ""}>
              Collapse sidebar
            </span>
          </button>
        </div>
      </aside>

      <div
        className={`transition-[padding] duration-200 ${sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-[252px]"}`}
      >
        <header className="sticky top-0 z-30 flex min-h-[76px] items-center border-b border-border bg-background/95 px-5 py-3 backdrop-blur lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-border bg-card p-2 lg:hidden"
              data-testid="button-open-menu"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              {/* <p className="mono text-[10px] uppercase tracking-[.15em] text-muted-foreground">
                REMIC / {activeItem.label}
              </p> */}
              <h1 className="truncate display text-[20px] font-semibold tracking-tight">
                {activeItem.label}
              </h1>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {activeItem.description}
              </p>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-5 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
