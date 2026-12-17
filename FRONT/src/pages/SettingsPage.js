import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { formatCurrency } from '../utils/pdfGenerator';

const SettingsPage = () => {
  const { user } = useAuth();
  const { settings, updateSettings, resetSettings, invoices, customers, products, suppliers, purchaseOrders, receipts } = useData();

  const userRole = user?.role || 'admin';
  // Admin can toggle between views to preview what employees see
  const [activePerspective, setActivePerspective] = useState(userRole);
  
  // Tab state based on effective role
  const [activeTab, setActiveTab] = useState(
    userRole === 'cashier' ? 'cashier_pos' :
    userRole === 'stock_manager' ? 'stock_rules' :
    'admin_org'
  );

  const [formData, setFormData] = useState(settings || {});
  const [saveToast, setSaveToast] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  // If role changes or perspective changes, align default tab
  useEffect(() => {
    if (activePerspective === 'cashier' && activeTab.startsWith('admin')) {
      setActiveTab('cashier_pos');
    } else if (activePerspective === 'stock_manager' && (activeTab.startsWith('admin') || activeTab.startsWith('cashier'))) {
      setActiveTab('stock_rules');
    }
  }, [activePerspective, activeTab]);

  const handleAdminChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      admin: {
        ...(prev.admin || {}),
        [name]: type === 'checkbox' ? checked : value
      }
    }));
  };

  const handleCashierChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      cashier: {
        ...(prev.cashier || {}),
        [name]: type === 'checkbox' ? checked : value
      }
    }));
  };

  const handleStockChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      stockManager: {
        ...(prev.stockManager || {}),
        [name]: type === 'checkbox' ? checked : (type === 'number' ? Number(value) : value)
      }
    }));
  };

  const handleSave = (e) => {
    e?.preventDefault();
    updateSettings(formData);
    setSaveMessage('Settings updated successfully! Changes are now active across your station.');
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 4000);
  };

  const handleResetDefaults = () => {
    if (window.confirm('Restore factory default configuration for your role and organization? Any unsaved edits will be discarded.')) {
      resetSettings();
      setSaveMessage('Factory settings restored successfully.');
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 4000);
    }
  };

  // Synthesize POS Checkout audio chime using Web Audio API
  const playTestChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.08); // A5
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      console.warn('Web Audio test chime failed:', e);
    }
  };

  // Export complete organization database backup
  const handleExportBackup = () => {
    const backupData = {
      exportedAt: new Date().toISOString(),
      organization: user?.organizationName || 'Current Organization',
      organizationId: user?.organizationId || 1,
      exportedBy: `${user?.name} (${user?.role})`,
      settings: formData,
      invoices,
      customers,
      products,
      suppliers,
      purchaseOrders,
      receipts
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vanijyasetu-backup-org${user?.organizationId || 1}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Calculate available tabs based on user role and perspective
  const isSuperAdmin = userRole === 'admin';
  const effectiveRole = isSuperAdmin ? activePerspective : userRole;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-fadeIn">
      {/* Toast Notification */}
      {saveToast && (
        <div className="fixed top-20 right-6 z-[150] bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 border border-emerald-400 animate-slideIn">
          <i className="fas fa-check-circle text-lg"></i>
          <div>
            <div className="font-bold text-xs">Settings Saved</div>
            <div className="text-[11px] text-emerald-100">{saveMessage}</div>
          </div>
        </div>
      )}

      {/* 1. Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">System & Role Settings</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-full">
              {user?.organizationName || 'Live Workspace'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Configure operational parameters, billing preferences, warehouse thresholds & role permissions
          </p>
        </div>

        {/* Global Save & Reset Actions */}
        <div className="flex items-center flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center space-x-1.5 cursor-pointer"
            title="Reset to factory role defaults"
          >
            <i className="fas fa-rotate-left text-gray-400"></i>
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 active:scale-95 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-indigo-100 flex items-center space-x-2 cursor-pointer"
          >
            <i className="fas fa-check"></i>
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* 2. Role Identity & Perspective Switcher Bar */}
      <div className="bg-white rounded-3xl border border-gray-200/80 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-lg text-white font-black shadow-md ${
            effectiveRole === 'admin' ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 shadow-indigo-100' :
            effectiveRole === 'cashier' ? 'bg-gradient-to-tr from-emerald-500 to-teal-600 shadow-emerald-100' :
            'bg-gradient-to-tr from-amber-500 to-orange-600 shadow-amber-100'
          }`}>
            <i className={`fas ${
              effectiveRole === 'admin' ? 'fa-user-shield' :
              effectiveRole === 'cashier' ? 'fa-cash-register' :
              'fa-boxes-packing'
            }`}></i>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-sm text-gray-900">{user?.name}</span>
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                effectiveRole === 'admin' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                effectiveRole === 'cashier' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                {effectiveRole === 'admin' ? 'Administrator' : effectiveRole === 'cashier' ? 'Cashier Station' : 'Stock Manager'}
              </span>
            </div>
            <p className="text-[11px] text-gray-500 font-medium">
              {effectiveRole === 'admin' ? 'Full unrestricted access to corporate identity, tax preferences, staff policies & backups' :
               effectiveRole === 'cashier' ? 'Point-of-sale terminal settings, thermal slip printer layout & cash drawer rules' :
               'Warehouse stock alerts, automated reorder pipeline, barcode generation & audit standards'}
            </p>
          </div>
        </div>

        {/* Admin Perspective Toggle */}
        {isSuperAdmin && (
          <div className="flex items-center space-x-1.5 bg-gray-100 p-1 rounded-2xl text-xs font-bold self-start md:self-auto">
            <span className="px-2 text-[10px] uppercase tracking-wider text-gray-400 font-black">Role View:</span>
            {[
              { id: 'admin', label: 'Admin', icon: 'fa-shield-halved' },
              { id: 'cashier', label: 'Cashier', icon: 'fa-cash-register' },
              { id: 'stock_manager', label: 'Stock Mgr', icon: 'fa-boxes-stacked' }
            ].map(persp => (
              <button
                key={persp.id}
                type="button"
                onClick={() => {
                  setActivePerspective(persp.id);
                  if (persp.id === 'cashier') setActiveTab('cashier_pos');
                  else if (persp.id === 'stock_manager') setActiveTab('stock_rules');
                  else setActiveTab('admin_org');
                }}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center space-x-1 ${
                  activePerspective === persp.id
                    ? 'bg-white text-indigo-700 shadow-2xs font-extrabold'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <i className={`fas ${persp.icon} text-[10px]`}></i>
                <span>{persp.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Role-Based Settings Navigation Tabs */}
      <div className="bg-white rounded-3xl border border-gray-200/80 p-2 shadow-xs flex items-center flex-wrap gap-2">
        {/* Tab 1: Organization & Business (Admin only) */}
        {(effectiveRole === 'admin') && (
          <button
            type="button"
            onClick={() => setActiveTab('admin_org')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'admin_org'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <i className="fas fa-building text-xs"></i>
            <span>Organization & Tax</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full font-black bg-indigo-500/20 text-indigo-300">
              Admin
            </span>
          </button>
        )}

        {/* Tab 2: POS & Billing Counter (Cashier & Admin) */}
        {(effectiveRole === 'admin' || effectiveRole === 'cashier') && (
          <button
            type="button"
            onClick={() => setActiveTab('cashier_pos')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'cashier_pos'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <i className="fas fa-cash-register text-xs"></i>
            <span>POS Counter & Terminal</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full font-black bg-emerald-500/20 text-emerald-300">
              Cashier
            </span>
          </button>
        )}

        {/* Tab 3: Warehouse & Inventory Rules (Stock Manager & Admin) */}
        {(effectiveRole === 'admin' || effectiveRole === 'stock_manager') && (
          <button
            type="button"
            onClick={() => setActiveTab('stock_rules')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'stock_rules'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <i className="fas fa-boxes-stacked text-xs"></i>
            <span>Warehouse & Stock Rules</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full font-black bg-amber-500/20 text-amber-300">
              Stock Mgr
            </span>
          </button>
        )}

        {/* Tab 4: Security, Limits & Backup (Admin only) */}
        {(effectiveRole === 'admin') && (
          <button
            type="button"
            onClick={() => setActiveTab('admin_security')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center space-x-2 transition-all cursor-pointer ${
              activeTab === 'admin_security'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <i className="fas fa-shield-alt text-xs"></i>
            <span>Policies, Security & Backup</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full font-black bg-indigo-500/20 text-indigo-300">
              Admin
            </span>
          </button>
        )}
      </div>

      {/* ========================================================= */}
      {/* TAB 1: ADMIN - ORGANIZATION & TAX PREFERENCES */}
      {/* ========================================================= */}
      {activeTab === 'admin_org' && effectiveRole === 'admin' && (
        <div className="space-y-6">
          {/* Business Profile */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm font-black">
                <i className="fas fa-building-circle-check"></i>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">Corporate Identity & Legal Entity</h3>
                <p className="text-[11px] text-gray-400">Registered business details printed on customer invoices</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Trading Business Name *</label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.admin?.companyName || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Legal Registered Entity *</label>
                <input
                  type="text"
                  name="legalTradingName"
                  value={formData.admin?.legalTradingName || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">GSTIN Tax Registration *</label>
                <input
                  type="text"
                  name="gstin"
                  maxLength={15}
                  value={formData.admin?.gstin || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 uppercase focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Official Billing Email *</label>
                <input
                  type="email"
                  name="contactEmail"
                  value={formData.admin?.contactEmail || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Support Contact Phone *</label>
                <input
                  type="text"
                  name="contactPhone"
                  value={formData.admin?.contactPhone || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">State & Jurisdictional Code</label>
                <input
                  type="text"
                  name="state"
                  value={formData.admin?.state || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2 lg:col-span-3">
                <label className="block text-xs font-bold text-gray-700 mb-1">Registered Billing Address *</label>
                <textarea
                  rows={2}
                  name="billingAddress"
                  value={formData.admin?.billingAddress || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Invoice & Banking Settlement */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-sm font-black">
                <i className="fas fa-file-invoice-dollar"></i>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">Invoice Series & Bank Settlement Details</h3>
                <p className="text-[11px] text-gray-400">Printed on formal B2B and retail invoices for customer bank transfers / UPI</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Invoice Number Prefix *</label>
                <input
                  type="text"
                  name="invoicePrefix"
                  value={formData.admin?.invoicePrefix || ''}
                  onChange={handleAdminChange}
                  placeholder="e.g. INV-FM-"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Default GST Rate</label>
                <select
                  name="defaultGstRate"
                  value={formData.admin?.defaultGstRate || 18}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                >
                  <option value="0">0% (Nil / Exempt)</option>
                  <option value="5">5% GST</option>
                  <option value="12">12% GST</option>
                  <option value="18">18% GST (Standard)</option>
                  <option value="28">28% GST (Luxury)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  name="bankName"
                  value={formData.admin?.bankName || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Bank Account Number</label>
                <input
                  type="text"
                  name="bankAccountNumber"
                  value={formData.admin?.bankAccountNumber || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Bank IFSC Code</label>
                <input
                  type="text"
                  name="bankIfsc"
                  value={formData.admin?.bankIfsc || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 uppercase focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Corporate UPI VPA ID</label>
                <input
                  type="text"
                  name="upiId"
                  value={formData.admin?.upiId || ''}
                  onChange={handleAdminChange}
                  placeholder="business@upi"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-indigo-700 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Default Payment Terms</label>
                <select
                  name="defaultPaymentTerms"
                  value={formData.admin?.defaultPaymentTerms || 'net15'}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                >
                  <option value="immediate">Due upon receipt (Immediate)</option>
                  <option value="net15">Net 15 Days</option>
                  <option value="net30">Net 30 Days</option>
                  <option value="net60">Net 60 Days</option>
                </select>
              </div>

              <div className="md:col-span-2 lg:col-span-4">
                <label className="block text-xs font-bold text-gray-700 mb-1">Standard Terms & Conditions Clause</label>
                <textarea
                  rows={3}
                  name="invoiceTermsAndConditions"
                  value={formData.admin?.invoiceTermsAndConditions || ''}
                  onChange={handleAdminChange}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: CASHIER - POS & COUNTER TERMINAL PREFERENCES */}
      {/* ========================================================= */}
      {activeTab === 'cashier_pos' && (effectiveRole === 'admin' || effectiveRole === 'cashier') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Counter Billing Experience */}
            <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm font-black">
                  <i className="fas fa-desktop"></i>
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-gray-900">Billing Counter & POS Automation</h3>
                  <p className="text-[11px] text-gray-400">Streamline transaction flow for cashiers at the checkout desk</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Default Checkout Payment Method</label>
                  <select
                    name="defaultPaymentMethod"
                    value={formData.cashier?.defaultPaymentMethod || 'cash'}
                    onChange={handleCashierChange}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="cash">Cash (Standard Retail)</option>
                    <option value="upi">UPI QR (Instant Digital)</option>
                    <option value="card">Card / Terminal Swipe</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Opening Cash Float Amount (₹)</label>
                  <input
                    type="number"
                    name="openingCashFloat"
                    value={formData.cashier?.openingCashFloat || 2000}
                    onChange={handleCashierChange}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Cash Drawer Safe Drop Warning (₹)</label>
                  <input
                    type="number"
                    name="cashDrawerAlertThreshold"
                    value={formData.cashier?.cashDrawerAlertThreshold || 25000}
                    onChange={handleCashierChange}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">Alerts cashier to deposit excess cash into store safe</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Thermal Receipt Width</label>
                  <select
                    name="receiptPaperWidth"
                    value={formData.cashier?.receiptPaperWidth || '80mm'}
                    onChange={handleCashierChange}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="80mm">80mm Thermal Paper (Standard)</option>
                    <option value="58mm">58mm Compact Thermal Roll</option>
                    <option value="standard">Standard A4 Sheet Format</option>
                  </select>
                </div>
              </div>

              {/* Toggles */}
              <div className="pt-3 border-t border-gray-100 space-y-3">
                <label className="flex items-center justify-between p-3 bg-gray-50/80 hover:bg-gray-50 rounded-2xl border border-gray-100 cursor-pointer">
                  <div className="pr-4">
                    <span className="text-xs font-bold text-gray-900 block">Sound Effects on Barcode Scan & Checkout</span>
                    <span className="text-[11px] text-gray-500">Play an audible chime when items are scanned or payments succeed</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={playTestChime}
                      className="px-2 py-1 bg-white hover:bg-gray-100 border border-gray-200 text-gray-600 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                      title="Test Audio Chime"
                    >
                      <i className="fas fa-volume-high mr-1 text-indigo-500"></i>Test Chime
                    </button>
                    <input
                      type="checkbox"
                      name="soundEffectsEnabled"
                      checked={formData.cashier?.soundEffectsEnabled ?? true}
                      onChange={handleCashierChange}
                      className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                    />
                  </div>
                </label>

                <label className="flex items-center justify-between p-3 bg-gray-50/80 hover:bg-gray-50 rounded-2xl border border-gray-100 cursor-pointer">
                  <div className="pr-4">
                    <span className="text-xs font-bold text-gray-900 block">Auto-Round Off Grand Total</span>
                    <span className="text-[11px] text-gray-500">Automatically round billing totals to the nearest integer Rupee</span>
                  </div>
                  <input
                    type="checkbox"
                    name="autoRoundTotal"
                    checked={formData.cashier?.autoRoundTotal ?? true}
                    onChange={handleCashierChange}
                    className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 bg-gray-50/80 hover:bg-gray-50 rounded-2xl border border-gray-100 cursor-pointer">
                  <div className="pr-4">
                    <span className="text-xs font-bold text-gray-900 block">Fast Barcode Instant Add</span>
                    <span className="text-[11px] text-gray-500">Auto-add product to cart immediately when barcode scanner returns an exact match</span>
                  </div>
                  <input
                    type="checkbox"
                    name="fastBarcodeMode"
                    checked={formData.cashier?.fastBarcodeMode ?? true}
                    onChange={handleCashierChange}
                    className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 bg-gray-50/80 hover:bg-gray-50 rounded-2xl border border-gray-100 cursor-pointer">
                  <div className="pr-4">
                    <span className="text-xs font-bold text-gray-900 block">Auto-Print Receipt Upon Checkout</span>
                    <span className="text-[11px] text-gray-500">Trigger thermal print dialog immediately after sale completion</span>
                  </div>
                  <input
                    type="checkbox"
                    name="autoPrintReceiptOnCheckout"
                    checked={formData.cashier?.autoPrintReceiptOnCheckout ?? true}
                    onChange={handleCashierChange}
                    className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Custom Receipt Slip Header & Footer Text */}
            <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-sm font-black">
                  <i className="fas fa-receipt"></i>
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-gray-900">Thermal Receipt Header & Footer Customization</h3>
                  <p className="text-[11px] text-gray-400">Marketing messages, return policy & gratitude note on thermal slips</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Receipt Header Tagline</label>
                  <input
                    type="text"
                    name="receiptHeaderTagline"
                    value={formData.cashier?.receiptHeaderTagline || ''}
                    onChange={handleCashierChange}
                    placeholder="Retail Tax Invoice • Cash Counter Slip"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Receipt Footer Note / Return Policy</label>
                  <textarea
                    rows={2}
                    name="receiptFooterMessage"
                    value={formData.cashier?.receiptFooterMessage || ''}
                    onChange={handleCashierChange}
                    placeholder="Thank you for shopping with us! Please visit again."
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <label className="flex items-center space-x-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      name="printGstinOnReceipt"
                      checked={formData.cashier?.printGstinOnReceipt ?? true}
                      onChange={handleCashierChange}
                      className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>Print Business GSTIN</span>
                  </label>

                  <label className="flex items-center space-x-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      name="printCashierNameOnReceipt"
                      checked={formData.cashier?.printCashierNameOnReceipt ?? true}
                      onChange={handleCashierChange}
                      className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>Print Cashier Staff Name</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Live Thermal Receipt Simulator */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs">
              <div className="flex items-center space-x-2 mb-3">
                <i className="fas fa-print text-indigo-500 text-xs"></i>
                <h4 className="font-extrabold text-xs uppercase tracking-wider text-gray-700">Live Slip Preview</h4>
              </div>

              {/* Thermal Paper Simulation */}
              <div className="bg-amber-50/40 p-4 rounded-2xl border border-dashed border-gray-300 font-mono text-[11px] text-gray-800 shadow-inner space-y-2">
                <div className="text-center pb-2 border-b border-dashed border-gray-400">
                  <div className="font-black text-sm uppercase">{formData.admin?.companyName || user?.organizationName || 'STORE NAME'}</div>
                  <div className="text-[10px] text-gray-500">{formData.cashier?.receiptHeaderTagline || 'Retail Tax Invoice'}</div>
                  {formData.cashier?.printGstinOnReceipt && (
                    <div className="text-[9px] text-gray-500">GSTIN: {formData.admin?.gstin || '27AABCF1234F1Z1'}</div>
                  )}
                </div>

                <div className="flex justify-between text-[10px] text-gray-500">
                  <span>Date: {new Date().toLocaleDateString('en-IN')}</span>
                  <span>Slip: #POS-10492</span>
                </div>
                {formData.cashier?.printCashierNameOnReceipt && (
                  <div className="text-[10px] text-gray-500">Cashier: {user?.name || 'Operator'}</div>
                )}

                <div className="py-2 border-y border-dashed border-gray-300 space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>1x Fortune Sunlite Oil</span>
                    <span>₹145.00</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>2x Amul Salted Butter</span>
                    <span>₹550.00</span>
                  </div>
                </div>

                <div className="pt-1 space-y-1 font-bold">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹695.00</span>
                  </div>
                  <div className="flex justify-between text-indigo-700">
                    <span>CGST/SGST Included</span>
                    <span>₹62.55</span>
                  </div>
                  <div className="flex justify-between text-sm font-black pt-1 border-t border-gray-400">
                    <span>TOTAL PAID</span>
                    <span>₹695.00</span>
                  </div>
                </div>

                <div className="text-center pt-3 border-t border-dashed border-gray-400 text-[10px] text-gray-600 italic">
                  {formData.cashier?.receiptFooterMessage || 'Thank you for shopping with us! Please visit again.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: STOCK MANAGER - WAREHOUSE & INVENTORY RULES */}
      {/* ========================================================= */}
      {activeTab === 'stock_rules' && (effectiveRole === 'admin' || effectiveRole === 'stock_manager') && (
        <div className="space-y-6">
          {/* Warehouse Thresholds */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-sm font-black">
                <i className="fas fa-triangle-exclamation"></i>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">Inventory Health & Low-Stock Trigger Rules</h3>
                <p className="text-[11px] text-gray-400">Set stock safety levels, reorder buffers and prevention policies</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Global Default Reorder Alert (Units)</label>
                <input
                  type="number"
                  min="1"
                  name="globalReorderThreshold"
                  value={formData.stockManager?.globalReorderThreshold || 10}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Applied when product has no custom alert setting</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Critical Depletion Level (Units)</label>
                <input
                  type="number"
                  min="0"
                  name="criticalLowStockWarning"
                  value={formData.stockManager?.criticalLowStockWarning || 5}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-rose-600 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Triggers high-priority visual alert on dashboard</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Stock Audit Cycle Period (Days)</label>
                <input
                  type="number"
                  min="7"
                  name="stockAuditCycleDays"
                  value={formData.stockManager?.stockAuditCycleDays || 30}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Physical warehouse stock count verification frequency</span>
              </div>
            </div>

            {/* Toggles */}
            <div className="pt-3 border-t border-gray-100 space-y-3">
              <label className="flex items-center justify-between p-3 bg-gray-50/80 hover:bg-gray-50 rounded-2xl border border-gray-100 cursor-pointer">
                <div className="pr-4">
                  <span className="text-xs font-bold text-gray-900 block">Strict Negative Stock Prevention</span>
                  <span className="text-[11px] text-gray-500">Block billing cashiers and inventory deductions from dropping below 0 units</span>
                </div>
                <input
                  type="checkbox"
                  name="preventNegativeInventory"
                  checked={formData.stockManager?.preventNegativeInventory ?? true}
                  onChange={handleStockChange}
                  className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-gray-50/80 hover:bg-gray-50 rounded-2xl border border-gray-100 cursor-pointer">
                <div className="pr-4">
                  <span className="text-xs font-bold text-gray-900 block">Require Reason Notes for Stock Audits</span>
                  <span className="text-[11px] text-gray-500">Mandate staff to submit adjustment rationale (e.g. damaged, expired, found)</span>
                </div>
                <input
                  type="checkbox"
                  name="requireReasonForAdjustment"
                  checked={formData.stockManager?.requireReasonForAdjustment ?? true}
                  onChange={handleStockChange}
                  className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Replenishment & Purchase Orders Pipeline */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-sm font-black">
                <i className="fas fa-truck-ramp-box"></i>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">Purchase Order Replenishment & Supplier Pipeline</h3>
                <p className="text-[11px] text-gray-400">Configure default PO generation multipliers, lead times and notes</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Default Supplier Delivery Lead Days</label>
                <input
                  type="number"
                  min="1"
                  name="defaultPoLeadDays"
                  value={formData.stockManager?.defaultPoLeadDays || 7}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Reorder Quantity Multiplier</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  name="reorderQuantityMultiplier"
                  value={formData.stockManager?.reorderQuantityMultiplier || 3}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Suggests reorder batch size = {formData.stockManager?.reorderQuantityMultiplier || 3}x reorder level</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Quick Count Delta Button Step</label>
                <input
                  type="number"
                  min="1"
                  name="quickDeltaSteps"
                  value={formData.stockManager?.quickDeltaSteps || 5}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Configures inline (+5 / -1) product row quick adjuster</span>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-gray-700 mb-1">Standard PO Notes Template</label>
                <input
                  type="text"
                  name="defaultPoNotes"
                  value={formData.stockManager?.defaultPoNotes || ''}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Barcode & Catalog Standards */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm font-black">
                <i className="fas fa-barcode"></i>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">SKU Formats & Barcode Automation</h3>
                <p className="text-[11px] text-gray-400">Establish product catalog identification standards</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">SKU Auto-Generation Prefix</label>
                <input
                  type="text"
                  name="skuPrefix"
                  value={formData.stockManager?.skuPrefix || 'PRD-'}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 uppercase focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Barcode Standard Format</label>
                <select
                  name="barcodeStandard"
                  value={formData.stockManager?.barcodeStandard || 'EAN-13'}
                  onChange={handleStockChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none"
                >
                  <option value="EAN-13">EAN-13 (Standard Retail Barcode)</option>
                  <option value="CODE-128">Code 128 (Alphanumeric Logistics)</option>
                </select>
              </div>

              <div className="flex items-center pt-5">
                <label className="flex items-center space-x-2 text-xs font-bold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    name="autoGenerateBarcodeOnNewProduct"
                    checked={formData.stockManager?.autoGenerateBarcodeOnNewProduct ?? true}
                    onChange={handleStockChange}
                    className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>Auto-generate barcode for new SKUs</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: ADMIN - ROLE POLICIES, SECURITY & BACKUP */}
      {/* ========================================================= */}
      {activeTab === 'admin_security' && effectiveRole === 'admin' && (
        <div className="space-y-6">
          {/* Operational Boundaries for Staff */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm font-black">
                <i className="fas fa-user-lock"></i>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">Role Boundaries & Staff Operational Limits</h3>
                <p className="text-[11px] text-gray-400">Enforce caps and security guardrails for cashiers and warehouse teams</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900">Allow Cashier Manual Discount</span>
                  <input
                    type="checkbox"
                    name="allowCashierManualDiscount"
                    checked={formData.admin?.allowCashierManualDiscount ?? true}
                    onChange={handleAdminChange}
                    className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Max Cashier Discount Without Admin Override (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    name="maxCashierDiscountPercent"
                    value={formData.admin?.maxCashierDiscountPercent || 10}
                    onChange={handleAdminChange}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900">Allow Stock Manager Negative Stock Override</span>
                  <input
                    type="checkbox"
                    name="allowStockManagerNegativeStock"
                    checked={formData.admin?.allowStockManagerNegativeStock ?? false}
                    onChange={handleAdminChange}
                    className="w-4 h-4 text-indigo-600 rounded-md focus:ring-indigo-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Session Inactivity Lock (Minutes)</label>
                  <input
                    type="number"
                    min="15"
                    max="480"
                    name="sessionTimeoutMinutes"
                    value={formData.admin?.sessionTimeoutMinutes || 60}
                    onChange={handleAdminChange}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Backup, Export & Factory Reset */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm font-black">
                <i className="fas fa-database"></i>
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-gray-900">Database Backup & Tenant Recovery</h3>
                <p className="text-[11px] text-gray-400">Download snapshot archives of all invoices, products, and configurations</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between p-4 bg-slate-50 border border-slate-200/80 rounded-2xl gap-3">
              <div>
                <span className="text-xs font-extrabold text-gray-900 block">Export Tenant Data Snapshot</span>
                <span className="text-[11px] text-gray-500">
                  Includes {invoices.length} Invoices, {products.length} Products, {customers.length} Customers, and {suppliers.length} Supplier Partners
                </span>
              </div>
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-100 flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <i className="fas fa-download"></i>
                <span>Download JSON Backup</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
