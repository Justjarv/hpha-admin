// admin/components/Fab.tsx
import { adminStore, useAdmin, haptic } from '../state/adminStore';

export function Fab() {
  const sheet = useAdmin(s => s.sheet);
  const isOpen = sheet === 'quick-create';
  return (
    <button
      className={`fab ${isOpen ? 'open' : ''}`}
      aria-label={isOpen ? 'Close' : 'Quick create'}
      onClick={() => {
        haptic(isOpen ? 'soft' : 'tap');
        adminStore.openSheet(isOpen ? null : 'quick-create');
      }}
    >
      {isOpen ? '×' : '+'}
    </button>
  );
}
