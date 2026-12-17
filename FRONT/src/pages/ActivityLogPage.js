import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generatePdfHeader, generatePdfFooter, getTableStyles, generateSummaryCards } from '../utils/pdfGenerator';

const ActivityLogPage = () => {
  const { user } = useAuth();
  const { activities, addActivity, clearActivities, resetActivitiesToDefault } = useData();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [filterUser, setFilterUser] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  const actions = ['all', 'CREATE', 'UPDATE', 'DELETE', 'VIEW', 'LOGIN', 'EXPORT', 'PRINT'];

  // Dynamically extract unique users from actual activity logs
  const users = ['all', ...Array.from(new Set(activities.map(log => log.user).filter(Boolean)))];

  // Helper to parse log timestamps reliably
  const parseLogDate = (ts) => {
    if (!ts) return new Date();
    const iso = ts.includes('T') ? ts : ts.replace(' ', 'T');
    const d = new Date(iso);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  // Human-friendly relative time formatter
  const formatRelativeTime = (ts) => {
    try {
      const date = parseLogDate(ts);
      const now = new Date();
      const diffSecs = Math.floor((now - date) / 1000);
      if (diffSecs < 60) return 'Just now';
      if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
      if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)}h ago`;
      if (diffSecs < 172800) return 'Yesterday';
      return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    } catch (e) {
      return ts;
    }
  };

  // Date boundaries for accurate filtering and statistics
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;
  const weekStart = todayStart - (7 * 86400000);
  const monthStart = todayStart - (30 * 86400000);

  // Filter activities based on search, action, user, and date range
  const filteredLogs = activities.filter(log => {
    const searchTermLower = searchTerm.toLowerCase();
    const matchesSearch = !searchTerm || (
      (log?.user && log.user.toLowerCase().includes(searchTermLower)) ||
      (log?.details && log.details.toLowerCase().includes(searchTermLower)) ||
      (log?.module && log.module.toLowerCase().includes(searchTermLower)) ||
      (log?.action && log.action.toLowerCase().includes(searchTermLower)) ||
      (log?.ip && log.ip.toLowerCase().includes(searchTermLower))
    );

    const matchesAction = filterAction === 'all' || log.action?.toUpperCase() === filterAction.toUpperCase();
    const matchesUser = filterUser === 'all' || log.user === filterUser;

    const logTime = parseLogDate(log.timestamp).getTime();
    let matchesDate = true;
    if (dateRange === 'today') {
      matchesDate = logTime >= todayStart;
    } else if (dateRange === 'yesterday') {
      matchesDate = logTime >= yesterdayStart && logTime < todayStart;
    } else if (dateRange === 'week') {
      matchesDate = logTime >= weekStart;
    } else if (dateRange === 'month') {
      matchesDate = logTime >= monthStart;
    }

    return matchesSearch && matchesAction && matchesUser && matchesDate;
  });

  // Calculate real-time statistics
  const stats = {
    today: activities.filter(log => parseLogDate(log.timestamp).getTime() >= todayStart).length,
    thisWeek: activities.filter(log => parseLogDate(log.timestamp).getTime() >= weekStart).length,
    thisMonth: activities.filter(log => parseLogDate(log.timestamp).getTime() >= monthStart).length,
    total: activities.length
  };

  // Action breakdown statistics
  const actionStats = actions.slice(1).map(act => ({
    action: act,
    count: activities.filter(log => (log.action || '').toUpperCase() === act).length
  }));

  // Visual styling badges for actions
  const getActionBadge = (action) => {
    switch ((action || '').toUpperCase()) {
      case 'CREATE':
        return { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: 'fa-plus-circle' };
      case 'UPDATE':
        return { bg: 'bg-blue-100 text-blue-800 border-blue-200', icon: 'fa-pen' };
      case 'DELETE':
        return { bg: 'bg-red-100 text-red-800 border-red-200', icon: 'fa-trash' };
      case 'LOGIN':
        return { bg: 'bg-purple-100 text-purple-800 border-purple-200', icon: 'fa-sign-in-alt' };
      case 'EXPORT':
        return { bg: 'bg-amber-100 text-amber-800 border-amber-200', icon: 'fa-file-export' };
      case 'PRINT':
        return { bg: 'bg-indigo-100 text-indigo-800 border-indigo-200', icon: 'fa-print' };
      case 'VIEW':
        return { bg: 'bg-teal-100 text-teal-800 border-teal-200', icon: 'fa-eye' };
      default:
        return { bg: 'bg-gray-100 text-gray-800 border-gray-200', icon: 'fa-circle' };
    }
  };

  // Module category icon
  const getModuleIcon = (mod) => {
    switch ((mod || '').toLowerCase()) {
      case 'invoice': return 'fa-receipt text-indigo-500';
      case 'product': return 'fa-boxes-stacked text-amber-500';
      case 'customer': return 'fa-users text-emerald-500';
      case 'supplier': return 'fa-truck text-purple-500';
      case 'auth': return 'fa-key text-blue-500';
      case 'reports': return 'fa-file-pdf text-red-500';
      case 'dashboard': return 'fa-tachometer-alt text-teal-500';
      default: return 'fa-cube text-gray-400';
    }
  };

  // Add a quick test event
  const handleAddTestEvent = () => {
    const orgName = user?.organizationName || 'Current Organization';
    addActivity({
      action: 'VIEW',
      module: 'System',
      details: `Operator ${user?.name || 'Admin'} conducted a manual audit review of ${orgName}`
    });
  };

  // Generate Executive Audit Report PDF
  const generateAuditReport = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });
    const orgName = user?.organizationName || 'VanijyaSetu';

    const headerY = generatePdfHeader(doc, {
      title: 'Activity & System Audit Report',
      subtitle: `Total Filtered Activities: ${filteredLogs.length} Events`,
      organization: orgName
    });

    const uniqueUsers = new Set(filteredLogs.map(l => l.user)).size;

    const tableStartY = generateSummaryCards(doc, headerY + 2, [
      { label: 'Total Logged Events', value: filteredLogs.length, color: 'indigo' },
      { label: 'Active Operators', value: uniqueUsers, color: 'emerald' },
      { label: 'Date Filter', value: dateRange.toUpperCase(), color: 'indigo' }
    ]);

    const tableColumn = ["TIMESTAMP", "OPERATOR / USER", "ACTION", "MODULE", "DETAILS", "IP ADDRESS"];
    const tableRows = filteredLogs.map(log => [
      log.timestamp || 'N/A',
      `${log.user || 'System'}\n(${log.role || 'user'})`,
      (log.action || 'EVENT').toUpperCase(),
      log.module || 'System',
      log.details || 'N/A',
      log.ip || '192.168.1.100'
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      ...getTableStyles(tableStartY),
      columnStyles: {
        0: { cellWidth: 32 },
        1: { cellWidth: 32, fontStyle: 'bold' },
        2: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
        3: { cellWidth: 22 },
        4: { cellWidth: 58 },
        5: { cellWidth: 24, fontStyle: 'mono' }
      },
      didParseCell: function(data) {
        if (data.section === 'body' && data.column.index === 2) {
          const act = (data.cell.raw || '').toUpperCase();
          if (act === 'CREATE') data.cell.styles.textColor = [16, 185, 129];
          else if (act === 'DELETE') data.cell.styles.textColor = [220, 38, 38];
          else if (act === 'UPDATE') data.cell.styles.textColor = [37, 99, 235];
          else if (act === 'LOGIN') data.cell.styles.textColor = [147, 51, 234];
          else data.cell.styles.textColor = [79, 70, 229];
        }
      }
    });

    generatePdfFooter(doc, orgName);
    doc.save(`activity-audit-${(user?.organizationName || 'report').toLowerCase().replace(/\s+/g, '-')}.pdf`);
  };

  return (
    <div className="bg-gray-50 min-h-full pb-10">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-xs border border-gray-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                {user?.organizationName || 'System Workspace'}
              </span>
              <span className="text-xs text-gray-400">•</span>
              <span className="text-xs text-gray-500 font-medium">Audit & Event Logging</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mt-1">
              Activity & Audit Trail
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Comprehensive real-time tracking of invoices, inventory, clients, and security operations
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {user?.role === 'admin' ? (
              <>
                <button
                  type="button"
                  onClick={handleAddTestEvent}
                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                  title="Add a manual audit log entry"
                >
                  <i className="fas fa-plus-circle text-xs"></i>
                  <span>Log Event</span>
                </button>

                <button
                  type="button"
                  onClick={resetActivitiesToDefault}
                  className="bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                  title="Reset activities to organization defaults"
                >
                  <i className="fas fa-undo text-xs text-gray-400"></i>
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowConfirmClear(true)}
                  className="bg-white hover:bg-red-50 text-red-600 border border-red-200 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                  title="Clear all logged events"
                >
                  <i className="fas fa-trash-alt text-xs"></i>
                  <span>Clear</span>
                </button>
              </>
            ) : (
              <span className="bg-slate-100 text-slate-600 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-medium flex items-center">
                <i className="fas fa-lock text-slate-400 mr-1.5 text-xs"></i>
                Read-Only Audit Trail
              </span>
            )}

            <button
              type="button"
              onClick={generateAuditReport}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-indigo-100 hover:shadow-indigo-200 transition-all flex items-center space-x-2 cursor-pointer ml-1"
              title="Export Activity & Audit Log Report as PDF"
            >
              <i className="fas fa-file-pdf text-xs"></i>
              <span>Export Audit PDF</span>
            </button>
          </div>
        </div>

        {/* Clear Confirmation Modal */}
        {user?.role === 'admin' && showConfirmClear && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
                <i className="fas fa-exclamation-triangle text-xl"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-900 text-center">Clear Activity Logs?</h3>
              <p className="text-xs text-gray-500 text-center mt-1">
                Are you sure you want to clear all logged activities for {user?.organizationName || 'this organization'}? This action cannot be undone.
              </p>
              <div className="flex items-center space-x-3 mt-5">
                <button
                  type="button"
                  onClick={() => setShowConfirmClear(false)}
                  className="flex-1 py-2 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearActivities();
                    setShowConfirmClear(false);
                  }}
                  className="flex-1 py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  Yes, Clear
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5 hover:shadow-sm transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Today</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">{stats.today}</p>
                <p className="text-[11px] text-indigo-600 font-medium mt-0.5">Events logged today</p>
              </div>
              <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shadow-2xs">
                <i className="fas fa-calendar-day text-lg"></i>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5 hover:shadow-sm transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Past 7 Days</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1">{stats.thisWeek}</p>
                <p className="text-[11px] text-emerald-700 font-medium mt-0.5">Weekly operations</p>
              </div>
              <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shadow-2xs">
                <i className="fas fa-calendar-week text-lg"></i>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5 hover:shadow-sm transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Past 30 Days</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-purple-600 mt-1">{stats.thisMonth}</p>
                <p className="text-[11px] text-purple-700 font-medium mt-0.5">Monthly throughput</p>
              </div>
              <div className="w-11 h-11 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center shadow-2xs">
                <i className="fas fa-calendar-alt text-lg"></i>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5 hover:shadow-sm transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Total Audit Log</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">{stats.total}</p>
                <p className="text-[11px] text-gray-500 font-medium mt-0.5">Permanent ledger</p>
              </div>
              <div className="w-11 h-11 bg-slate-100 text-gray-700 rounded-2xl flex items-center justify-center shadow-2xs">
                <i className="fas fa-history text-lg"></i>
              </div>
            </div>
          </div>
        </div>

        {/* Action Breakdown Strip */}
        <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Action Breakdown</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {actionStats.map(stat => {
              const badge = getActionBadge(stat.action);
              return (
                <div 
                  key={stat.action} 
                  onClick={() => setFilterAction(filterAction === stat.action ? 'all' : stat.action)}
                  className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                    filterAction === stat.action 
                      ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-200' 
                      : 'bg-gray-50/60 hover:bg-gray-100/70 border-gray-200'
                  }`}
                  title={`Filter by ${stat.action}`}
                >
                  <div className="text-lg font-extrabold text-gray-900">{stat.count}</div>
                  <div className="text-[11px] font-bold text-gray-600 flex items-center justify-center space-x-1 mt-0.5">
                    <i className={`fas ${badge.icon} text-[10px]`}></i>
                    <span>{stat.action}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
              <i className="fas fa-filter text-indigo-500"></i>
              <span>Filter Audit Events</span>
            </h3>
            {(searchTerm || filterAction !== 'all' || filterUser !== 'all' || dateRange !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setFilterAction('all');
                  setFilterUser('all');
                  setDateRange('all');
                }}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                Clear all filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Search Text</label>
              <div className="relative">
                <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs pointer-events-none"></i>
                <input
                  type="text"
                  placeholder="Search user, detail, module, IP..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-xs font-medium text-gray-900 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Action Type</label>
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-xs font-semibold text-gray-900 cursor-pointer transition-all"
              >
                {actions.map(action => (
                  <option key={action} value={action}>
                    {action === 'all' ? 'All Actions' : action}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Operator / User</label>
              <select
                value={filterUser}
                onChange={(e) => setFilterUser(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-xs font-semibold text-gray-900 cursor-pointer transition-all"
              >
                {users.map(u => (
                  <option key={u} value={u}>
                    {u === 'all' ? 'All Users' : u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Date Range</label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-xs font-semibold text-gray-900 cursor-pointer transition-all"
              >
                <option value="all">All Time (Complete History)</option>
                <option value="today">Today Only</option>
                <option value="yesterday">Yesterday</option>
                <option value="week">Past 7 Days</option>
                <option value="month">Past 30 Days</option>
              </select>
            </div>
          </div>
        </div>

        {/* Activity Log Table */}
        <div className="bg-white rounded-2xl shadow-xs border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <div>
              <h3 className="text-base font-bold text-gray-900">Recorded Audit Events</h3>
              <p className="text-xs text-gray-500 mt-0.5">Showing {filteredLogs.length} of {activities.length} total operations</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100">
              {filteredLogs.length} Records
            </span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-[11px] font-bold uppercase tracking-wider border-b border-gray-100">
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">Operator</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Module</th>
                  <th className="p-4">Details</th>
                  <th className="p-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredLogs.map(log => {
                  const badge = getActionBadge(log.action);
                  const relTime = formatRelativeTime(log.timestamp);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-gray-900">{log.timestamp}</div>
                        <div className="text-[11px] text-gray-400 font-medium">{relTime}</div>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {log.user ? log.user.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 text-xs">{log.user}</div>
                            <div className="text-[10px] text-gray-400 font-medium">
                              {log.userId || 'USR-001'} {log.role ? `• ${log.role}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badge.bg}`}>
                          <i className={`fas ${badge.icon} text-[9px]`}></i>
                          <span>{log.action}</span>
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap font-medium text-xs">
                        <div className="flex items-center space-x-1.5 text-gray-700">
                          <i className={`fas ${getModuleIcon(log.module)} text-xs`}></i>
                          <span>{log.module}</span>
                        </div>
                      </td>
                      <td className="p-4 text-xs text-gray-700 font-medium">
                        {log.details}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className="font-mono text-[11px] text-gray-500 bg-gray-50 px-2 py-1 rounded-md border border-gray-200">
                          {log.ip || '192.168.1.100'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredLogs.length === 0 && (
            <div className="text-center py-14 px-4">
              <div className="w-14 h-14 bg-gray-100 text-gray-400 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-2xs">
                <i className="fas fa-search text-xl"></i>
              </div>
              <h3 className="text-base font-bold text-gray-800 mb-1">No activities found</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                No logged operations matched your selected filter criteria. Try clearing search or selecting a wider date range.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setFilterAction('all');
                  setFilterUser('all');
                  setDateRange('all');
                }}
                className="mt-4 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivityLogPage;