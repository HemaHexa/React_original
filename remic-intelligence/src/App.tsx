import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { AppShell } from '@/components/app-shell';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import Assistant from '@/pages/assistant';
import Dashboard from '@/pages/dashboard';
import Extracts from '@/pages/extracts';
import Mappings from '@/pages/mappings';
import RemicViewer from '@/pages/remic-viewer';
import Upload from '@/pages/upload';
import Visualizations from '@/pages/visualizations';
import NotFound from '@/pages/not-found';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

const routerBase = (() => {
  const configuredBase = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  if (configuredBase && configuredBase !== '/') return configuredBase;

  const currentPath = (window.location.pathname || '/').replace(/\/+$/, '');
  if (!currentPath || currentPath === '/') return '';
  const prefix = currentPath.split('/').slice(0, 2).join('/');
  return prefix === '' ? '' : prefix;
})();

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <AppShell>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/upload" component={Upload} />
          <Route path="/extracts" component={Extracts} />
          <Route path="/remic-viewer" component={RemicViewer} />
          <Route path="/mappings" component={Mappings} />
          <Route path="/visualizations" component={Visualizations} />
          <Route path="/assistant" component={Assistant} />
          <Route component={NotFound} />
        </Switch>
      </AppShell>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={routerBase}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
