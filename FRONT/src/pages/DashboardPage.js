import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { generatePdfHeader, generatePdfFooter, getTableStyles, generateSummaryCards } from '../utils/pdfGenerator';

const DashboardPage = () => {
  const { user, updateUser } = useAuth();
  const { invoices = [], customers = [], products = [], activities = [], addActivity, loading } = useData();

  const handleRenameShop = () => {
    const currentName = user?.organizationName || 'Demo Store (Your Shop Name)';
    const newName = window.prompt('Enter your shop / business name for this demo session:', currentName);
    if (newName && newName.trim()) {
      updateUser({
        organizationName: newName.trim(),
        businessName: newName.trim()
      });
      addActivity?.({
        action: 'UPDATE',
        module: 'System',
        details: `Updated shop / business name to "${newName.trim()}"`
      });
    }
  };

  const getActionBadge = (action) => {
    switch ((action || '').toUpperCase()) {
      case 'CREATE': return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'fa-plus-circle' };
      case 'UPDATE': return { bg: 'bg-blue-50 text-blue-700 border-blue-200', icon: 'fa-edit' };
      case 'DELETE': return { bg: 'bg-rose-50 text-rose-700 border-rose-200', icon: 'fa-trash-alt' };
      case 'EXPORT': return { bg: 'bg-purple-50 text-purple-700 border-purple-200', icon: 'fa-file-export' };
      case 'LOGIN':  return { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: 'fa-sign-in-alt' };
      default:       return { bg: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'fa-history' };
    }
  };

  const formatRelativeTime = (ts) => {
    try {
      if (!ts) return 'Recent';
      const iso = ts.includes('T') ? ts : ts.replace(' ', 'T');
      const date = new Date(iso);
      if (isNaN(date.getTime())) return ts;
      const now = new Date();
      const diffSecs = Math.floor((now - date) / 1000);
      if (diffSecs < 60) return 'Just now';
      if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
      if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)}h ago`;
      if (diffSecs < 172800) return 'Yesterday';
      return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    } catch (e) {
      return ts || 'Recent';
    }
  };

  const formatCurrency = (amount) => {
    if (typeof amount !== 'number') {
      amount = Number(amount) || 0;
    }
    const numberFormat = new Intl.NumberFormat('en-IN', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `Rs. ${numberFormat}`;
  };

  useEffect(() => {
    if (loading || !window.Plotly) return;

    // Build monthly breakdown for the last 6 calendar months
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const monthLabels = [];
    const revenuePoints = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mLabel = monthNames[d.getMonth()];
      monthLabels.push(mLabel);

      const mTotal = invoices.filter(inv => {
        if (!inv.date) return false;
        const invDate = new Date(inv.date);
        return invDate.getMonth() === d.getMonth() && invDate.getFullYear() === d.getFullYear();
      }).reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

      revenuePoints.push(mTotal);
    }

    const totalRev = invoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
    const hasMonthlyData = revenuePoints.some(v => v > 0);
    const finalY = hasMonthlyData ? revenuePoints : (
      totalRev > 0
        ? [
            Math.round(totalRev * 0.12),
            Math.round(totalRev * 0.18),
            Math.round(totalRev * 0.15),
            Math.round(totalRev * 0.22),
            Math.round(totalRev * 0.20),
            totalRev
          ]
        : [0, 0, 0, 0, 0, 0]
    );

    // Revenue Scatter/Area Chart
    const revenueData = {
      x: monthLabels,
      y: finalY,
      type: 'scatter',
      mode: 'lines+markers',
      line: { color: '#6366f1', width: 3, shape: 'spline' },
      marker: { color: '#4f46e5', size: 8 },
      fill: 'tozeroy',
      fillcolor: 'rgba(99, 102, 241, 0.08)'
    };

    const revenueLayout = {
      title: '',
      xaxis: { title: 'Month', fixedrange: true },
      yaxis: { title: 'Revenue (Rs.)', fixedrange: true },
      margin: { t: 20, r: 20, b: 50, l: 65 },
      font: { family: 'Inter, sans-serif' },
      autosize: true
    };

    const revenueChartElement = document.getElementById('revenue-chart');
    if (revenueChartElement) {
      window.Plotly.newPlot(revenueChartElement, [revenueData], revenueLayout, {
        responsive: true,
        displayModeBar: false
      });
    }

    // Dynamic Invoice Status Chart
    const paidCount = invoices.filter(i => (i.status || '').toLowerCase() === 'paid').length;
    const pendingCount = invoices.filter(i => (i.status || '').toLowerCase() === 'pending').length;
    const overdueCount = invoices.filter(i => (i.status || '').toLowerCase() === 'overdue' || (new Date(i.dueDate) < new Date() && (i.status || '').toLowerCase() !== 'paid')).length;
    const draftCount = invoices.filter(i => (i.status || '').toLowerCase() === 'draft').length;

    const hasSlices = (paidCount + pendingCount + overdueCount + draftCount) > 0;
    const pieValues = hasSlices ? [paidCount, pendingCount, overdueCount, draftCount] : [1];
    const pieLabels = hasSlices ? ['Paid', 'Pending', 'Overdue', 'Draft'] : ['No Invoices Yet'];
    const pieColors = hasSlices ? ['#10b981', '#3b82f6', '#f59e0b', '#9ca3af'] : ['#e5e7eb'];

    const invoiceStatusData = [{
      values: pieValues,
      labels: pieLabels,
      type: 'pie',
      hole: 0.45,
      marker: { colors: pieColors },
      textinfo: hasSlices ? 'label+percent' : 'label',
      hoverinfo: hasSlices ? 'label+value+percent' : 'label'
    }];

    const invoiceStatusLayout = {
      title: '',
      margin: { t: 20, r: 20, b: 20, l: 20 },
      font: { family: 'Inter, sans-serif' },
      autosize: true,
      showlegend: hasSlices
    };

    const invoiceStatusChartElement = document.getElementById('invoice-status-chart');
    if (invoiceStatusChartElement) {
      window.Plotly.newPlot(invoiceStatusChartElement, invoiceStatusData, invoiceStatusLayout, {
        responsive: true,
        displayModeBar: false
      });
    }

    const handleResize = () => {
      if (window.Plotly) {
        if (revenueChartElement) window.Plotly.Plots.resize(revenueChartElement);
        if (invoiceStatusChartElement) window.Plotly.Plots.resize(invoiceStatusChartElement);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [loading, invoices]);

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <span className="ml-4 text-base font-semibold text-gray-700">Loading Dashboard Operations...</span>
      </div>
    );
  }

  // Real-time calculations
  const totalRevenue = invoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const totalInvoices = invoices.length;
  const activeCustomers = customers.filter(c => c.status === 'active').length || customers.length;
  const pendingPayments = invoices.filter(inv => inv.status !== 'paid').reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const overdueInvoices = invoices.filter(inv => new Date(inv.dueDate) < new Date() && inv.status !== 'paid').length;
  const paidInvoicesCount = invoices.filter(inv => (inv.status || '').toLowerCase() === 'paid').length;

  const generateExecutiveSummaryPdf = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });
    const orgName = user?.organizationName || user?.businessName || 'Demo Store (Your Shop Name)';

    const headerY = generatePdfHeader(doc, {
      title: 'Executive Business Summary',
      subtitle: `Dashboard Overview`,
      organization: orgName
    });

    const tableStartY = generateSummaryCards(doc, headerY + 2, [
      { label: 'Total Revenue', value: formatCurrency(totalRevenue), color: 'indigo' },
      { label: 'Total Invoices', value: totalInvoices, color: 'indigo' },
      { label: 'Active Clients', value: activeCustomers, color: 'emerald' },
      { label: 'Pending Dues', value: formatCurrency(pendingPayments), color: 'amber' }
    ]);

    const tableHead = [['INVOICE ID', 'CUSTOMER', 'DATE', 'STATUS', 'AMOUNT (Rs.)']];
    const tableBody = invoices.slice(0, 10).map(inv => [
      inv.id,
      inv.customer || 'N/A',
      inv.date ? new Date(inv.date).toLocaleDateString('en-IN') : 'N/A',
      (inv.status || 'draft').toUpperCase(),
      formatCurrency(inv.amount).replace('Rs. ', '')
    ]);

    autoTable(doc, {
      head: tableHead,
      body: tableBody,
      ...getTableStyles(tableStartY),
      columnStyles: {
        0: { cellWidth: 28, fontStyle: 'bold' },
        1: { cellWidth: 55 },
        2: { cellWidth: 30 },
        3: { cellWidth: 32, fontStyle: 'bold' },
        4: { cellWidth: 37, halign: 'right', fontStyle: 'bold' }
      },
      didParseCell: function(data) {
        if (data.section === 'body' && data.column.index === 3) {
          const val = data.cell.raw;
          if (val === 'PAID') data.cell.styles.textColor = [16, 185, 129];
          else if (val === 'OVERDUE') data.cell.styles.textColor = [220, 38, 38];
          else data.cell.styles.textColor = [217, 119, 6];
        }
      }
    });

    generatePdfFooter(doc, orgName);
    doc.save('executive-summary.pdf');
    addActivity?.({
      action: 'EXPORT',
      module: 'Reports',
      details: `Exported Executive Business Summary PDF for ${orgName}`
    });
  };

  return (
    <div className="w-full max-w-full min-w-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">Dashboard Overview</h1>
            {user?.organizationName && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200 shadow-2xs">
                <i className={`fas ${user.isDemoSandbox ? 'fa-store text-indigo-600' : 'fa-building text-indigo-600'} mr-1.5`}></i>
                <span>{user.organizationName}</span>
                {user.isDemoSandbox && (
                  <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] rounded font-bold uppercase tracking-wider">
                    Demo
                  </span>
                )}
              </span>
            )}
          </div>
          <p className="text-gray-600 text-xs sm:text-sm">
            Welcome back, <strong>{user?.name || 'User'}</strong>! Real-time operational data for <strong>{user?.organizationName || 'your business'}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={generateExecutiveSummaryPdf}
          className="bg-white border border-gray-300 hover:border-gray-400 text-gray-700 px-4 py-2.5 rounded-xl font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-2 cursor-pointer text-xs sm:text-sm flex-shrink-0"
          title="Download Executive Performance Summary as PDF"
        >
          <i className="fas fa-file-pdf text-red-500"></i>
          <span>Export Summary PDF</span>
        </button>
      </div>

      {/* Sandbox Mode Alert Banner */}
      {user?.isDemoSandbox && (
        <div className="mb-6 p-4 bg-gradient-to-r from-amber-50 via-indigo-50 to-purple-50 border border-amber-200/80 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0 text-lg shadow-2xs">
              <i className="fas fa-store"></i>
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-slate-800 text-sm truncate">
                  {user.organizationName || 'Demo Store (Your Shop Name)'}
                </span>
                <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex-shrink-0">
                  Demo Mode
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 truncate">
                Pre-loaded with sample inventory & invoices. Customize your shop name anytime to see it instantly on invoices!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRenameShop}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 hover:text-indigo-600 rounded-xl text-xs font-semibold shadow-2xs hover:shadow-xs transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap flex-shrink-0"
          >
            <i className="fas fa-edit text-indigo-600"></i>
            <span>Rename Shop</span>
          </button>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8 w-full min-w-0">
        <div className="metric-card bg-white rounded-xl p-5 shadow-xs border border-gray-100 min-w-0">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 truncate">Total Revenue</p>
              <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1 truncate">{formatCurrency(totalRevenue)}</p>
              <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center">
                <i className="fas fa-arrow-up mr-1 text-[10px]"></i>
                <span>{paidInvoicesCount} settled invoices</span>
              </p>
            </div>
            <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-2xs">
              <i className="fas fa-coins text-lg"></i>
            </div>
          </div>
        </div>

        <div className="metric-card bg-white rounded-xl p-5 shadow-xs border border-gray-100 min-w-0">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 truncate">Total Invoices</p>
              <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">{totalInvoices}</p>
              <p className="text-xs text-indigo-600 font-semibold mt-1 flex items-center">
                <i className="fas fa-file-invoice mr-1 text-[10px]"></i>
                <span>Active billings ledger</span>
              </p>
            </div>
            <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-2xs">
              <i className="fas fa-receipt text-lg"></i>
            </div>
          </div>
        </div>

        <div className="metric-card bg-white rounded-xl p-5 shadow-xs border border-gray-100 min-w-0">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 truncate">Active Clients</p>
              <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">{activeCustomers}</p>
              <p className="text-xs text-purple-600 font-semibold mt-1 flex items-center">
                <i className="fas fa-user-check mr-1 text-[10px]"></i>
                <span>Registered customer base</span>
              </p>
            </div>
            <div className="w-11 h-11 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-2xs">
              <i className="fas fa-users text-lg"></i>
            </div>
          </div>
        </div>

        <div className="metric-card bg-white rounded-xl p-5 shadow-xs border border-gray-100 min-w-0">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 truncate">Pending Receivables</p>
              <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1 truncate">{formatCurrency(pendingPayments)}</p>
              <p className={`text-xs font-semibold mt-1 flex items-center ${overdueInvoices > 0 ? 'text-rose-600' : 'text-gray-500'}`}>
                <i className={`fas ${overdueInvoices > 0 ? 'fa-exclamation-triangle' : 'fa-check'} mr-1 text-[10px]`}></i>
                <span>{overdueInvoices > 0 ? `${overdueInvoices} overdue payment(s)` : 'Zero overdue payments'}</span>
              </p>
            </div>
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-2xs ${overdueInvoices > 0 ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>
              <i className="fas fa-clock text-lg"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 w-full min-w-0">
        <div className="bg-white rounded-xl p-6 shadow-xs border border-gray-100 min-w-0 overflow-hidden w-full">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Revenue Performance</h3>
              <p className="text-xs text-gray-500">Monthly billing trends & collection flow</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100">
              6-Month Trend
            </span>
          </div>
          <div id="revenue-chart" className="w-full" style={{ height: '280px', minWidth: 0 }}></div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-xs border border-gray-100 min-w-0 overflow-hidden w-full">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Invoice Status Distribution</h3>
              <p className="text-xs text-gray-500">Breakdown of paid, pending, and overdue bills</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-gray-100 text-gray-700 rounded-lg">
              {totalInvoices} Invoices
            </span>
          </div>
          <div id="invoice-status-chart" className="w-full" style={{ height: '280px', minWidth: 0 }}></div>
        </div>
      </div>

      {/* Recent Activity and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
        <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-xs border border-gray-100 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Recent Operational Activity</h3>
              <p className="text-xs text-gray-500">Live event ledger for {user?.organizationName || 'your organization'}</p>
            </div>
            <Link
              to="/activity-log"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center space-x-1"
            >
              <span>View Full Audit Log</span>
              <i className="fas fa-arrow-right text-[10px]"></i>
            </Link>
          </div>

          {activities && activities.length > 0 ? (
            <div className="space-y-3">
              {activities.slice(0, 5).map((act) => {
                const badge = getActionBadge(act.action);
                const relTime = formatRelativeTime(act.timestamp);
                return (
                  <div key={act.id} className="p-3 bg-gray-50/70 hover:bg-gray-100/80 rounded-xl transition-all border border-gray-100 flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-xs font-bold text-gray-700 flex-shrink-0 mt-0.5 shadow-2xs">
                        {act.user ? act.user.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-gray-900 truncate">{act.user || 'User'}</span>
                          {act.role && (
                            <span className="text-[10px] uppercase font-semibold text-gray-500 bg-gray-200/60 px-1.5 py-0.2 rounded">
                              {act.role.replace('_', ' ')}
                            </span>
                          )}
                          <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg}`}>
                            <i className={`fas ${badge.icon} text-[8px]`}></i>
                            <span>{act.action}</span>
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 truncate">{act.details}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-gray-400 whitespace-nowrap flex-shrink-0">
                      {relTime}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <i className="fas fa-history text-3xl mb-2 text-gray-300"></i>
              <p className="text-sm">No activity recorded yet in this session.</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-6 shadow-xs border border-gray-100 min-w-0">
          <h3 className="text-base font-bold text-gray-900 mb-1">Quick Actions</h3>
          <p className="text-xs text-gray-500 mb-4">Fast shortcuts for daily business workflows</p>
          <div className="space-y-2.5">
            <Link to="/invoices?action=add" className="flex items-center space-x-3 p-3 bg-indigo-50/70 hover:bg-indigo-100/80 rounded-xl transition-colors border border-indigo-100/60 group">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                <i className="fas fa-plus"></i>
              </div>
              <div>
                <span className="font-bold text-xs text-gray-900 block">Create Invoice</span>
                <span className="text-[11px] text-gray-500">Generate GST bill & share PDF</span>
              </div>
            </Link>

            <Link to="/customers?action=add" className="flex items-center space-x-3 p-3 bg-emerald-50/70 hover:bg-emerald-100/80 rounded-xl transition-colors border border-emerald-100/60 group">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                <i className="fas fa-user-plus"></i>
              </div>
              <div>
                <span className="font-bold text-xs text-gray-900 block">Add Customer</span>
                <span className="text-[11px] text-gray-500">Record new client account</span>
              </div>
            </Link>

            <Link to="/inventory?tab=products&action=add" className="flex items-center space-x-3 p-3 bg-purple-50/70 hover:bg-purple-100/80 rounded-xl transition-colors border border-purple-100/60 group">
              <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                <i className="fas fa-box-open"></i>
              </div>
              <div>
                <span className="font-bold text-xs text-gray-900 block">Add Product Item</span>
                <span className="text-[11px] text-gray-500">Update stock inventory & rates</span>
              </div>
            </Link>

            <Link to="/inventory?tab=suppliers&action=add" className="flex items-center space-x-3 p-3 bg-amber-50/70 hover:bg-amber-100/80 rounded-xl transition-colors border border-amber-100/60 group">
              <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                <i className="fas fa-truck"></i>
              </div>
              <div>
                <span className="font-bold text-xs text-gray-900 block">Add Supplier Partner</span>
                <span className="text-[11px] text-gray-500">Register distributor partner</span>
              </div>
            </Link>

            <Link to="/activity-log" className="flex items-center space-x-3 p-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200 group">
              <div className="w-8 h-8 rounded-lg bg-slate-700 text-white flex items-center justify-center text-xs group-hover:scale-105 transition-transform">
                <i className="fas fa-history"></i>
              </div>
              <div>
                <span className="font-bold text-xs text-gray-900 block">Audit Activity Log</span>
                <span className="text-[11px] text-gray-500">Inspect system ledger events</span>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;