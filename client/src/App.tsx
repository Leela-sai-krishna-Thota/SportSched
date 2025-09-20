import { useState, useEffect } from 'react';
import { Switch, Route, useLocation } from 'wouter';
import { queryClient } from './lib/queryClient';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { authService } from './lib/auth';
import AuthPage from './pages/auth';
import AdminDashboard from './pages/admin-dashboard';
import PlayerDashboard from './pages/player-dashboard';
import NotFound from '@/pages/not-found';

function Router() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const checkAuth = async () => {
      const user = await authService.getCurrentUser();
      setIsAuthenticated(!!user);
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const handleAuthSuccess = () => {
    setIsAuthenticated(true);
    const user = authService.getUser();
    if (user?.role === 'admin') {
      setLocation('/admin');
    } else {
      setLocation('/player');
    }
  };

  const handleLogout = () => {
    authService.logout();
    setIsAuthenticated(false);
    setLocation('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="bg-primary rounded-full p-3 inline-block mb-4">
            <svg className="w-8 h-8 text-primary-foreground animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <p className="text-muted-foreground">Loading SportSync...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  const user = authService.getUser();

  return (
    <Switch>
      <Route path="/admin">
        {user?.role === 'admin' ? (
          <AdminDashboard onLogout={handleLogout} />
        ) : (
          <PlayerDashboard onLogout={handleLogout} />
        )}
      </Route>
      <Route path="/player">
        <PlayerDashboard onLogout={handleLogout} />
      </Route>
      <Route path="/">
        {user?.role === 'admin' ? (
          <AdminDashboard onLogout={handleLogout} />
        ) : (
          <PlayerDashboard onLogout={handleLogout} />
        )}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
