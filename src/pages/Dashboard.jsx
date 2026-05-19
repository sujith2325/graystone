import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  LogOut, AlertTriangle, Truck, CheckCircle, Clock, 
  Bell, Settings, BarChart2, Search, Filter, 
  ChevronDown, User as UserIcon, Command, Package, Moon, Sun, X
} from 'lucide-react';

import CommandPalette from '../components/CommandPalette';
import { useVirtualizer } from '../lib/useVirtualizer';
import { ACTIONS, hasPermission } from '../lib/permissions';

export default function Dashboard({ user, onLogout, toggleTheme, theme }) {
  const [activeTab, setActiveTab] = useState('exceptions');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCmdK, setShowCmdK] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Phase 4: System Settings State
  const [sysSettings, setSysSettings] = useState({
    autoReroute: true,
    strictCustoms: false,
    criticalDelay: 24,
    warningDelay: 12
  });
  
  const toggleSetting = (key) => {
    setSysSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Phase 5: Dynamic State Refactoring
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Critical Delay Detected', message: 'EX-1042 ETA pushed back 4 days due to port congestion.', time: '5m ago', type: 'danger' },
    { id: 2, title: 'API Sync Complete', message: 'Maersk Line integration synchronized 142 records.', time: '1h ago', type: 'success' },
    { id: 3, title: 'Weather Reroute', message: 'Automatic reroute triggered for EX-1045 to avoid hurricane.', time: '3h ago', type: 'warning' },
    { id: 4, title: 'System Update', message: 'Graystone platform updated to version 2.4.1.', time: '1d ago', type: 'primary' }
  ]);

  const dismissNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const [analyticsData, setAnalyticsData] = useState({
    totalProcessed: 14208,
    onTimeRate: 94.2,
    avgDelayRes: 4.2,
    chart: [
      { id: 'w', label: 'Weather', val: 85, color: 'var(--accent-primary)' },
      { id: 'c', label: 'Customs', val: 45, color: 'var(--warning)' },
      { id: 'd', label: 'Damage', val: 20, color: 'var(--danger)' },
      { id: 'r', label: 'Reroute', val: 65, color: 'var(--accent-primary)' },
      { id: 'dl', label: 'Delay', val: 95, color: 'var(--danger)' },
      { id: 'cl', label: 'Clearance', val: 30, color: 'var(--success)' },
      { id: 'l', label: 'Lost', val: 10, color: 'var(--danger)' }
    ]
  });

  const [integrations, setIntegrations] = useState([
    { id: 'm', name: 'Maersk Line', connected: true },
    { id: 'o', name: 'Ocean Network Exp.', connected: true },
    { id: 'd', name: 'Delta Cargo', connected: false }
  ]);

  const toggleIntegration = (id) => {
    setIntegrations(prev => prev.map(int => int.id === id ? { ...int, connected: !int.connected } : int));
  };

  const handleManageException = (excId) => {
    alert(`Opening management modal for exception: ${excId}`);
  };

  // Phase 2: Virtualization - Generate 5000+ items to prove it works
  const allExceptions = useMemo(() => {
    const base = [
      { id: 'EX-1042', type: 'Delay', status: 'critical', origin: 'Shanghai', dest: 'Los Angeles', eta: 'Delayed 4 days', vehicle: 'Vessel Titan' },
      { id: 'EX-1043', type: 'Reroute', status: 'warning', origin: 'Rotterdam', dest: 'New York', eta: 'On time', vehicle: 'Vessel Oceanus' },
      { id: 'EX-1044', type: 'Customs', status: 'critical', origin: 'London', dest: 'Berlin', eta: 'Pending clearance', vehicle: 'Flight BA402' },
      { id: 'EX-1045', type: 'Weather', status: 'warning', origin: 'Miami', dest: 'Atlanta', eta: 'Delayed 12 hours', vehicle: 'Truck Fleet A' },
      { id: 'EX-1046', type: 'Clearance', status: 'success', origin: 'Tokyo', dest: 'Seattle', eta: 'Arrived', vehicle: 'Flight JL008' },
      { id: 'EX-1047', type: 'Damage', status: 'critical', origin: 'Mumbai', dest: 'Dubai', eta: 'Stopped', vehicle: 'Vessel Alpha' },
    ];
    
    const items = [...base];
    const statuses = ['critical', 'warning', 'success'];
    const types = ['Delay', 'Reroute', 'Customs', 'Weather', 'Clearance', 'Damage', 'Lost'];
    
    for (let i = 1048; i <= 6000; i++) {
      items.push({
        id: `EX-${i}`,
        type: types[i % types.length],
        status: statuses[i % statuses.length],
        origin: `City ${i % 50}`,
        dest: `Port ${i % 30}`,
        eta: `+${(i % 48) + 1} hours`,
        vehicle: `Fleet Alpha-${i % 100}`
      });
    }
    return items;
  }, []);

  // Phase 2: Interaction Layer (Skeleton loading)
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, [activeTab, statusFilter]);

  // Phase 4: Cmd+K Keyboard Shortcut Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCmdK(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filter Logic (Phase 3)
  const filteredExceptions = useMemo(() => {
    return allExceptions.filter(exc => {
      const matchesSearch = exc.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            exc.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            exc.dest.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || exc.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allExceptions, searchQuery, statusFilter]);

  // Virtualizer setup
  const tableContainerRef = useRef(null);
  
  const getScrollElement = useCallback(() => tableContainerRef.current, []);

  const { virtualItems, totalSize } = useVirtualizer({
    count: filteredExceptions.length,
    getScrollElement,
    estimateSize: () => 64, // 64px row height
    overscan: 5
  });

  // Calculate stats based on full dataset
  const activeCount = allExceptions.length;
  const criticalCount = allExceptions.filter(e => e.status === 'critical').length;
  const resolvedCount = allExceptions.filter(e => e.status === 'success').length;

  return (
    <div className="flex h-screen overflow-hidden bg-primary" style={{ background: 'var(--bg-primary)' }}>
      
      {/* Sidebar - Phase 1 Foundation */}
      <aside className="flex flex-col w-64 border-r bg-surface" style={{ borderColor: 'var(--border-color)', background: '#0f172a', color: '#f8fafc' }}>
        <div className="flex items-center gap-3 p-6 mb-2">
          <div className="flex items-center justify-center rounded-md" style={{ background: 'var(--accent-primary)', width: '32px', height: '32px' }}>
            <Package size={20} color="#fff" />
          </div>
          <span className="font-semibold text-lg tracking-tight">Graystone</span>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          {hasPermission(user, ACTIONS.VIEW_DASHBOARD) && (
            <button 
              onClick={() => setActiveTab('exceptions')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'exceptions' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
              style={activeTab === 'exceptions' ? { background: '#1e293b', color: '#fff' } : { color: '#94a3b8' }}
            >
              <AlertTriangle size={18} />
              Exceptions
            </button>
          )}
          
          {hasPermission(user, ACTIONS.VIEW_ANALYTICS) && (
            <button 
              onClick={() => setActiveTab('analytics')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'analytics' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
              style={activeTab === 'analytics' ? { background: '#1e293b', color: '#fff' } : { color: '#94a3b8' }}
            >
              <BarChart2 size={18} />
              Analytics
            </button>
          )}
          
          {/* Phase 4: Role-based views (Robust RBAC) */}
          {hasPermission(user, ACTIONS.VIEW_SETTINGS) && (
            <div className="pt-4 mt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
              <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2" style={{ color: '#64748b' }}>Administration</p>
              <button 
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'settings' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                style={activeTab === 'settings' ? { background: '#1e293b', color: '#fff' } : { color: '#94a3b8' }}
              >
                <Settings size={18} />
                System Config
              </button>
            </div>
          )}
        </nav>
        
        <div className="p-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="flex items-center justify-center rounded-full bg-slate-700" style={{ width: '32px', height: '32px', background: '#334155' }}>
              <UserIcon size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-slate-400 capitalize truncate" style={{ color: '#94a3b8' }}>{user.role}</p>
            </div>
          </div>
          <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-300 rounded-md hover:bg-slate-800 transition-colors">
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        
        {/* Top Header - Phase 1 & 4 */}
        <header className="flex items-center justify-between px-8 py-4 bg-surface border-b" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-color)', flexShrink: 0 }}>
          <div className="flex items-center gap-4 flex-1">
            <button 
              onClick={() => setShowCmdK(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-secondary bg-primary border rounded-md hover:border-focus transition-colors"
              style={{ width: '280px', background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}
            >
              <Search size={16} />
              <span>Search shipments, ID...</span>
              <div className="ml-auto flex items-center gap-1 text-xs font-medium text-muted">
                <Command size={12} /> K
              </div>
            </button>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={toggleTheme} className="relative p-2 text-secondary hover:text-primary transition-colors">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button 
              onClick={() => setShowNotifications(prev => !prev)}
              className="relative p-2 text-secondary hover:text-primary transition-colors"
            >
              <Bell size={20} />
              {notifications.length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: 'var(--danger)' }}></span>
              )}
            </button>
          </div>
        </header>

        {/* Notifications Slide-over Sidebar */}
        {showNotifications && (
          <div className="absolute top-0 right-0 h-full w-80 shadow-2xl flex flex-col z-20 animate-fade-in border-l" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
            <div className="p-4 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-color)' }}>
              <h3 className="font-semibold text-lg flex items-center gap-2">
                Notifications 
                {notifications.length > 0 && <span className="badge badge-primary px-2 py-0.5 text-xs">{notifications.length}</span>}
              </h3>
              <div className="flex items-center gap-3">
                <button onClick={() => setNotifications([])} className="text-secondary hover:text-primary text-xs font-medium">Clear All</button>
                <button onClick={() => setShowNotifications(false)} className="text-secondary hover:text-primary"><X size={18} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {notifications.length === 0 ? (
                <div className="text-center text-secondary mt-12">
                  <Bell size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No new notifications</p>
                </div>
              ) : (
                notifications.map(notif => (
                  <div key={notif.id} className="p-3 rounded-md border relative group" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ background: `var(--${notif.type})` }}></span>
                        {notif.title}
                      </h4>
                      <span className="text-xs text-muted">{notif.time}</span>
                    </div>
                    <p className="text-xs text-secondary leading-relaxed pr-6">{notif.message}</p>
                    <button 
                      onClick={() => dismissNotification(notif.id)}
                      className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-secondary hover:text-primary"
                      title="Dismiss"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8 flex flex-col min-h-0">
          
          <div className="mb-8 flex-shrink-0">
            <h1 className="text-2xl font-semibold mb-1">
              {activeTab === 'exceptions' ? 'Exceptions Overview' : activeTab === 'analytics' ? 'Analytics' : 'System Configuration'}
            </h1>
            <p className="text-secondary text-sm">
              {activeTab === 'exceptions' 
                ? 'Monitor and resolve active supply chain disruptions.' 
                : activeTab === 'analytics' 
                  ? 'Analyze historical logistics performance.' 
                  : 'Manage global routing rules and system integrations.'}
            </p>
          </div>

          {activeTab === 'exceptions' && (
            <>
              {/* KPI Cards - Phase 3 (Progressive Disclosure) */}
              <div className="grid grid-cols-3 gap-6 mb-8 flex-shrink-0">
                {isLoading ? (
                  Array(3).fill(0).map((_, i) => (
                    <div key={i} className="card p-6 skeleton h-28 border-0" style={{ background: 'var(--border-color)' }}></div>
                  ))
                ) : (
                  <>
                    <div className="card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer group border border-transparent hover:border-slate-700">
                      <div className="flex justify-between items-start mb-4">
                        <p className="text-sm font-medium text-secondary group-hover:text-primary transition-colors">Total Processed (Virtual)</p>
                        <div className="p-2 bg-blue-50 rounded-md transition-transform duration-300 group-hover:scale-110" style={{ background: 'var(--accent-light)' }}>
                          <Package size={18} color="var(--accent-primary)" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <h3 className="text-3xl font-semibold">{activeCount}</h3>
                        <span className="text-xs font-medium text-secondary flex items-center">Rows</span>
                      </div>
                    </div>
                    
                    <div className="card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer group border border-transparent hover:border-red-900/50">
                      <div className="flex justify-between items-start mb-4">
                        <p className="text-sm font-medium text-secondary group-hover:text-primary transition-colors">Critical Delays</p>
                        <div className="p-2 bg-red-50 rounded-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" style={{ background: 'var(--danger-bg)' }}>
                          <Clock size={18} color="var(--danger)" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <h3 className="text-3xl font-semibold">{criticalCount}</h3>
                        <span className="text-xs font-medium text-danger flex items-center">Requires action</span>
                      </div>
                    </div>
                    
                    <div className="card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer group border border-transparent hover:border-green-900/50">
                      <div className="flex justify-between items-start mb-4">
                        <p className="text-sm font-medium text-secondary group-hover:text-primary transition-colors">Resolved</p>
                        <div className="p-2 bg-green-50 rounded-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-12" style={{ background: 'var(--success-bg)' }}>
                          <CheckCircle size={18} color="var(--success)" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <h3 className="text-3xl font-semibold">{resolvedCount}</h3>
                        <span className="text-xs font-medium text-success flex items-center">98% SLA compliance</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Data Table Area - Phase 2 & 3 */}
              <div className="card flex flex-col min-h-0" style={{ flex: 1 }}>
                <div className="p-5 border-b flex justify-between items-center flex-shrink-0" style={{ borderColor: 'var(--border-color)' }}>
                  <h3 className="text-lg font-medium">Virtual Exception Stream</h3>
                  
                  {/* Filter System */}
                  <div className="flex gap-3">
                    <div className="relative">
                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                      <input 
                        type="text" 
                        placeholder="Filter by ID, Origin..." 
                        className="form-input"
                        style={{ width: '220px', paddingLeft: '2.5rem' }}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    
                    <div className="relative flex items-center border rounded-sm" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-surface)' }}>
                      <Filter size={14} className="ml-3 text-secondary" />
                      <select 
                        className="form-input border-0 pl-2 pr-8 appearance-none bg-transparent" 
                        style={{ width: '130px', boxShadow: 'none' }}
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                      >
                        <option value="all">All Status</option>
                        <option value="critical">Critical</option>
                        <option value="warning">Warning</option>
                        <option value="success">Resolved</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3 text-secondary pointer-events-none" />
                    </div>
                  </div>
                </div>
                
                {/* Virtualized Table Container */}
                <div className="flex-1 overflow-hidden flex flex-col">
                  {/* Fixed Header */}
                  <div className="flex font-semibold text-xs text-secondary uppercase tracking-wider p-4 border-b bg-primary flex-shrink-0" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
                    <div style={{ flex: '1 1 15%' }}>Exception ID</div>
                    <div style={{ flex: '1 1 15%' }}>Status</div>
                    <div style={{ flex: '1 1 15%' }}>Type</div>
                    <div style={{ flex: '1 1 20%' }}>Route (Origin → Dest)</div>
                    <div style={{ flex: '1 1 15%' }}>Vehicle</div>
                    <div style={{ flex: '1 1 10%' }}>Action</div>
                  </div>
                  
                  {/* Scrollable Body */}
                  <div ref={tableContainerRef} className="flex-1 overflow-y-auto relative" style={{ minHeight: '300px' }}>
                    {isLoading ? (
                      <div className="p-4 flex flex-col gap-4">
                        {Array(5).fill(0).map((_, i) => (
                          <div key={i} className="flex items-center">
                            <div className="skeleton h-4 w-16" style={{ flex: '1 1 15%' }}></div>
                            <div className="skeleton h-6 w-20 rounded-full" style={{ flex: '1 1 15%' }}></div>
                            <div className="skeleton h-4 w-24" style={{ flex: '1 1 15%' }}></div>
                            <div className="skeleton h-4 w-32" style={{ flex: '1 1 20%' }}></div>
                            <div className="skeleton h-4 w-24" style={{ flex: '1 1 15%' }}></div>
                            <div className="skeleton h-8 w-16 rounded-md ml-auto" style={{ flex: '1 1 10%' }}></div>
                          </div>
                        ))}
                      </div>
                    ) : filteredExceptions.length === 0 ? (
                      <div className="p-8 text-center text-secondary">
                        No exceptions found matching your filters.
                      </div>
                    ) : (
                      <div style={{ height: `${totalSize}px`, width: '100%', position: 'relative' }}>
                        {virtualItems.map((virtualRow) => {
                          const exc = filteredExceptions[virtualRow.index];
                          return (
                            <div 
                              key={exc.id} 
                              className="flex items-center p-4 border-b absolute w-full hover:bg-surface-hover transition-colors"
                              style={{ 
                                borderColor: 'var(--border-color)',
                                top: 0,
                                left: 0,
                                height: `${virtualRow.size}px`,
                                transform: `translateY(${virtualRow.start}px)`
                              }}
                            >
                              <div className="font-medium" style={{ flex: '1 1 15%' }}>{exc.id}</div>
                              <div style={{ flex: '1 1 15%' }}>
                                <span className={`badge badge-${exc.status}`}>
                                  {exc.status}
                                </span>
                              </div>
                              <div style={{ flex: '1 1 15%' }}>{exc.type}</div>
                              <div className="text-secondary" style={{ flex: '1 1 20%' }}>{exc.origin} → {exc.dest}</div>
                              <div className="text-secondary" style={{ flex: '1 1 15%' }}>{exc.vehicle}</div>
                              <div style={{ flex: '1 1 10%' }}>
                                {hasPermission(user, ACTIONS.MANAGE_EXCEPTIONS) ? (
                                  <button onClick={() => handleManageException(exc.id)} className="btn btn-secondary py-1 px-3 text-xs">Manage</button>
                                ) : (
                                  <button onClick={() => alert(`Viewing details for ${exc.id}`)} className="btn btn-ghost py-1 px-3 text-xs">View</button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'analytics' && (
            <div className="animate-fade-in flex flex-col gap-6">
              {/* Analytics KPI Cards */}
              <div className="grid grid-cols-3 gap-6 flex-shrink-0">
                <div className="card p-6 border-t-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer group" style={{ borderTopColor: 'var(--accent-primary)' }}>
                  <p className="text-sm font-medium text-secondary mb-1 group-hover:text-primary transition-colors">Total Processed (30d)</p>
                  <h3 className="text-3xl font-bold mb-2">{analyticsData.totalProcessed.toLocaleString()}</h3>
                  <div className="flex items-center text-xs font-medium text-success gap-1">
                    <span className="p-1 bg-green-50 rounded-full" style={{ background: 'var(--success-bg)' }}>↑</span>
                    <span>12% from last month</span>
                  </div>
                </div>
                <div className="card p-6 border-t-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer group" style={{ borderTopColor: 'var(--success)' }}>
                  <p className="text-sm font-medium text-secondary mb-1 group-hover:text-primary transition-colors">On-Time Delivery Rate</p>
                  <h3 className="text-3xl font-bold mb-2">{analyticsData.onTimeRate}%</h3>
                  <div className="flex items-center text-xs font-medium text-success gap-1">
                    <span className="p-1 bg-green-50 rounded-full" style={{ background: 'var(--success-bg)' }}>↑</span>
                    <span>2.4% from last month</span>
                  </div>
                </div>
                <div className="card p-6 border-t-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg cursor-pointer group" style={{ borderTopColor: 'var(--warning)' }}>
                  <p className="text-sm font-medium text-secondary mb-1 group-hover:text-primary transition-colors">Average Delay Resolution</p>
                  <h3 className="text-3xl font-bold mb-2">{analyticsData.avgDelayRes} hrs</h3>
                  <div className="flex items-center text-xs font-medium text-success gap-1">
                    <span className="p-1 bg-green-50 rounded-full" style={{ background: 'var(--success-bg)' }}>↓</span>
                    <span>1.1 hrs faster</span>
                  </div>
                </div>
              </div>

              {/* Main Chart Area */}
              <div className="card p-6 flex flex-col min-h-[350px]">
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <h3 className="text-lg font-medium">Exceptions by Type (7 Days)</h3>
                    <p className="text-sm text-secondary">Volume of supply chain disruptions categorized by type.</p>
                  </div>
                  <select className="form-input text-sm py-1" style={{ width: 'auto' }}>
                    <option>Last 7 Days</option>
                    <option>Last 30 Days</option>
                    <option>Year to Date</option>
                  </select>
                </div>
                
                {/* CSS Bar Chart */}
                <div className="flex-1 flex items-end gap-4 h-[200px] mt-4 relative border-b border-l pb-2 pl-2" style={{ borderColor: 'var(--border-color)' }}>
                  {/* Y-Axis labels */}
                  <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-secondary -ml-8 py-2">
                    <span>100</span>
                    <span>75</span>
                    <span>50</span>
                    <span>25</span>
                    <span>0</span>
                  </div>
                  
                  {/* Bars mapped from State */}
                  {analyticsData.chart.map((bar) => (
                    <div key={bar.id} className="flex-1 h-full flex flex-col justify-end items-center gap-2 group">
                      <div 
                        className="w-full max-w-[40px] rounded-t-sm transition-all duration-500 ease-out group-hover:opacity-80 relative"
                        style={{ height: `${bar.val}%`, background: bar.color }}
                      >
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                          {bar.val} issues
                        </div>
                      </div>
                      <span className="text-xs font-medium text-secondary truncate w-full text-center">{bar.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && hasPermission(user, ACTIONS.VIEW_SETTINGS) && (
            <div className="animate-fade-in flex flex-col gap-6">
              
              <div className="grid grid-cols-2 gap-6">
                {/* Routing Rules */}
                <div className="card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                  <h3 className="text-lg font-medium mb-4 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>Global Routing Rules</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">Auto-Reroute on Weather</p>
                        <p className="text-xs text-secondary">Automatically reroute if path crosses severe weather</p>
                      </div>
                      <div 
                        onClick={() => toggleSetting('autoReroute')}
                        className="w-10 h-5 rounded-full relative cursor-pointer transition-colors duration-200" 
                        style={{ background: sysSettings.autoReroute ? 'var(--success)' : 'var(--border-color)' }}>
                        <div 
                          className="w-4 h-4 bg-white rounded-full absolute top-0.5 shadow-sm transition-all duration-200"
                          style={{ left: sysSettings.autoReroute ? 'calc(100% - 1.125rem)' : '0.125rem' }}></div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">Strict Customs Prioritization</p>
                        <p className="text-xs text-secondary">Flag manual review for high-risk ports</p>
                      </div>
                      <div 
                        onClick={() => toggleSetting('strictCustoms')}
                        className="w-10 h-5 rounded-full relative cursor-pointer transition-colors duration-200" 
                        style={{ background: sysSettings.strictCustoms ? 'var(--success)' : 'var(--border-color)' }}>
                        <div 
                          className="w-4 h-4 bg-white rounded-full absolute top-0.5 shadow-sm transition-all duration-200"
                          style={{ left: sysSettings.strictCustoms ? 'calc(100% - 1.125rem)' : '0.125rem' }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SLA Thresholds */}
                <div className="card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                  <h3 className="text-lg font-medium mb-4 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>SLA Thresholds</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Critical Delay Threshold (Hours)</label>
                      <input 
                        type="number" 
                        value={sysSettings.criticalDelay} 
                        onChange={(e) => setSysSettings(prev => ({...prev, criticalDelay: e.target.value}))}
                        className="form-input w-full" 
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Warning Delay Threshold (Hours)</label>
                      <input 
                        type="number" 
                        value={sysSettings.warningDelay} 
                        onChange={(e) => setSysSettings(prev => ({...prev, warningDelay: e.target.value}))}
                        className="form-input w-full" 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* API Integrations */}
              <div className="card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                <div className="flex justify-between items-center mb-4 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
                  <h3 className="text-lg font-medium">Carrier API Integrations</h3>
                  <button className="btn btn-secondary text-xs py-1">Add Integration</button>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {integrations.map((carrier) => (
                    <div 
                      key={carrier.id} 
                      className={`border p-4 rounded-md flex items-center justify-between transition-colors ${carrier.connected ? 'hover:bg-surface-hover' : 'opacity-70 grayscale'}`} 
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded flex items-center justify-center text-white font-bold text-xs" style={{ background: carrier.connected ? 'var(--accent-primary)' : 'var(--border-color)' }}>
                          {carrier.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{carrier.name}</p>
                          <p className={`text-xs flex items-center gap-1 ${carrier.connected ? 'text-success' : 'text-secondary'}`}>
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: carrier.connected ? 'var(--success)' : 'var(--secondary)' }}></span> 
                            {carrier.connected ? 'Connected' : 'Disconnected'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => toggleIntegration(carrier.id)}
                          className="btn btn-ghost py-1 px-2 text-xs"
                        >
                          {carrier.connected ? 'Disconnect' : 'Connect'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Phase 4: Cmd+K Global Search Palette (Now fully functional) */}
      <CommandPalette 
        isOpen={showCmdK} 
        onClose={() => setShowCmdK(false)} 
        user={user}
        onNavigate={setActiveTab}
        toggleTheme={toggleTheme}
        onLogout={onLogout}
        exceptions={allExceptions.slice(0, 50)} // Pass a subset for quick search
      />
    </div>
  );
}
