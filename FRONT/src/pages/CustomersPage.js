import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import CustomerForm from '../components/CustomerForm';
import CustomerDetails from '../components/CustomerDetails';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generatePdfHeader, generatePdfFooter, getTableStyles, formatCurrency, generateSummaryCards } from '../utils/pdfGenerator';

const CustomersPage = () => {
  const { customers = [], addCustomer, updateCustomer, deleteCustomer, addActivity } = useData();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'active' | 'inactive' | 'has_dues'
  const [sortBy, setSortBy] = useState('name_asc'); // 'name_asc' | 'dues_desc' | 'spent_desc' | 'recent'
  const [layoutMode, setLayoutMode] = useState('grid'); // 'grid' | 'table'

  // Payment / Due settlement state
  const [paymentModalCustomer, setPaymentModalCustomer] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash'); // 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque'
  const [paymentNote, setPaymentNote] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const [searchParams] = useSearchParams();

  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'add') {
      openNewForm();
    }
  }, [searchParams]);

  // Financial calculations
  const totalOutstandingAll = customers.reduce((sum, c) => sum + (Number(c.outstandingBalance || c.balance || 0)), 0);
  const totalSpentAll = customers.reduce((sum, c) => sum + (Number(c.totalSpent || 0)), 0);
  const activeCount = customers.filter(c => c.status === 'active').length;

  // Search & Filter
  const filteredCustomers = customers.filter(customer => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch = !term || (
      (customer?.name && customer.name.toLowerCase().includes(term)) ||
      (customer?.email && customer.email.toLowerCase().includes(term)) ||
      (customer?.phone && customer.phone.includes(term)) ||
      (customer?.gstin && customer.gstin.toLowerCase().includes(term)) ||
      (customer?.address && customer.address.toLowerCase().includes(term))
    );

    if (!matchesSearch) return false;

    if (filterType === 'active') return customer.status === 'active';
    if (filterType === 'inactive') return customer.status === 'inactive';
    if (filterType === 'has_dues') return Number(customer.outstandingBalance || customer.balance || 0) > 0;
    return true;
  }).sort((a, b) => {
    if (sortBy === 'name_asc') {
      return (a.name || '').localeCompare(b.name || '');
    }
    if (sortBy === 'dues_desc') {
      return Number(b.outstandingBalance || b.balance || 0) - Number(a.outstandingBalance || a.balance || 0);
    }
    if (sortBy === 'spent_desc') {
      return Number(b.totalSpent || 0) - Number(a.totalSpent || 0);
    }
    if (sortBy === 'recent') {
      return Number(b.id || 0) - Number(a.id || 0);
    }
    return 0;
  });

  const handleAddCustomer = (customerData) => {
    addCustomer(customerData);
    setShowForm(false);
    addActivity?.({
      action: 'CREATE',
      module: 'Customer',
      details: `Registered new client: ${customerData.name}`
    });
  };

  const handleUpdateCustomer = (customerData) => {
    updateCustomer(customerData.id, customerData);
    setShowForm(false);
    setSelectedCustomer(null);
    setViewingCustomer(null);
    addActivity?.({
      action: 'UPDATE',
      module: 'Customer',
      details: `Updated details for client: ${customerData.name}`
    });
  };

  const handleDeleteCustomer = (customerId, customerName) => {
    if (window.confirm(`Are you sure you want to permanently delete "${customerName || 'this customer'}"?`)) {
      deleteCustomer(customerId);
      addActivity?.({
        action: 'DELETE',
        module: 'Customer',
        details: `Deleted customer record: ${customerName || customerId}`
      });
    }
  };

  const generateCustomerReport = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });
    const orgName = user?.organizationName || 'INVO Commercial Enterprise';

    const headerY = generatePdfHeader(doc, {
      title: 'Customer Directory & Accounts Report',
      subtitle: `Total Clients: ${filteredCustomers.length}`,
      organization: orgName
    });

    const totalOutstanding = filteredCustomers.reduce((sum, c) => sum + (Number(c.outstandingBalance || c.balance || 0)), 0);
    const totalSpent = filteredCustomers.reduce((sum, c) => sum + (Number(c.totalSpent || 0)), 0);

    const tableStartY = generateSummaryCards(doc, headerY + 2, [
      { label: 'Total Clients', value: filteredCustomers.length, color: 'indigo' },
      { label: 'Active Clients', value: filteredCustomers.filter(c => c.status === 'active').length, color: 'emerald' },
      { label: 'Receivables Due', value: formatCurrency(totalOutstanding), color: 'amber' },
      { label: 'Total Sales', value: formatCurrency(totalSpent), color: 'indigo' }
    ]);

    const tableColumn = ["ID", "Customer Name", "Phone", "Email", "Status", "Total Spent (Rs.)"];
    const tableRows = filteredCustomers.map((c, idx) => [
      c.id || idx + 1,
      c.name || 'N/A',
      c.phone || 'N/A',
      c.email || 'N/A',
      (c.status || 'active').toUpperCase(),
      formatCurrency(c.totalSpent || 0).replace('Rs. ', '')
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      ...getTableStyles(tableStartY),
      columnStyles: {
        0: { cellWidth: 14, halign: 'center' },
        1: { cellWidth: 46, fontStyle: 'bold' },
        2: { cellWidth: 30 },
        3: { cellWidth: 44 },
        4: { cellWidth: 22, fontStyle: 'bold' },
        5: { cellWidth: 26, halign: 'right', fontStyle: 'bold' }
      },
      didParseCell: function (data) {
        if (data.section === 'body' && data.column.index === 4) {
          data.cell.styles.textColor = data.cell.raw === 'ACTIVE' ? [16, 185, 129] : [220, 38, 38];
        }
      }
    });

    generatePdfFooter(doc, orgName);
    doc.save('customer-accounts-directory.pdf');

    addActivity?.({
      action: 'EXPORT',
      module: 'Customer',
      details: `Exported customer directory report PDF (${filteredCustomers.length} clients)`
    });
  };

  const openEditForm = (customer) => {
    setSelectedCustomer(customer);
    setViewingCustomer(null);
    setShowForm(true);
  };
  
  const openDetailsModal = (customer) => {
    setViewingCustomer(customer);
    setShowForm(false);
  };

  const openNewForm = () => {
    setSelectedCustomer(null); 
    setShowForm(true);
  };

  const openPaymentModal = (customer) => {
    const due = Number(customer?.outstandingBalance || customer?.balance || 0);
    setPaymentModalCustomer(customer);
    setPaymentAmount(due > 0 ? String(due) : '');
    setPaymentMethod('Cash');
    setPaymentNote(`Due clearance for ${customer.name}`);
  };

  const closePaymentModal = () => {
    setPaymentModalCustomer(null);
    setPaymentAmount('');
    setPaymentNote('');
    setIsSubmittingPayment(false);
  };

  const handleConfirmPaymentSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!paymentModalCustomer) return;

    const currentDue = Number(paymentModalCustomer.outstandingBalance || paymentModalCustomer.balance || 0);
    const paying = Math.max(0, parseFloat(paymentAmount) || 0);

    if (paying <= 0) {
      alert('Please enter a valid payment amount greater than 0.');
      return;
    }

    setIsSubmittingPayment(true);
    try {
      const remainingDue = Math.max(0, currentDue - paying);
      const newTotalSpent = Number(paymentModalCustomer.totalSpent || 0) + paying;

      const updatedCustomerData = {
        ...paymentModalCustomer,
        outstandingBalance: remainingDue,
        balance: remainingDue,
        totalSpent: newTotalSpent
      };

      const resolved = await updateCustomer(paymentModalCustomer.id, updatedCustomerData);

      // Keep details modal synced if open
      if (viewingCustomer && viewingCustomer.id === paymentModalCustomer.id) {
        setViewingCustomer(resolved || updatedCustomerData);
      }

      addActivity?.({
        action: 'PAYMENT',
        module: 'Customer',
        details: `Recorded ₹${paying.toLocaleString('en-IN')} payment from ${paymentModalCustomer.name} (${paymentMethod}). Remaining balance: ₹${remainingDue.toLocaleString('en-IN')}`
      });

      closePaymentModal();
    } catch (err) {
      console.error('Failed to record payment:', err);
      alert('Error recording payment: ' + (err.message || 'Unknown error'));
      setIsSubmittingPayment(false);
    }
  };

  const handleShareWhatsApp = (customer) => {
    const rawPhone = (customer.phone || '').replace(/\D/g, '');
    const balance = Number(customer.outstandingBalance || customer.balance || 0);
    const org = user?.organizationName || 'Our Business';

    const message = 
`🧾 *Account Statement from ${org}*
--------------------------------
Hello *${customer.name}*,
Your account is in good standing with our commercial desk.
Current Outstanding Balance: *${formatCurrency(balance)}*
Credit Terms: *${customer.paymentTerms || 'Net 30 Days'}*

Thank you for your business! 🙏`;

    const encoded = encodeURIComponent(message);
    const url = rawPhone.length >= 10 ? `https://wa.me/91${rawPhone.slice(-10)}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  const getInitials = (name) => {
    if (!name) return 'C';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const getAvatarGradient = (name = '') => {
    const gradients = [
      'from-indigo-500 to-purple-600',
      'from-blue-500 to-cyan-600',
      'from-emerald-500 to-teal-600',
      'from-amber-500 to-orange-600',
      'from-rose-500 to-pink-600',
      'from-violet-500 to-indigo-600'
    ];
    const charCode = name.charCodeAt(0) || 0;
    return gradients[charCode % gradients.length];
  };

  return (
    <div className="w-full max-w-full min-w-0 pb-16">
      {/* 1. Modern Page Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
              {user?.organizationName || 'INVO'}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500 font-semibold">Client Directory & CRM</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Customer Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Monitor client profiles, manage receivables, track credit limits, and dispatch instant statements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={generateCustomerReport}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 rounded-xl text-xs font-bold transition-all shadow-2xs hover:shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
            title="Download Customer Accounts Directory PDF"
          >
            <i className="fas fa-file-pdf text-red-500"></i>
            <span>Export Directory</span>
          </button>

          {user && user.role !== 'employee' && (
            <button
              type="button"
              onClick={openNewForm}
              className="flex-1 sm:flex-none px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 hover:shadow-indigo-200 flex items-center justify-center space-x-2 cursor-pointer"
            >
              <i className="fas fa-plus"></i>
              <span>Add New Customer</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Modern KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Clients</span>
            <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs">
              <i className="fas fa-users"></i>
            </span>
          </div>
          <div className="text-2xl font-black text-gray-900">{customers.length}</div>
          <span className="text-[11px] font-semibold text-indigo-600 mt-1 block">
            Registered accounts
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Active Status</span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs">
              <i className="fas fa-check-circle"></i>
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-600">{activeCount}</div>
          <span className="text-[11px] font-semibold text-emerald-700 mt-1 block">
            {customers.length > 0 ? `${Math.round((activeCount / customers.length) * 100)}% verified active` : '100% active'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Receivables Due</span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xs">
              <i className="fas fa-coins"></i>
            </span>
          </div>
          <div className="text-2xl font-black text-amber-700">{formatCurrency(totalOutstandingAll)}</div>
          <span className="text-[11px] font-semibold text-amber-600 mt-1 block">
            {totalOutstandingAll > 0 ? 'Pending collections' : 'Zero dues outstanding'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Lifetime Sales</span>
            <span className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-xs">
              <i className="fas fa-chart-line"></i>
            </span>
          </div>
          <div className="text-2xl font-black text-gray-900">{formatCurrency(totalSpentAll)}</div>
          <span className="text-[11px] font-semibold text-purple-600 mt-1 block">
            Total sales generated
          </span>
        </div>
      </div>

      {/* 3. Control & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-xs mb-6 flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by client name, mobile, email, GSTIN..."
            className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
            >
              <i className="fas fa-times-circle"></i>
            </button>
          )}
        </div>

        {/* Filters & Layout Switcher */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
          {/* Status Pills */}
          <div className="flex items-center bg-gray-100 p-1 rounded-xl text-xs font-bold">
            {[
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'has_dues', label: 'With Dues' },
              { id: 'inactive', label: 'Inactive' }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filterType === f.id
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Sort Selector */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:border-indigo-600 focus:outline-none"
          >
            <option value="name_asc">Sort: Name (A-Z)</option>
            <option value="dues_desc">Sort: Highest Dues</option>
            <option value="spent_desc">Sort: Highest Spent</option>
            <option value="recent">Sort: Recently Added</option>
          </select>

          {/* Layout Mode Toggle */}
          <div className="flex items-center bg-gray-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              className={`p-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                layoutMode === 'grid' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-gray-400 hover:text-gray-700'
              }`}
              title="Cards Grid View"
            >
              <i className="fas fa-th-large"></i>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              className={`p-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                layoutMode === 'table' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-gray-400 hover:text-gray-700'
              }`}
              title="Dense Table View"
            >
              <i className="fas fa-list"></i>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Customer Directory (Grid View) */}
      {layoutMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCustomers.map(customer => {
            const balance = Number(customer.outstandingBalance || customer.balance || 0);

            return (
              <div
                key={customer.id}
                className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs hover:shadow-xl hover:border-indigo-200 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top Header Card */}
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-3 min-w-0 pr-2">
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${getAvatarGradient(customer.name)} text-white font-black text-sm flex items-center justify-center shadow-md shadow-indigo-100 flex-shrink-0`}>
                        {getInitials(customer.name)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-gray-900 truncate" title={customer.name}>
                          {customer.name}
                        </h3>
                        <div className="flex items-center space-x-1.5 text-[10px] text-gray-400 font-bold mt-0.5">
                          <span>#{customer.id || 'CUST'}</span>
                          <span>•</span>
                          <span className="truncate">{customer.paymentTerms || 'Net 30'}</span>
                        </div>
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full flex-shrink-0 ${
                      customer.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {customer.status || 'Active'}
                    </span>
                  </div>

                  {/* GSTIN Badge */}
                  {customer.gstin && (
                    <div className="mb-3">
                      <span className="text-[10px] font-mono font-bold text-gray-600 bg-gray-50 border border-gray-200/80 px-2 py-0.5 rounded-md inline-flex items-center">
                        <i className="fas fa-stamp text-[9px] mr-1 text-indigo-500"></i>
                        {customer.gstin}
                      </span>
                    </div>
                  )}

                  {/* Contact Strip */}
                  <div className="space-y-1.5 text-xs text-gray-600 mb-4 bg-gray-50/70 p-3 rounded-2xl border border-gray-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 truncate">
                        <i className="fas fa-phone-alt text-[10px] text-indigo-500 w-3"></i>
                        <span className="font-semibold">{customer.phone || 'No phone'}</span>
                      </div>
                      {customer.phone && (
                        <button
                          type="button"
                          onClick={() => handleShareWhatsApp(customer)}
                          className="text-emerald-600 hover:text-emerald-700 text-xs cursor-pointer p-0.5"
                          title="Message via WhatsApp"
                        >
                          <i className="fab fa-whatsapp text-sm"></i>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 truncate">
                      <i className="fas fa-envelope text-[10px] text-indigo-500 w-3"></i>
                      <span className="truncate">{customer.email || 'No email registered'}</span>
                    </div>

                    <div className="flex items-start space-x-2">
                      <i className="fas fa-map-marker-alt text-[10px] text-indigo-500 w-3 mt-0.5"></i>
                      <span className="text-gray-500 line-clamp-1 text-[11px]">{customer.address || 'Standard Market Area'}</span>
                    </div>
                  </div>

                  {/* Financial Balance Summary */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className={`p-2.5 rounded-xl border flex flex-col justify-between ${
                      balance > 0 ? 'bg-amber-50/70 border-amber-200 text-amber-900' : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    }`}>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-bold uppercase tracking-wider block opacity-70">Balance Due</span>
                          {balance > 0 ? (
                            <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-800">Due</span>
                          ) : (
                            <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-800">Clear</span>
                          )}
                        </div>
                        <span className="text-xs font-black block mt-0.5">{formatCurrency(balance)}</span>
                      </div>
                      {balance > 0 && (
                        <button
                          type="button"
                          onClick={() => openPaymentModal(customer)}
                          className="mt-2 w-full py-1 px-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg text-[10px] font-bold transition-all shadow-xs flex items-center justify-center space-x-1 cursor-pointer"
                          title="Record payment and mark as paid"
                        >
                          <i className="fas fa-check-circle text-[9px]"></i>
                          <span>Mark Paid</span>
                        </button>
                      )}
                    </div>

                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider block opacity-70">Credit Limit</span>
                        <span className="text-xs font-black block mt-0.5">{formatCurrency(customer.creditLimit || 0)}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold mt-2 truncate">
                        Spent: {formatCurrency(customer.totalSpent || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="pt-3 border-t border-gray-100 flex items-center space-x-1.5">
                  <button
                    type="button"
                    onClick={() => openDetailsModal(customer)}
                    className="flex-1 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                    title="View Full Ledger & Profile"
                  >
                    <i className="fas fa-eye text-[11px]"></i>
                    <span>Ledger</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/invoices?action=add&customer=${encodeURIComponent(customer.name)}`)}
                    className="py-1.5 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                    title="Generate Tax Invoice for this Client"
                  >
                    <i className="fas fa-file-invoice text-[11px]"></i>
                    <span>+ Bill</span>
                  </button>

                  {user && user.role !== 'employee' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditForm(customer)}
                        className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        title="Edit Customer Details"
                      >
                        <i className="fas fa-edit text-[11px]"></i>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                        className="py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                        title="Delete Client"
                      >
                        <i className="fas fa-trash-alt text-[11px]"></i>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Customer Directory (Dense Table View) */}
      {layoutMode === 'table' && (
        <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Client Name</th>
                  <th className="py-3 px-4">Contact Details</th>
                  <th className="py-3 px-4">GSTIN & Address</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Credit Limit</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCustomers.map(customer => {
                  const balance = Number(customer.outstandingBalance || customer.balance || 0);

                  return (
                    <tr key={customer.id} className="hover:bg-indigo-50/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${getAvatarGradient(customer.name)} text-white font-black text-xs flex items-center justify-center flex-shrink-0`}>
                            {getInitials(customer.name)}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">{customer.name}</div>
                            <span className="text-[10px] text-gray-400 font-mono">ID #{customer.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        <div className="font-semibold">{customer.phone || 'N/A'}</div>
                        <div className="text-[11px] text-gray-400">{customer.email || 'N/A'}</div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {customer.gstin ? (
                          <span className="font-mono text-[10px] bg-gray-100 px-1.5 py-0.5 rounded font-bold text-gray-700">
                            {customer.gstin}
                          </span>
                        ) : (
                          <span className="text-[11px] text-gray-400">Unregistered</span>
                        )}
                        <div className="text-[11px] text-gray-500 truncate max-w-xs">{customer.address || 'N/A'}</div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          customer.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {customer.status || 'active'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-gray-800">
                        {formatCurrency(customer.creditLimit || 0)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className={`font-black ${balance > 0 ? 'text-amber-700' : 'text-emerald-600'}`}>
                          {formatCurrency(balance)}
                        </div>
                        {balance > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(customer)}
                            className="mt-1 inline-flex items-center space-x-1 px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-[10px] font-bold rounded-md transition-colors cursor-pointer shadow-2xs"
                            title="Mark as Paid"
                          >
                            <i className="fas fa-check-circle text-[9px]"></i>
                            <span>Mark Paid</span>
                          </button>
                        ) : (
                          <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-600">
                            ✓ Paid
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          {balance > 0 && (
                            <button
                              type="button"
                              onClick={() => openPaymentModal(customer)}
                              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold"
                              title="Settle Dues / Mark Paid"
                            >
                              <i className="fas fa-check-circle"></i>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openDetailsModal(customer)}
                            className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs"
                            title="View Ledger"
                          >
                            <i className="fas fa-eye"></i>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareWhatsApp(customer)}
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs"
                            title="WhatsApp Statement"
                          >
                            <i className="fab fa-whatsapp"></i>
                          </button>
                          {user && user.role !== 'employee' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditForm(customer)}
                                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs"
                                title="Edit"
                              >
                                <i className="fas fa-edit"></i>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs"
                                title="Delete"
                              >
                                <i className="fas fa-trash-alt"></i>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Empty State */}
      {filteredCustomers.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-200/80 p-8 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl mx-auto mb-4 shadow-inner">
            <i className="fas fa-users-slash"></i>
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">No customers found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto mb-6">
            We couldn't find any clients matching your filter criteria. Try clearing the search or registering a new customer.
          </p>
          <div className="flex items-center justify-center space-x-3">
            {searchTerm && (
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setFilterType('all'); }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={openNewForm}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 cursor-pointer"
            >
              + Add Customer
            </button>
          </div>
        </div>
      )}

      {/* Customer Form Modal */}
      {showForm && (
        <CustomerForm
          customer={selectedCustomer} 
          onSubmit={selectedCustomer ? handleUpdateCustomer : handleAddCustomer}
          onCancel={() => {
            setShowForm(false);
            setSelectedCustomer(null);
          }}
        />
      )}

      {/* Customer Details & Ledger Modal */}
      {viewingCustomer && (
        <CustomerDetails
          customer={viewingCustomer}
          onUpdate={handleUpdateCustomer}
          onClose={() => setViewingCustomer(null)}
          onMarkPaid={openPaymentModal}
        />
      )}

      {/* Settle Customer Dues / Mark as Paid Modal */}
      {paymentModalCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[110] animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-gray-100 overflow-hidden transform transition-all animate-scaleUp">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg border border-emerald-500/30">
                  <i className="fas fa-hand-holding-usd"></i>
                </div>
                <div>
                  <h3 className="font-extrabold text-sm tracking-tight">Record Payment & Settle Dues</h3>
                  <p className="text-[11px] text-slate-400 truncate max-w-[220px]">
                    {paymentModalCustomer.name} (ID: #{paymentModalCustomer.id || 'CUST'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePaymentModal}
                disabled={isSubmittingPayment}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleConfirmPaymentSubmit} className="p-6 space-y-4">
              {/* Due Summary Card */}
              {(() => {
                const currentDue = Number(paymentModalCustomer.outstandingBalance || paymentModalCustomer.balance || 0);
                const payingVal = Math.max(0, parseFloat(paymentAmount) || 0);
                const remaining = Math.max(0, currentDue - payingVal);

                return (
                  <div className="bg-gradient-to-br from-amber-50 to-orange-50/40 border border-amber-200/80 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-amber-800 font-bold uppercase tracking-wider text-[10px]">Current Total Due</span>
                      <span className="text-sm font-black text-amber-900">{formatCurrency(currentDue)}</span>
                    </div>

                    <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-xs">
                      <span className="text-gray-600 font-medium text-[11px]">Remaining After Payment:</span>
                      <div className="text-right">
                        <span className={`font-black text-sm ${remaining === 0 ? 'text-emerald-700' : 'text-amber-800'}`}>
                          {formatCurrency(remaining)}
                        </span>
                        {remaining === 0 && (
                          <span className="block text-[10px] font-bold text-emerald-600">✓ Fully Settled (₹0.00 Due)</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Amount Input & Quick Chips */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-700">Amount Paying (₹)</label>
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const due = Number(paymentModalCustomer.outstandingBalance || paymentModalCustomer.balance || 0);
                        setPaymentAmount(String(due));
                      }}
                      className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                    >
                      Full 100% (All Due)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const due = Number(paymentModalCustomer.outstandingBalance || paymentModalCustomer.balance || 0);
                        setPaymentAmount(String((due / 2).toFixed(2)));
                      }}
                      className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                    >
                      50% Partial
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500 font-bold text-sm">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={Number(paymentModalCustomer.outstandingBalance || paymentModalCustomer.balance || 0)}
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-8 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-base font-black text-gray-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Payment Mode */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Payment Method</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'Cash', icon: 'fa-money-bill-wave' },
                    { id: 'UPI', icon: 'fa-qrcode' },
                    { id: 'Bank Transfer', icon: 'fa-university' },
                    { id: 'Cheque', icon: 'fa-money-check' }
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`py-2 px-1 rounded-xl border text-[11px] font-bold flex flex-col items-center justify-center space-y-1 transition-all cursor-pointer ${
                        paymentMethod === m.id
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <i className={`fas ${m.icon} text-xs`}></i>
                      <span className="truncate w-full text-center">{m.id}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes / Reference */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Remarks / Transaction Note</label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="e.g. UPI Ref ID, Cheque No, or Handover note"
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:bg-white focus:border-emerald-600 focus:outline-none transition-all"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={closePaymentModal}
                  disabled={isSubmittingPayment}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-200 flex items-center justify-center space-x-2 cursor-pointer"
                >
                  {isSubmittingPayment ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i>
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <i className="fas fa-check-circle"></i>
                      <span>Mark as Paid</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomersPage;