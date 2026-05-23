import { useState, useEffect, useRef } from 'react';
import { Search, AlertTriangle, BarChart2, Settings, Moon, Sun, LogOut } from 'lucide-react';
import { ACTIONS, hasPermission } from '../lib/permissions';

export default function CommandPalette({ isOpen, onClose, user, onNavigate, toggleTheme, onLogout, exceptions = [] }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Build searchable items based on permissions
  const items = [
    {
      id: 'nav-exceptions',
      title: 'Go to Exceptions',
      icon: <AlertTriangle size={16} className="text-muted" />,
      action: () => onNavigate('exceptions'),
      visible: hasPermission(user, ACTIONS.VIEW_DASHBOARD)
    },
    {
      id: 'nav-analytics',
      title: 'Go to Analytics',
      icon: <BarChart2 size={16} className="text-muted" />,
      action: () => onNavigate('analytics'),
      visible: hasPermission(user, ACTIONS.VIEW_ANALYTICS)
    },
    {
      id: 'nav-settings',
      title: 'System Settings',
      icon: <Settings size={16} className="text-muted" />,
      action: () => onNavigate('settings'),
      visible: hasPermission(user, ACTIONS.VIEW_SETTINGS)
    },
    {
      id: 'action-theme',
      title: 'Toggle Dark Mode',
      icon: <Moon size={16} className="text-muted" />,
      action: toggleTheme,
      visible: true
    },
    {
      id: 'action-logout',
      title: 'Sign Out',
      icon: <LogOut size={16} className="text-muted" />,
      action: onLogout,
      visible: true
    },
    // Dynamically add exceptions to search
    ...exceptions.map(exc => ({
      id: `exc-${exc.id}`,
      title: `View ${exc.id} (${exc.type})`,
      icon: <Search size={16} className="text-muted" />,
      action: () => {
        onNavigate('exceptions');
        // In a real app, this would open a modal for the specific exception
        console.log('Viewing exception', exc.id);
      },
      visible: hasPermission(user, ACTIONS.VIEW_DASHBOARD)
    }))
  ].filter(item => item.visible);

  const filteredItems = items.filter(item => 
    item.title.toLowerCase().includes(query.toLowerCase())
  );

  const handleKeyDown = (e) => {
    if (filteredItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
        onClose();
      }
    }
  };

  return (
    <div className="cmd-k-backdrop" onClick={handleClose}>
      <div className="cmd-k-palette animate-fade-in" style={{ display: 'flex', flexDirection: 'column', maxHeight: '60vh' }}>
        <div className="p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border-color)', flexShrink: 0 }}>
          <Search size={20} className="text-muted" />
          <input 
            ref={inputRef}
            type="text" 
            className="w-full bg-transparent border-0 text-lg outline-none" 
            placeholder="Search shipments, actions, or settings..."
            style={{ color: 'var(--text-primary)' }}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <span className="text-xs text-muted border px-2 py-1 rounded-sm" style={{ borderColor: 'var(--border-color)' }}>ESC</span>
        </div>
        
        <div className="p-2 overflow-y-auto" style={{ flex: 1 }}>
          {filteredItems.length === 0 ? (
            <p className="p-4 text-center text-secondary text-sm">No results found.</p>
          ) : (
            filteredItems.map((item, index) => (
              <button 
                key={item.id}
                onMouseEnter={() => setSelectedIndex(index)}
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="w-full text-left px-3 py-2 text-sm rounded-md flex items-center gap-2 transition-colors" 
                style={{ 
                  color: 'var(--text-primary)',
                  backgroundColor: index === selectedIndex ? 'var(--bg-surface-hover)' : 'transparent'
                }}
              >
                {item.icon} {item.title}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
