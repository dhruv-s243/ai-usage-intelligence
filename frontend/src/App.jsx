import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Sidebar } from './components/common/Sidebar';
import { Navbar } from './components/common/Navbar';
import { QuickActionsModal } from './components/common/QuickActionsModal';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Providers } from './pages/Providers';
import { TokenAnalytics } from './pages/TokenAnalytics';
import { CostAnalytics } from './pages/CostAnalytics';
import { Comparison } from './pages/Comparison';
import { ProjectTracking } from './pages/ProjectTracking';
import { SessionHistory } from './pages/SessionHistory';
import { Reports } from './pages/Reports';
import { Alerts } from './pages/Alerts';
import { Settings } from './pages/Settings';
import { Admin } from './pages/Admin';
import { UserPage } from './pages/UserPage';

const MainLayout = () => {
  const [activePage, setActivePage] = useState('dashboard');
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-400 font-medium">Initializing AI Intelligence Platform...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, render Login Page
  if (!user || !token) {
    return <Login />;
  }

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard key={refreshTrigger} setActivePage={setActivePage} onOpenQuickAction={() => setIsQuickActionOpen(true)} />;
      case 'providers':
        return <Providers key={refreshTrigger} />;
      case 'tokens':
        return <TokenAnalytics key={refreshTrigger} />;
      case 'cost':
        return <CostAnalytics key={refreshTrigger} />;
      case 'comparison':
        return <Comparison key={refreshTrigger} />;
      case 'projects':
        return <ProjectTracking key={refreshTrigger} />;
      case 'sessions':
        return <SessionHistory key={refreshTrigger} />;
      case 'reports':
        return <Reports key={refreshTrigger} />;
      case 'alerts':
        return <Alerts key={refreshTrigger} />;
      case 'settings':
        return <Settings key={refreshTrigger} />;
      case 'admin':
        return <Admin key={refreshTrigger} />;
      case 'user':
        return <UserPage key={refreshTrigger} />;
      default:
        return <Dashboard key={refreshTrigger} setActivePage={setActivePage} onOpenQuickAction={() => setIsQuickActionOpen(true)} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-darkBg text-slate-800 dark:text-slate-100 overflow-hidden">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        mobileOpen={isMobileSidebarOpen}
        setMobileOpen={setIsMobileSidebarOpen}
      />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          setActivePage={setActivePage}
          onOpenQuickAction={() => setIsQuickActionOpen(true)}
          onToggleMobileMenu={() => setIsMobileSidebarOpen(prev => !prev)}
        />
        <main className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-8">
          {renderPage()}
        </main>
      </div>

      {/* Global Quick Action Modal */}
      <QuickActionsModal
        isOpen={isQuickActionOpen}
        onClose={() => setIsQuickActionOpen(false)}
        onRefreshData={handleRefresh}
        setActivePage={setActivePage}
      />
    </div>
  );
};

export const App = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <MainLayout />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
