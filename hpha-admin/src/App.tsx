import { RosterDataProvider } from './app/components/RosterDataContext';
import { AdminApp } from './app/admin/AdminApp';
import { PublicSite } from './PublicSite';

export function App() {
  // Simple path-based routing: /admin* → coach app, anything else → public site.
  const isAdmin = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

  return (
    <RosterDataProvider>
      {isAdmin ? <AdminApp /> : <PublicSite />}
    </RosterDataProvider>
  );
}
