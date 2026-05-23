import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  LogOut, AlertTriangle, Truck, CheckCircle, Clock, 
  Bell, Settings, BarChart2, Search, Filter, 
  ChevronDown, User as UserIcon, Command, Package, Moon, Sun, X,
  ShieldCheck, Trash2
} from 'lucide-react';

import CommandPalette from '../components/CommandPalette';
import { useVirtualizer } from '../lib/useVirtualizer';
import { ACTIONS, hasPermission } from '../lib/permissions';
import InteractiveMap from '../components/InteractiveMap';
import InteractiveChart from '../components/InteractiveChart';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/* ─── Analytics Exceptions Table ──────────────────────────────────────────── */
function AnalyticsExceptionsTable({ exceptions, user, onManage, onResolveInline, onDeleteInline, selectedExcId, onSelectException }) {
  const [typeFilter, setTypeFilter]     = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const issueTypes = useMemo(() => {
    const types = [...new Set(exceptions.map(e => e.type).filter(Boolean))];
    return types;
  }, [exceptions]);

  const filtered = useMemo(() => {
    return exceptions.filter(e => {
      const typeOk   = typeFilter   === 'all' || e.type   === typeFilter;
      const statusOk = statusFilter === 'all' || e.status === statusFilter;
      return typeOk && statusOk;
    });
  }, [exceptions, typeFilter, statusFilter]);

  const priorityLabel = (status) => {
    if (status === 'critical') return { label: 'High',   color: 'var(--danger)',  bg: 'var(--danger-bg)' };
    if (status === 'warning')  return { label: 'Medium', color: 'var(--warning)', bg: 'var(--warning-bg, rgba(234,179,8,0.12))' };
    return                            { label: 'Low',    color: 'var(--success)', bg: 'var(--success-bg)' };
  };

  const statusLabel = (status) => {
    if (status === 'success') return { label: 'Resolved', color: 'var(--success)' };
    if (status === 'warning') return { label: 'In Review', color: 'var(--warning)' };
    return                           { label: 'Open',     color: 'var(--danger)' };
  };

  // Virtualizer setup to handle large database sets (e.g. 5000+ items) without DOM sluggishness
  const tableContainerRef = useRef(null);
  const getScrollElement = useCallback(() => tableContainerRef.current, []);

  const { virtualItems, totalSize } = useVirtualizer({
    count: filtered.length,
    getScrollElement,
    estimateSize: () => 64, // 64px row height estimate
    overscan: 5
  });

  return (
    <div className="card animate-fade-in" style={{ border: '1px solid var(--border-color)' }}>
      {/* Table Header */}
      <div className="p-5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-color)' }}>
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <AlertTriangle size={18} style={{ color: 'var(--warning)' }} />
            Active Exceptions
          </h3>
          <p className="text-xs text-secondary mt-0.5">
            {selectedExcId
              ? <span style={{ color: 'var(--accent-primary)' }}>Focused on <strong>{selectedExcId}</strong> — chart updated ↑ &nbsp;<button onClick={() => onSelectException(null)} className="underline hover:no-underline" style={{ color: 'var(--text-secondary)' }}>Clear</button></span>
              : <>{filtered.length} record{filtered.length !== 1 ? 's' : ''} · <span style={{ color: 'var(--accent-primary)' }}>Click any row to focus it on the chart</span></>
            }
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Issue Type Filter */}
          <div className="relative flex items-center border rounded-sm" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-surface)' }}>
            <Filter size={13} className="ml-3 text-secondary" style={{ flexShrink: 0 }} />
            <select
              className="form-input border-0 pl-2 pr-7 appearance-none bg-transparent text-sm"
              style={{ width: '150px', boxShadow: 'none' }}
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
            >
              <option value="all">All Issue Types</option>
              {issueTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2 text-secondary pointer-events-none" />
          </div>
          {/* Status Filter */}
          <div className="relative flex items-center border rounded-sm" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-surface)' }}>
            <Filter size={13} className="ml-3 text-secondary" style={{ flexShrink: 0 }} />
            <select
              className="form-input border-0 pl-2 pr-7 appearance-none bg-transparent text-sm"
              style={{ width: '130px', boxShadow: 'none' }}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="critical">Open (Critical)</option>
              <option value="warning">In Review</option>
              <option value="success">Resolved</option>
            </select>
            <ChevronDown size={13} className="absolute right-2 text-secondary pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto flex flex-col">
        {/* Fixed Column Headers */}
        <div
          className="grid text-xs font-semibold uppercase tracking-wider px-5 py-3 border-b flex-shrink-0"
          style={{
            gridTemplateColumns: '1.2fr 1.4fr 1.4fr 0.8fr 1fr 1.2fr',
            borderColor: 'var(--border-color)',
            background: 'var(--bg-primary)',
            color: 'var(--text-secondary)'
          }}
        >
          <div>Exception ID</div>
          <div>Origin / Vehicle</div>
          <div>Issue Type</div>
          <div>Priority</div>
          <div>Status</div>
          <div>Actions</div>
        </div>

        {/* Scrollable Virtualized Body */}
        <div 
          ref={tableContainerRef} 
          className="overflow-y-auto overflow-x-hidden relative" 
          style={{ height: '450px', minHeight: '200px' }}
        >
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-secondary text-sm">
              <AlertTriangle size={28} className="mx-auto mb-2 opacity-40" />
              No exceptions match your filters.
            </div>
          ) : (
            <div style={{ height: `${totalSize}px`, width: '100%', position: 'relative' }}>
              {virtualItems.map((virtualRow) => {
                const exc = filtered[virtualRow.index];
                const priority   = priorityLabel(exc.status);
                const stat       = statusLabel(exc.status);
                const isResolved = exc.status === 'success';
                const isSelected = selectedExcId === exc.id;
                return (
                  <div
                    key={exc.id}
                    className="grid items-center px-5 py-3.5 border-b absolute w-full transition-colors duration-150 hover:bg-surface-hover"
                    style={{
                      gridTemplateColumns: '1.2fr 1.4fr 1.4fr 0.8fr 1fr 1.2fr',
                      borderColor: 'var(--border-color)',
                      top: 0,
                      left: 0,
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                      background: isSelected
                        ? 'rgba(59,130,246,0.10)'
                        : virtualRow.index % 2 === 0 ? 'transparent' : 'var(--bg-primary)',
                      boxShadow: isSelected ? 'inset 3px 0 0 var(--accent-primary)' : 'none',
                      cursor: 'pointer',
                      opacity: selectedExcId && !isSelected ? 0.45 : 1,
                    }}
                    onClick={() => onSelectException(isSelected ? null : exc)}
                    title={isSelected ? 'Click to deselect' : 'Click to focus on chart ↑'}
                  >
                    {/* Exception ID */}
                    <div className="flex items-center gap-2">
                      {isSelected && (
                        <span style={{
                          width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                          background: 'var(--accent-primary)',
                          boxShadow: '0 0 8px var(--accent-primary)'
                        }} />
                      )}
                      <span
                        className="font-bold text-sm"
                        style={{ color: isSelected ? 'var(--accent-primary)' : isResolved ? 'var(--success)' : 'var(--accent-primary)', letterSpacing: '0.01em' }}
                      >
                        {exc.id}
                      </span>
                    </div>

                    {/* Origin / Vehicle */}
                    <div>
                      <p className="text-sm font-medium">{exc.origin} → {exc.dest || exc.destination}</p>
                      <p className="text-xs text-secondary mt-0.5">{exc.vehicle || '—'}</p>
                    </div>

                    {/* Issue Type */}
                    <div>
                      <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{exc.type}</span>
                      {exc.delay_hours > 0 && (
                        <p className="text-xs mt-0.5" style={{ color: 'var(--danger)' }}>+{exc.delay_hours}h delay</p>
                      )}
                    </div>

                    {/* Priority Badge */}
                    <div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ color: priority.color, background: priority.bg }}>
                        {priority.label}
                      </span>
                    </div>

                    {/* Status */}
                    <div>
                      <span className="text-sm font-semibold" style={{ color: stat.color }}>{stat.label}</span>
                      {exc.eta && exc.eta !== 'On time' && exc.eta !== 'Arrived' && (
                        <p className="text-xs text-secondary mt-0.5 truncate" style={{ maxWidth: '100px' }}>{exc.eta}</p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      {!isResolved && hasPermission(user, ACTIONS.MANAGE_EXCEPTIONS) && (
                        <button
                          onClick={() => onResolveInline(exc.id)}
                          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-md transition-all hover:-translate-y-0.5"
                          style={{ background: 'var(--success-bg)', color: 'var(--success)', border: '1px solid var(--success-border, rgba(34,197,94,0.3))' }}
                          title="Mark as Resolved"
                        >
                          <ShieldCheck size={13} />
                          Resolve
                        </button>
                      )}
                      {hasPermission(user, ACTIONS.MANAGE_EXCEPTIONS) && user?.role === 'admin' && (
                        <button
                          onClick={() => onDeleteInline(exc.id)}
                          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-md transition-all hover:-translate-y-0.5"
                          style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid var(--danger-border, rgba(239,68,68,0.3))' }}
                          title="Delete Exception"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      )}
                      {!hasPermission(user, ACTIONS.MANAGE_EXCEPTIONS) && (
                        <button
                          onClick={() => onManage(exc.id)}
                          className="text-xs font-medium px-3 py-1.5 rounded-md transition-colors"
                          style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
                        >
                          View
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer summary */}
      {filtered.length > 0 && (
        <div className="px-5 py-3 flex items-center justify-between text-xs text-secondary border-t" style={{ borderColor: 'var(--border-color)' }}>
          <span>Showing <strong>{filtered.length}</strong> of <strong>{exceptions.length}</strong> total exceptions</span>
          <div className="flex gap-4">
            <span style={{ color: 'var(--danger)' }}>
              ● {exceptions.filter(e => e.status === 'critical').length} Critical
            </span>
            <span style={{ color: 'var(--warning)' }}>
              ● {exceptions.filter(e => e.status === 'warning').length} Warning
            </span>
            <span style={{ color: 'var(--success)' }}>
              ● {exceptions.filter(e => e.status === 'success').length} Resolved
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ user, onLogout, toggleTheme, theme }) {
  const [activeTab, setActiveTab] = useState('exceptions');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCmdK, setShowCmdK] = useState(false);
  // Selected exception for chart focus (Analytics tab)
  const [selectedChartExc, setSelectedChartExc] = useState(null);

  // Exceptions and Modal States
  const [allExceptions, setAllExceptions] = useState([]);
  const [systemStats, setSystemStats] = useState({ total: 0, critical: 0, resolved: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedExceptionForManage, setSelectedExceptionForManage] = useState(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Modal Form States
  const [modalError, setModalError] = useState('');
  const [createForm, setCreateForm] = useState({
    id: '',
    type: 'Delay',
    status: 'critical',
    origin: '',
    dest: '',
    eta: 'On time',
    vehicle: '',
    delay_hours: 0
  });

  const [manageForm, setManageForm] = useState({
    id: '',
    type: 'Delay',
    status: 'critical',
    origin: '',
    dest: '',
    eta: '',
    vehicle: '',
    delay_hours: 0
  });

  // Sync selected chart exception details with updated list, or clear if deleted
  useEffect(() => {
    if (selectedChartExc) {
      const updatedExc = allExceptions.find(e => e.id === selectedChartExc.id);
      if (updatedExc) {
        if (JSON.stringify(updatedExc) !== JSON.stringify(selectedChartExc)) {
          setSelectedChartExc(updatedExc);
        }
      } else {
        setSelectedChartExc(null);
      }
    }
  }, [allExceptions, selectedChartExc]);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showMap, setShowMap] = useState(true);

  const handleExportCSV = () => {
    if (filteredExceptions.length === 0) {
      alert('No records to export. Please adjust your filters.');
      return;
    }
    const headers = ["Exception ID", "Status", "Type", "Origin", "Destination", "Vehicle", "ETA", "Delay Hours"];
    const rows = filteredExceptions.map(exc => [
      exc.id,
      exc.status,
      exc.type,
      exc.origin,
      exc.dest || exc.destination,
      exc.vehicle,
      exc.eta,
      exc.delay_hours || 0
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `graystone_exceptions_report_${new Date().toISOString().slice(0,10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  // System Settings State
  const [sysSettings, setSysSettings] = useState({
    autoReroute: true,
    strictCustoms: false,
    criticalDelay: 24,
    warningDelay: 12
  });

  const toggleSetting = async (key) => {
    const newVal = !sysSettings[key];
    setSysSettings(prev => ({ ...prev, [key]: newVal }));
    try {
      const token = localStorage.getItem("graystone_token");
      await fetch(`${API_URL}/api/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ [key]: newVal })
      });
    } catch (err) {
      console.error("Failed to toggle setting:", err);
    }
  };

  const handleSettingChange = (key, value) => {
    setSysSettings(prev => ({ ...prev, [key]: value }));
  };

  // Helper: compute exception status from delay hours using current SLA thresholds
  const getSlaStatus = useCallback((delayHours) => {
    const h = parseInt(delayHours) || 0;
    if (h >= sysSettings.criticalDelay) return 'critical';
    if (h >= sysSettings.warningDelay)  return 'warning';
    return 'success';
  }, [sysSettings.criticalDelay, sysSettings.warningDelay]);

  const persistSettings = async () => {
    try {
      const token = localStorage.getItem("graystone_token");
      const res = await fetch(`${API_URL}/api/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(sysSettings)
      });
      if (res.ok) {
        alert(`SLA Thresholds saved!\n\nCritical: ≥ ${sysSettings.criticalDelay}h\nWarning:  ≥ ${sysSettings.warningDelay}h`);
        setNotifications(prev => [{
          id: Date.now(),
          title: 'SLA Thresholds Saved',
          message: `Critical delay set to ${sysSettings.criticalDelay}h, warning delay set to ${sysSettings.warningDelay}h.`,
          time: 'Just now',
          type: 'success'
        }, ...prev]);
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to save SLA Thresholds: ${errData.error || 'Server error'}`);
      }
    } catch (err) {
      console.error("Failed to persist settings:", err);
      alert('Network error — could not save SLA Thresholds. Is the server running?');
    }
  };

  // Dynamic State Refactoring
  const [notifications, setNotifications] = useState([]);

  const dismissNotification = async (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    try {
      const token = localStorage.getItem("graystone_token");
      await fetch(`${API_URL}/api/notifications/${id}/dismiss`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error("Failed to dismiss notification:", err);
    }
  };

  const clearAllNotifications = async () => {
    setNotifications([]);
    try {
      const token = localStorage.getItem("graystone_token");
      await fetch(`${API_URL}/api/notifications`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error("Failed to clear notifications:", err);
    }
  };

  const [analyticsData, setAnalyticsData] = useState({
    totalProcessed: 0,
    onTimeRate: 94.2,
    avgDelayRes: 4.2,
    chart: []
  });

  const [integrations, setIntegrations] = useState([
    { id: 'm', name: 'Maersk Line', connected: true },
    { id: 'o', name: 'Ocean Network Exp.', connected: true },
    { id: 'd', name: 'Delta Cargo', connected: false }
  ]);

  const toggleIntegration = async (id) => {
    const updated = integrations.map(int => int.id === id ? { ...int, connected: !int.connected } : int);
    setIntegrations(updated);
    try {
      const token = localStorage.getItem("graystone_token");
      await fetch(`${API_URL}/api/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ integrations: updated })
      });
    } catch (err) {
      console.error("Failed to toggle integration:", err);
    }
  };



  // Sync edit form when selected exception changes
  useEffect(() => {
    if (selectedExceptionForManage) {
      setManageForm({
        id: selectedExceptionForManage.id || '',
        type: selectedExceptionForManage.type || 'Delay',
        status: selectedExceptionForManage.status || 'critical',
        origin: selectedExceptionForManage.origin || '',
        dest: selectedExceptionForManage.dest || '',
        eta: selectedExceptionForManage.eta || '',
        vehicle: selectedExceptionForManage.vehicle || '',
        delay_hours: selectedExceptionForManage.delay_hours || 0
      });
      setModalError('');
    }
  }, [selectedExceptionForManage]);

  const generateRandomId = () => {
    return 'EX-' + Math.floor(1000 + Math.random() * 9000);
  };

  const handleOpenCreateModal = () => {
    setCreateForm({
      id: generateRandomId(),
      type: 'Delay',
      status: 'critical',
      origin: '',
      dest: '',
      eta: 'On time',
      vehicle: '',
      delay_hours: 0
    });
    setModalError('');
    setShowCreateModal(true);
  };

  // Handle opening management modal
  const handleManageException = (excId) => {
    const selected = allExceptions.find(e => e.id === excId);
    if (selected) {
      setModalError(''); // Clear any lingering modal error from previous modal
      setSelectedExceptionForManage(selected);
    } else {
      alert(`Exception details: ${excId}`);
    }
  };

  // API Form Handlers
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createForm.id || !createForm.origin || !createForm.dest) {
      setModalError('Exception ID, Origin, and Destination are required.');
      return;
    }
    try {
      const token = localStorage.getItem("graystone_token");
      const res = await fetch(`${API_URL}/api/exceptions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(createForm)
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create exception');
      }
      
      setShowCreateModal(false);
      fetchExceptions(debouncedSearch, statusFilter);
      
      // Auto-insert a temporary in-app notification
      const newNotif = {
        id: Date.now(),
        title: 'Exception Created',
        message: `New exception ${createForm.id} added successfully.`,
        time: 'Just now',
        type: createForm.status === 'success' ? 'success' : createForm.status === 'warning' ? 'warning' : 'danger'
      };
      setNotifications(prev => [newNotif, ...prev]);
    } catch (err) {
      console.error(err);
      setModalError(err.message || 'Server error occurred');
    }
  };

  const handleManageSubmit = async (e) => {
    e.preventDefault();
    if (!manageForm.origin || !manageForm.dest) {
      setModalError('Origin and Destination are required.');
      return;
    }
    try {
      const token = localStorage.getItem("graystone_token");
      const res = await fetch(`${API_URL}/api/exceptions/${manageForm.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(manageForm)
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update exception');
      }
      
      setSelectedExceptionForManage(null);
      fetchExceptions(debouncedSearch, statusFilter);
    } catch (err) {
      console.error(err);
      setModalError(err.message || 'Server error occurred');
    }
  };

  const handleResolveException = async () => {
    try {
      const token = localStorage.getItem("graystone_token");
      const res = await fetch(`${API_URL}/api/exceptions/${manageForm.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'success',
          delay_hours: 0,
          eta: 'Arrived'
        })
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to resolve exception');
      }
      
      setSelectedExceptionForManage(null);
      fetchExceptions(debouncedSearch, statusFilter);
    } catch (err) {
      console.error(err);
      setModalError(err.message || 'Server error occurred');
    }
  };

  const handleDeleteException = async () => {
    if (!window.confirm(`Are you sure you want to delete exception ${manageForm.id}?`)) {
      return;
    }
    try {
      const token = localStorage.getItem("graystone_token");
      const res = await fetch(`${API_URL}/api/exceptions/${manageForm.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete exception');
      }
      
      setSelectedExceptionForManage(null);
      fetchExceptions(debouncedSearch, statusFilter);
    } catch (err) {
      console.error(err);
      setModalError(err.message || 'Server error occurred');
    }
  };

  // Fetch exceptions
  const fetchExceptions = async (searchVal = debouncedSearch, statusVal = statusFilter) => {
    try {
      const token = localStorage.getItem("graystone_token");
      const res = await fetch(`${API_URL}/api/exceptions?search=${encodeURIComponent(searchVal)}&status=${encodeURIComponent(statusVal)}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error("Failed to fetch exceptions");
      const data = await res.json();
      setAllExceptions(data);

      if (!searchVal && statusVal === 'all') {
        const critical = data.filter(e => e.status === 'critical').length;
        const resolved = data.filter(e => e.status === 'success').length;
        setSystemStats({
          total: data.length,
          critical,
          resolved
        });
      }
    } catch (err) {
      console.error("Error fetching exceptions:", err);
    }
  };

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load configs on mount
  useEffect(() => {
    const fetchSettingsAndNotifications = async () => {
      try {
        const token = localStorage.getItem("graystone_token");
        
        // Fetch settings
        const settingsRes = await fetch(`${API_URL}/api/settings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setSysSettings({
            autoReroute: settingsData.autoReroute !== undefined ? settingsData.autoReroute : true,
            strictCustoms: settingsData.strictCustoms !== undefined ? settingsData.strictCustoms : false,
            criticalDelay: settingsData.criticalDelay !== undefined ? settingsData.criticalDelay : 24,
            warningDelay: settingsData.warningDelay !== undefined ? settingsData.warningDelay : 12,
          });
          if (settingsData.integrations) {
            setIntegrations(settingsData.integrations);
          }
        }

        // Fetch notifications
        const notifsRes = await fetch(`${API_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (notifsRes.ok) {
          const notifsData = await notifsRes.json();
          setNotifications(notifsData);
        }
      } catch (err) {
        console.error("Error loading configs:", err);
      }
    };

    fetchSettingsAndNotifications();
  }, []);

  // Fetch exceptions on filters update
  useEffect(() => {
    setIsLoading(true);
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
    fetchExceptions(debouncedSearch, statusFilter).finally(() => {
      setIsLoading(false);
    });
  }, [debouncedSearch, statusFilter]);

  // Update dynamic analytics based on exceptions data
  useEffect(() => {
    if (allExceptions.length > 0) {
      const total = allExceptions.length;
      const critical = allExceptions.filter(e => e.status === 'critical').length;
      const resolved = allExceptions.filter(e => e.status === 'success').length;
      const warning = allExceptions.filter(e => e.status === 'warning').length;
      const onTime = total > 0 ? (((resolved + warning) / total) * 100).toFixed(1) : 94.2;

      const types = {};
      allExceptions.forEach(e => {
        types[e.type] = (types[e.type] || 0) + 1;
      });

      const chart = Object.keys(types).map(type => {
        const val = Math.min(100, Math.round((types[type] / total) * 500));
        let color = 'var(--accent-primary)';
        if (type === 'Delay' || type === 'Damage' || type === 'Lost') color = 'var(--danger)';
        if (type === 'Customs' || type === 'Weather') color = 'var(--warning)';
        if (type === 'Clearance') color = 'var(--success)';
        return {
          id: type.toLowerCase(),
          label: type,
          val,
          color
        };
      });

      setAnalyticsData(prev => ({
        totalProcessed: total,
        onTimeRate: onTime,
        avgDelayRes: 4.2,
        chart: chart.length > 0 ? chart : prev.chart
      }));
    }
  }, [allExceptions]);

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

  // Filter Logic (Calculated in API, returned in allExceptions)
  const filteredExceptions = allExceptions;

  // Virtualizer setup
  const tableContainerRef = useRef(null);
  
  const getScrollElement = useCallback(() => tableContainerRef.current, []);

  const { virtualItems, totalSize } = useVirtualizer({
    count: filteredExceptions.length,
    getScrollElement,
    estimateSize: () => 64, // 64px row height
    overscan: 5
  });

  const activeCount = systemStats.total;
  const criticalCount = systemStats.critical;
  const resolvedCount = systemStats.resolved;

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
                <button onClick={clearAllNotifications} className="text-secondary hover:text-primary text-xs font-medium">Clear All</button>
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
              <div className="grid grid-cols-2 gap-6 mb-8 flex-shrink-0">
                {isLoading ? (
                  Array(2).fill(0).map((_, i) => (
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
                  </>
                )}
              </div>

              {/* Geographic Information System (GIS) Map */}
              <div className="flex justify-between items-center mb-4 flex-shrink-0">
                <span className="text-sm font-semibold text-secondary">Transit Information & Active Shipping Lanes</span>
                <button 
                  onClick={() => setShowMap(!showMap)} 
                  className="btn btn-secondary text-xs py-1 px-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  {showMap ? "Hide Interactive GIS Map" : "Show Interactive GIS Map"}
                </button>
              </div>
              {showMap && <InteractiveMap exceptions={allExceptions} selectedException={selectedChartExc} />}

              {/* Virtual Exception Stream Table */}
              <div className="card flex flex-col mb-8" style={{ height: '550px', flexShrink: 0 }}>
                <div className="p-4 border-b flex flex-col gap-3 flex-shrink-0" style={{ borderColor: 'var(--border-color)' }}>
                  {/* Line 1: Title and Create Exception button */}
                  <div className="flex justify-between items-center w-full">
                    <h3 className="text-base font-medium">Virtual Exception Stream</h3>
                    {hasPermission(user, ACTIONS.CREATE_EXCEPTION) && (
                      <button 
                        onClick={handleOpenCreateModal} 
                        className="btn btn-primary text-xs"
                        style={{ padding: '0.4rem 0.8rem' }}
                      >
                        Create Exception
                      </button>
                    )}
                  </div>
                  
                  {/* Line 2: Search input, Status filter, and Export CSV button */}
                  <div className="flex flex-wrap items-center gap-2 w-full">
                    <div className="relative flex-grow max-w-[200px]">
                      <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                      <input 
                        type="text" 
                        placeholder="Filter..." 
                        className="form-input text-xs"
                        style={{ width: '100%', paddingLeft: '2rem', height: '32px' }}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    
                    <div className="relative flex items-center border rounded-sm" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-surface)', height: '32px' }}>
                      <Filter size={12} className="ml-2.5 text-secondary" />
                      <select 
                        className="form-input border-0 pl-1.5 pr-6 appearance-none bg-transparent text-xs" 
                        style={{ width: '100px', boxShadow: 'none', height: '30px', paddingRight: '1.5rem' }}
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                      >
                        <option value="all">All Status</option>
                        <option value="critical">Critical</option>
                        <option value="warning">Warning</option>
                        <option value="success">Resolved</option>
                      </select>
                      <ChevronDown size={12} className="absolute right-2 text-secondary pointer-events-none" />
                    </div>

                    <button 
                      onClick={handleExportCSV} 
                      className="btn btn-secondary flex items-center gap-1 text-xs"
                      style={{ padding: '0 0.75rem', height: '32px', fontSize: '0.75rem', borderColor: 'var(--border-color)' }}
                      title="Export filtered records to CSV"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>
                
                {/* Virtualized Table Container */}
                <div className="flex-1 overflow-hidden flex flex-col">
                  {/* Fixed Header */}
                  <div className="grid font-semibold text-xs text-secondary uppercase tracking-wider p-4 border-b bg-primary flex-shrink-0" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)', gridTemplateColumns: '10% 15% 10% 27% 18% 20%', gap: '8px' }}>
                    <div className="truncate" title="Exception ID">ID</div>
                    <div className="truncate" title="Status">Status</div>
                    <div className="truncate" title="Type">Type</div>
                    <div className="truncate" title="Route (Origin → Dest)">Route</div>
                    <div className="truncate" title="Vehicle">Vehicle</div>
                    <div className="truncate" title="Action">Action</div>
                  </div>
                  
                  {/* Scrollable Body */}
                  <div ref={tableContainerRef} className="flex-1 overflow-y-auto overflow-x-hidden relative" style={{ minHeight: '200px' }}>
                    {isLoading ? (
                      <div className="p-4 flex flex-col gap-4">
                        {Array(5).fill(0).map((_, i) => (
                          <div key={i} className="grid items-center" style={{ gridTemplateColumns: '10% 15% 10% 27% 18% 20%', gap: '8px' }}>
                            <div className="skeleton h-4 w-12"></div>
                            <div className="skeleton h-6 w-16 rounded-full"></div>
                            <div className="skeleton h-4 w-12"></div>
                            <div className="skeleton h-4 w-24"></div>
                            <div className="skeleton h-4 w-16"></div>
                            <div className="skeleton h-8 w-12 rounded-md"></div>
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
                              className="grid items-center p-4 border-b absolute w-full hover:bg-surface-hover transition-colors"
                              style={{ 
                                gridTemplateColumns: '10% 15% 10% 27% 18% 20%',
                                gap: '8px',
                                borderColor: 'var(--border-color)',
                                top: 0,
                                left: 0,
                                height: `${virtualRow.size}px`,
                                transform: `translateY(${virtualRow.start}px)`,
                                background: selectedChartExc?.id === exc.id ? 'rgba(59,130,246,0.10)' : 'transparent',
                                boxShadow: selectedChartExc?.id === exc.id ? 'inset 3px 0 0 var(--accent-primary)' : 'none',
                                cursor: 'pointer'
                              }}
                              onClick={() => setSelectedChartExc(selectedChartExc?.id === exc.id ? null : exc)}
                            >
                              <div className="font-medium flex items-center gap-1.5 truncate">
                                {selectedChartExc?.id === exc.id && (
                                  <span style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    flexShrink: 0,
                                    background: 'var(--accent-primary)',
                                    boxShadow: '0 0 8px var(--accent-primary)'
                                  }} />
                                )}
                                <span className="truncate" title={exc.id}>{exc.id}</span>
                              </div>
                              <div className="truncate">
                                <span className={`badge badge-${exc.status} truncate`} title={exc.status}>
                                  {exc.status}
                                </span>
                              </div>
                              <div className="truncate" title={exc.type}>{exc.type}</div>
                              <div className="text-secondary truncate" title={`${exc.origin} → ${exc.dest}`}>{exc.origin} → {exc.dest}</div>
                              <div className="text-secondary truncate" title={exc.vehicle}>{exc.vehicle}</div>
                              <div onClick={(e) => e.stopPropagation()}>
                                {hasPermission(user, ACTIONS.MANAGE_EXCEPTIONS) ? (
                                  <button onClick={() => handleManageException(exc.id)} className="btn btn-secondary py-1 px-2 text-xs">Manage</button>
                                ) : (
                                  <button onClick={() => alert(`Viewing details for ${exc.id}`)} className="btn btn-ghost py-1 px-2 text-xs">View</button>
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
              <InteractiveChart 
                exceptions={allExceptions} 
                selectedException={selectedChartExc}
                onClearSelection={() => setSelectedChartExc(null)}
              />

              {/* Active Exceptions Table */}
              <AnalyticsExceptionsTable
                exceptions={allExceptions}
                user={user}
                onManage={handleManageException}
                selectedExcId={selectedChartExc?.id}
                onSelectException={(exc) => setSelectedChartExc(exc)}
                onResolveInline={async (excId) => {
                  try {
                    const token = localStorage.getItem("graystone_token");
                    await fetch(`${API_URL}/api/exceptions/${excId}`, {
                      method: "PUT",
                      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                      body: JSON.stringify({ status: 'success', delay_hours: 0, eta: 'Arrived' })
                    });
                    fetchExceptions(debouncedSearch, statusFilter);
                  } catch(e) { console.error(e); }
                }}
                onDeleteInline={async (excId) => {
                  if (!window.confirm(`Delete exception ${excId}?`)) return;
                  try {
                    const token = localStorage.getItem("graystone_token");
                    await fetch(`${API_URL}/api/exceptions/${excId}`, {
                      method: "DELETE",
                      headers: { Authorization: `Bearer ${token}` }
                    });
                    fetchExceptions(debouncedSearch, statusFilter);
                  } catch(e) { console.error(e); }
                }}
              />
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
                        onChange={(e) => setSysSettings(prev => ({...prev, criticalDelay: parseInt(e.target.value) || 0}))}
                        className="form-input w-full" 
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Warning Delay Threshold (Hours)</label>
                      <input 
                        type="number" 
                        value={sysSettings.warningDelay} 
                        onChange={(e) => setSysSettings(prev => ({...prev, warningDelay: parseInt(e.target.value) || 0}))}
                        className="form-input w-full" 
                      />
                    </div>
                    <button 
                      onClick={persistSettings}
                      className="btn btn-primary text-xs w-full mt-2"
                    >
                      Save SLA Thresholds
                    </button>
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

      {/* Create Exception Modal */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={(e) => { if(e.target === e.currentTarget) setShowCreateModal(false); }}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <AlertTriangle size={20} className="text-blue-500" />
                Create Supply Chain Exception
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="btn btn-ghost p-1">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                {modalError && (
                  <div className="p-3 mb-4 rounded text-xs font-medium" style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid var(--danger-border)' }}>
                    {modalError}
                  </div>
                )}
                
                <div className="form-group">
                  <label className="form-label">Exception ID</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. EX-1042"
                    value={createForm.id} 
                    onChange={e => setCreateForm(prev => ({ ...prev, id: e.target.value }))}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Disruption Type</label>
                    <select 
                      className="form-input"
                      value={createForm.type}
                      onChange={e => setCreateForm(prev => ({ ...prev, type: e.target.value }))}
                    >
                      <option value="Delay">Delay</option>
                      <option value="Reroute">Reroute</option>
                      <option value="Customs">Customs</option>
                      <option value="Weather">Weather</option>
                      <option value="Clearance">Clearance</option>
                      <option value="Damage">Damage</option>
                      <option value="Lost">Lost</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Severity Status</label>
                    <select 
                      className="form-input"
                      value={createForm.status}
                      onChange={e => setCreateForm(prev => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="critical">Critical</option>
                      <option value="warning">Warning</option>
                      <option value="success">Resolved</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Origin Port/City</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Shanghai" 
                      value={createForm.origin}
                      onChange={e => setCreateForm(prev => ({ ...prev, origin: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Destination Port/City</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Los Angeles" 
                      value={createForm.dest}
                      onChange={e => setCreateForm(prev => ({ ...prev, dest: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">ETA Status</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Delayed 4 days" 
                      value={createForm.eta}
                      onChange={e => setCreateForm(prev => ({ ...prev, eta: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Vehicle / Carrier</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Vessel Titan" 
                      value={createForm.vehicle}
                      onChange={e => setCreateForm(prev => ({ ...prev, vehicle: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">
                    Delay Duration (Hours)
                    <span className="text-xs font-normal ml-2" style={{ color: 'var(--text-secondary)' }}>
                      (auto-sets severity — critical ≥ {sysSettings.criticalDelay}h, warning ≥ {sysSettings.warningDelay}h)
                    </span>
                  </label>
                  <input 
                    type="number" 
                    className="form-input" 
                    placeholder="e.g. 24" 
                    value={createForm.delay_hours}
                    onChange={e => {
                      const h = parseInt(e.target.value) || 0;
                      setCreateForm(prev => ({ ...prev, delay_hours: h, status: getSlaStatus(h) }));
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Create Exception</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Exception Modal */}
      {selectedExceptionForManage && (
        <div className="modal-backdrop" onClick={(e) => { if(e.target === e.currentTarget) setSelectedExceptionForManage(null); }}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Settings size={20} className="text-blue-500" />
                Manage Exception: {manageForm.id}
              </h3>
              <button onClick={() => setSelectedExceptionForManage(null)} className="btn btn-ghost p-1">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleManageSubmit}>
              <div className="modal-body">
                {modalError && (
                  <div className="p-3 mb-4 rounded text-xs font-medium" style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid var(--danger-border)' }}>
                    {modalError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Disruption Type</label>
                    <select 
                      className="form-input"
                      value={manageForm.type}
                      onChange={e => setManageForm(prev => ({ ...prev, type: e.target.value }))}
                    >
                      <option value="Delay">Delay</option>
                      <option value="Reroute">Reroute</option>
                      <option value="Customs">Customs</option>
                      <option value="Weather">Weather</option>
                      <option value="Clearance">Clearance</option>
                      <option value="Damage">Damage</option>
                      <option value="Lost">Lost</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Severity Status</label>
                    <select 
                      className="form-input"
                      value={manageForm.status}
                      onChange={e => setManageForm(prev => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="critical">Critical</option>
                      <option value="warning">Warning</option>
                      <option value="success">Resolved</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Origin Port/City</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Shanghai" 
                      value={manageForm.origin}
                      onChange={e => setManageForm(prev => ({ ...prev, origin: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Destination Port/City</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Los Angeles" 
                      value={manageForm.dest}
                      onChange={e => setManageForm(prev => ({ ...prev, dest: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">ETA Status</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={manageForm.eta}
                      onChange={e => setManageForm(prev => ({ ...prev, eta: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Vehicle / Carrier</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={manageForm.vehicle}
                      onChange={e => setManageForm(prev => ({ ...prev, vehicle: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">
                    Delay Duration (Hours)
                    <span className="text-xs font-normal ml-2" style={{ color: 'var(--text-secondary)' }}>
                      (auto-sets severity — critical ≥ {sysSettings.criticalDelay}h, warning ≥ {sysSettings.warningDelay}h)
                    </span>
                  </label>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={manageForm.delay_hours}
                    onChange={e => {
                      const h = parseInt(e.target.value) || 0;
                      setManageForm(prev => ({ ...prev, delay_hours: h, status: getSlaStatus(h) }));
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
                <div>
                  {user.role === 'admin' && (
                    <button 
                      type="button" 
                      onClick={handleDeleteException} 
                      className="btn"
                      style={{ background: 'var(--danger-bg)', color: 'var(--danger)', borderColor: 'var(--danger-border)' }}
                    >
                      Delete
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelectedExceptionForManage(null)} className="btn btn-secondary">Cancel</button>
                  {manageForm.status !== 'success' && (
                    <button type="button" onClick={handleResolveException} className="btn" style={{ background: 'var(--success-bg)', color: 'var(--success)', borderColor: 'var(--success-border)' }}>
                      Resolve
                    </button>
                  )}
                  <button type="submit" className="btn btn-primary">Save Changes</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
