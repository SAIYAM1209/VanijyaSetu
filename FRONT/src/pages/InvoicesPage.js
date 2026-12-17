import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { generateInvoicePdf, generateInvoicesListReport, formatCurrency } from '../utils/pdfGenerator';
import { generateUpiString, getQrCodeImageUrl, generateOfflineQrDataUrl } from '../utils/qrCodeGenerator';

const InvoicesPage = () => {
  const { user } = useAuth();
  const { invoices = [], customers = [], products = [], addInvoice, updateInvoice, deleteInvoice, deleteAllInvoices, addCustomer, addActivity } = useData();
  
  // Studio & Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [studioView, setStudioView] = useState('split'); // 'split' | 'editor' | 'preview'
  const [showQuickCustomerModal, setShowQuickCustomerModal] = useState(false);
  const [quickCustomerData, setQuickCustomerData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    gstin: ''
  });

  // Type-ahead dropdown states
  const [customerSearchText, setCustomerSearchText] = useState('');
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [activeItemDropdownId, setActiveItemDropdownId] = useState(null);
  const [highlightedCustomerIndex, setHighlightedCustomerIndex] = useState(0);
  const [highlightedProductIndex, setHighlightedProductIndex] = useState(0);

  const [searchParams] = useSearchParams();

  const defaultInvoiceForm = {
    invoiceId: '',
    customerId: '',
    customer: '',
    customerPhone: '',
    customerEmail: '',
    customerAddress: '',
    customerGstin: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    paymentTerms: 'net15', // 'receipt' | 'net15' | 'net30' | 'net60' | 'custom'
    status: 'pending', // 'draft' | 'pending' | 'paid' | 'overdue'
    paymentMethod: 'bank_transfer', // 'bank_transfer' | 'upi' | 'cash' | 'card' | 'cheque'
    items: [
      { id: 1, productId: '', name: '', hsn: '', quantity: 1, price: 0, taxRate: 18 }
    ],
    discountType: 'percent', // 'percent' | 'fixed'
    discountValue: 0,
    shippingCharges: 0,
    roundOff: true,
    notes: 'Thank you for your business! Please quote the invoice number when making payment.',
    terms: '1. Goods once sold can be exchanged within 7 days with original invoice.\n2. Overdue payments are subject to standard late interest charges.'
  };

  const [formData, setFormData] = useState(defaultInvoiceForm);

  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'add') {
      openNewModal();
    }
  }, [searchParams]);

  // Filter helper functions
  const getFilteredCustomers = (query) => {
    const q = (query || '').toLowerCase().trim();
    if (!q) return customers.slice(0, 30);
    return customers.filter(c =>
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q))
    ).slice(0, 30);
  };

  const getFilteredProducts = (query) => {
    const q = (query || '').toLowerCase().trim();
    if (!q) return products.slice(0, 30);
    return products.filter(p =>
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q))
    ).slice(0, 30);
  };

  // Customer Type-Ahead handlers
  const handleCustomerInputChange = (text) => {
    setCustomerSearchText(text);
    setCustomerDropdownOpen(true);
    setHighlightedCustomerIndex(0);
    setFormData(prev => ({
      ...prev,
      customer: text,
      customerId: prev.customerId && text !== prev.customer ? '' : prev.customerId
    }));
  };

  const handleSelectCustomer = (selected) => {
    setFormData(prev => ({
      ...prev,
      customerId: selected.id || selected.customer_id,
      customer: selected.name || '',
      customerPhone: selected.phone || '',
      customerEmail: selected.email || '',
      customerAddress: selected.address || '',
      customerGstin: selected.gstin || ''
    }));
    setCustomerSearchText(selected.name || '');
    setCustomerDropdownOpen(false);
  };

  // Keyboard navigation for Customer Search
  const handleCustomerKeyDown = (e) => {
    const matches = getFilteredCustomers(customerSearchText);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!customerDropdownOpen) {
        setCustomerDropdownOpen(true);
        setHighlightedCustomerIndex(0);
      } else if (matches.length > 0) {
        setHighlightedCustomerIndex(prev => (prev + 1) % matches.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!customerDropdownOpen) {
        setCustomerDropdownOpen(true);
        setHighlightedCustomerIndex(matches.length > 0 ? matches.length - 1 : 0);
      } else if (matches.length > 0) {
        setHighlightedCustomerIndex(prev => (prev - 1 + matches.length) % matches.length);
      }
    } else if (e.key === 'Enter') {
      if (customerDropdownOpen && matches.length > 0) {
        e.preventDefault();
        const selected = matches[highlightedCustomerIndex] || matches[0];
        if (selected) {
          handleSelectCustomer(selected);
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setCustomerDropdownOpen(false);
    }
  };

  // Keyboard navigation for Line Items Search
  const handleItemKeyDown = (e, item) => {
    const matches = getFilteredProducts(item.name);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (activeItemDropdownId !== item.id) {
        setActiveItemDropdownId(item.id);
        setHighlightedProductIndex(0);
      } else if (matches.length > 0) {
        setHighlightedProductIndex(prev => (prev + 1) % matches.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (activeItemDropdownId !== item.id) {
        setActiveItemDropdownId(item.id);
        setHighlightedProductIndex(matches.length > 0 ? matches.length - 1 : 0);
      } else if (matches.length > 0) {
        setHighlightedProductIndex(prev => (prev - 1 + matches.length) % matches.length);
      }
    } else if (e.key === 'Enter') {
      if (activeItemDropdownId === item.id && matches.length > 0) {
        e.preventDefault();
        const selected = matches[highlightedProductIndex] || matches[0];
        if (selected) {
          handleSelectProductForItem(item.id, selected);
          setActiveItemDropdownId(null);
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setActiveItemDropdownId(null);
    }
  };

  // Auto-scroll highlighted product option into view
  useEffect(() => {
    if (activeItemDropdownId !== null) {
      const el = document.getElementById(`prod-opt-${activeItemDropdownId}-${highlightedProductIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedProductIndex, activeItemDropdownId]);

  // Auto-scroll highlighted customer option into view
  useEffect(() => {
    if (customerDropdownOpen) {
      const el = document.getElementById(`cust-opt-${highlightedCustomerIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedCustomerIndex, customerDropdownOpen]);

  // Quick Customer Creation inline
  const handleQuickCustomerSubmit = async (e) => {
    e.preventDefault();
    if (!quickCustomerData.name.trim()) {
      alert('Please enter client/company name.');
      return;
    }

    try {
      const created = await addCustomer({
        name: quickCustomerData.name.trim(),
        phone: quickCustomerData.phone.trim(),
        email: quickCustomerData.email.trim(),
        address: quickCustomerData.address.trim(),
        gstin: quickCustomerData.gstin.trim(),
        status: 'active'
      });

      if (created) {
        setFormData(prev => ({
          ...prev,
          customerId: created.id || created.customer_id,
          customer: created.name,
          customerPhone: created.phone || '',
          customerEmail: created.email || '',
          customerAddress: created.address || '',
          customerGstin: created.gstin || ''
        }));
        setCustomerSearchText(created.name);
      }

      setShowQuickCustomerModal(false);
      setQuickCustomerData({ name: '', phone: '', email: '', address: '', gstin: '' });
    } catch (err) {
      console.error('Failed to create quick customer:', err);
    }
  };

  // Payment Terms Pill Click
  const handlePaymentTermsChange = (term) => {
    const baseDate = formData.date ? new Date(formData.date) : new Date();
    let daysToAdd = 15;
    if (term === 'receipt') daysToAdd = 0;
    else if (term === 'net15') daysToAdd = 15;
    else if (term === 'net30') daysToAdd = 30;
    else if (term === 'net60') daysToAdd = 60;
    else if (term === 'custom') {
      setFormData(prev => ({ ...prev, paymentTerms: 'custom' }));
      return;
    }

    const targetDue = new Date(baseDate.getTime() + daysToAdd * 86400000);
    setFormData(prev => ({
      ...prev,
      paymentTerms: term,
      dueDate: targetDue.toISOString().split('T')[0]
    }));
  };

  // Line items management
  const handleAddItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [
        ...prev.items,
        { id: Date.now(), productId: '', name: '', hsn: '', quantity: 1, price: 0, taxRate: 18 }
      ]
    }));
  };

  const handleRemoveItem = (itemId) => {
    if (formData.items.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter(it => it.id !== itemId)
    }));
  };

  const handleItemFieldChange = (itemId, field, value) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map(it => {
        if (it.id === itemId) {
          const updated = { ...it, [field]: value };
          if (field === 'name' && it.productId && it.name !== value) {
            updated.productId = '';
          }
          return updated;
        }
        return it;
      })
    }));
  };

  const handleSelectProductForItem = (itemId, product) => {
    if (!product) return;
    setFormData(prev => ({
      ...prev,
      items: prev.items.map(it => {
        if (it.id === itemId) {
          return {
            ...it,
            productId: product.id,
            name: product.name,
            price: Number(product.price) || 0,
            taxRate: product.taxRate !== undefined ? Number(product.taxRate) : 18,
            hsn: product.sku || ''
          };
        }
        return it;
      })
    }));
  };

  // Financial calculations
  const subtotalAmount = formData.items.reduce((sum, item) => {
    return sum + ((Number(item.quantity) || 0) * (Number(item.price) || 0));
  }, 0);

  const discountAmount = formData.discountType === 'percent'
    ? (subtotalAmount * (Math.max(0, Number(formData.discountValue) || 0))) / 100
    : Math.min(subtotalAmount, Math.max(0, Number(formData.discountValue) || 0));

  const taxableAmount = Math.max(0, subtotalAmount - discountAmount);

  const totalTaxAmount = formData.items.reduce((sum, item) => {
    const lineTotal = (Number(item.quantity) || 0) * (Number(item.price) || 0);
    const lineDiscounted = subtotalAmount > 0 ? lineTotal * (1 - (discountAmount / subtotalAmount)) : lineTotal;
    return sum + (lineDiscounted * ((Number(item.taxRate) || 0) / 100));
  }, 0);

  const cgstAmount = totalTaxAmount / 2;
  const sgstAmount = totalTaxAmount / 2;
  const shippingAmount = Math.max(0, Number(formData.shippingCharges) || 0);
  const rawTotal = taxableAmount + totalTaxAmount + shippingAmount;
  const finalGrandTotal = formData.roundOff ? Math.round(rawTotal) : rawTotal;
  const roundOffDiff = finalGrandTotal - rawTotal;

  // Number to words helper (Indian English format)
  const formatAmountInWords = (num) => {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const val = Math.floor(Number(num) || 0);
    if (val === 0) return 'Zero Rupees Only';

    const convert = (n) => {
      let str = '';
      if (n > 9999999) {
        str += convert(Math.floor(n / 10000000)) + 'Crore ';
        n %= 10000000;
      }
      if (n > 99999) {
        str += convert(Math.floor(n / 100000)) + 'Lakh ';
        n %= 100000;
      }
      if (n > 999) {
        str += convert(Math.floor(n / 1000)) + 'Thousand ';
        n %= 1000;
      }
      if (n > 99) {
        str += convert(Math.floor(n / 100)) + 'Hundred ';
        n %= 100;
      }
      if (n > 0) {
        if (str !== '') str += 'and ';
        if (n < 20) str += a[n];
        else {
          str += b[Math.floor(n / 10)];
          if (n % 10 > 0) str += ' ' + a[n % 10];
        }
      }
      return str;
    };

    return `${convert(val).trim()} Rupees Only`;
  };

  const getStatusBadgeClass = (status) => {
    switch(status) {
      case 'paid': return 'status-paid';
      case 'pending': return 'status-pending';
      case 'overdue': return 'status-overdue';
      case 'draft': return 'status-draft';
      default: return 'status-draft';
    }
  };

  const openNewModal = () => {
    setEditingInvoice(null);
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    const dueDateStr = new Date(today.getTime() + 15 * 86400000).toISOString().split('T')[0];
    const seqNum = String((invoices.length || 0) + 1).padStart(3, '0');
    const autoId = `INV-${today.getFullYear()}-${seqNum}`;

    setFormData({
      ...defaultInvoiceForm,
      invoiceId: autoId,
      date: dateStr,
      dueDate: dueDateStr,
      items: [
        { id: Date.now(), productId: '', name: '', hsn: '', quantity: 1, price: 0, taxRate: 18 }
      ]
    });
    setCustomerSearchText('');
    setCustomerDropdownOpen(false);
    setActiveItemDropdownId(null);
    setHighlightedCustomerIndex(0);
    setHighlightedProductIndex(0);
    setStudioView('split');
    setShowModal(true);
  };

  const openEditModal = (invoice) => {
    const cust = customers.find(c => c.name === invoice.customer || c.id === invoice.customerId || c.customer_id === invoice.customerId);
    setEditingInvoice(invoice);

    const mappedItems = (invoice.items && invoice.items.length > 0)
      ? invoice.items.map((it, idx) => ({
          id: it.id || it.item_id || (Date.now() + idx),
          productId: it.product_id || it.productId || '',
          name: it.item_name || it.name || '',
          hsn: it.hsn || '',
          quantity: Number(it.quantity || it.cartQty) || 1,
          price: Number(it.price) || 0,
          taxRate: it.taxRate !== undefined ? Number(it.taxRate) : (it.tax ? 18 : 0)
        }))
      : [{ id: Date.now(), productId: '', name: '', hsn: '', quantity: 1, price: 0, taxRate: 18 }];

    setFormData({
      invoiceId: invoice.id || invoice.invoice_id || '',
      customerId: cust ? cust.id : (invoice.customerId || ''),
      customer: invoice.customer || cust?.name || '',
      customerPhone: cust?.phone || invoice.customerPhone || '',
      customerEmail: cust?.email || invoice.customerEmail || '',
      customerAddress: cust?.address || invoice.customerAddress || '',
      customerGstin: cust?.gstin || invoice.customerGstin || '',
      date: invoice.date ? new Date(invoice.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      paymentTerms: invoice.paymentTerms || 'custom',
      status: invoice.status || 'pending',
      paymentMethod: invoice.paymentMethod || 'bank_transfer',
      items: mappedItems,
      discountType: invoice.discountType || 'percent',
      discountValue: Number(invoice.discountValue || invoice.discount) || 0,
      shippingCharges: Number(invoice.shippingCharges) || 0,
      roundOff: invoice.roundOff !== undefined ? invoice.roundOff : true,
      notes: invoice.notes || defaultInvoiceForm.notes,
      terms: invoice.terms || defaultInvoiceForm.terms
    });
    setCustomerSearchText(invoice.customer || cust?.name || '');
    setCustomerDropdownOpen(false);
    setActiveItemDropdownId(null);
    setHighlightedCustomerIndex(0);
    setHighlightedProductIndex(0);
    setStudioView('split');
    setShowModal(true);
  };

  const handleDeleteSingleInvoice = async (invoiceId) => {
    if (window.confirm(`Are you sure you want to delete Invoice #${invoiceId}?`)) {
      await deleteInvoice(invoiceId);
    }
  };

  const handleDeleteAllInvoices = async () => {
    if (window.confirm('⚠️ Are you sure you want to delete ALL invoices? This will wipe the entire invoice list permanently.')) {
      await deleteAllInvoices();
    }
  };

  const handleSaveInvoice = async (actionType = 'save') => {
    if (!formData.customer.trim()) {
      alert('Please specify or select a Customer Name.');
      return;
    }

    const validItems = formData.items.filter(it => it.name && it.name.trim());
    if (validItems.length === 0) {
      alert('Please provide at least one valid line item with product or service details.');
      return;
    }

    const payload = {
      invoice_id: formData.invoiceId || `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      id: formData.invoiceId || `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      customerId: formData.customerId ? parseInt(formData.customerId, 10) : null,
      customer: formData.customer.trim(),
      customerPhone: formData.customerPhone,
      customerEmail: formData.customerEmail,
      customerAddress: formData.customerAddress,
      customerGstin: formData.customerGstin,
      invoice_date: formData.date,
      date: formData.date,
      due_date: formData.dueDate,
      dueDate: formData.dueDate,
      status: actionType === 'draft' ? 'draft' : formData.status,
      paymentMethod: formData.paymentMethod,
      paymentTerms: formData.paymentTerms,
      items: validItems.map(it => ({
        product_id: it.productId || null,
        productId: it.productId || null,
        item_name: it.name,
        name: it.name,
        quantity: Number(it.quantity) || 1,
        price: Number(it.price) || 0,
        taxRate: Number(it.taxRate) || 0,
        tax: ((Number(it.quantity) || 1) * (Number(it.price) || 0)) * ((Number(it.taxRate) || 0) / 100),
        hsn: it.hsn || ''
      })),
      subtotal: subtotalAmount,
      subTotal: subtotalAmount,
      discount: discountAmount,
      discountType: formData.discountType,
      discountValue: formData.discountValue,
      tax: totalTaxAmount,
      taxTotal: totalTaxAmount,
      shippingCharges: shippingAmount,
      roundOffDiff: roundOffDiff,
      amount: finalGrandTotal,
      grand_total: finalGrandTotal,
      notes: formData.notes,
      terms: formData.terms
    };

    let savedResult;
    if (editingInvoice) {
      savedResult = await updateInvoice(editingInvoice.id, payload);
    } else {
      savedResult = await addInvoice(payload);
    }

    const savedInvoice = savedResult || payload;

    if (actionType === 'download_pdf') {
      generateInvoicePdf(savedInvoice, { user, customers });
    } else if (actionType === 'share_whatsapp') {
      handleShareWhatsApp(savedInvoice);
    }

    setShowModal(false);
    setEditingInvoice(null);
  };

  const downloadInvoice = (invoice) => {
    // Generate professional GST Tax Invoice PDF
    generateInvoicePdf(invoice, { user, customers });
    
    if (user && addActivity) {
      addActivity({
        action: 'EXPORT',
        module: 'Invoice',
        details: `Downloaded GST Tax Invoice #${invoice.id} as PDF`
      });
    }
  };

  // UPI QR & WhatsApp states
  const [upiModalInvoice, setUpiModalInvoice] = useState(null);
  const [copiedVpa, setCopiedVpa] = useState(false);

  // Open UPI modal only for pending invoices; paid invoices cannot collect UPI
  const handleOpenUpiModal = (invoice) => {
    const status = (invoice?.status || '').toLowerCase();
    if (status === 'paid') {
      alert(`Invoice #${invoice.id} is already marked as PAID. UPI payment collection cannot be opened.`);
      return;
    }
    if (status !== 'pending') {
      alert(`UPI payment collection is only allowed for PENDING invoices (Current status: "${(invoice?.status || '').toUpperCase()}").`);
      return;
    }
    setUpiModalInvoice(invoice);
  };

  const getOrgUpiVpa = () => {
    const orgName = user?.organizationName || 'invo.store';
    const cleanUpiHandle = orgName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'merchant';
    return `${cleanUpiHandle}@invo.upi`;
  };

  const handleShareWhatsApp = (invoice) => {
    const customerObj = customers.find(c => c.name === invoice.customer || c.id === invoice.customerId);
    const rawPhone = customerObj?.phone || invoice.customerPhone || '';
    const cleanPhone = rawPhone.replace(/\D/g, '');
    const orgName = user?.organizationName || 'Our Business';
    const upiVpa = getOrgUpiVpa();

    const message = 
`🧾 *GST Tax Invoice from ${orgName}*
--------------------------------
Invoice No: *#${invoice.id}*
Client: ${invoice.customer || 'Valued Customer'}
Invoice Date: ${new Date(invoice.date).toLocaleDateString('en-IN')}
Due Date: ${new Date(invoice.dueDate).toLocaleDateString('en-IN')}
Total Amount: *Rs. ${formatCurrency(invoice.amount).replace('Rs. ', '')}*
Status: *${(invoice.status || 'pending').toUpperCase()}*

📲 *Pay Instantly via UPI:*
UPI ID: ${upiVpa}
Amount: Rs. ${formatCurrency(invoice.amount).replace('Rs. ', '')}

Thank you for your business! 🙏`;

    const encoded = encodeURIComponent(message);
    const waUrl = cleanPhone.length >= 10 
      ? `https://wa.me/91${cleanPhone.slice(-10)}?text=${encoded}` 
      : `https://wa.me/?text=${encoded}`;
    
    window.open(waUrl, '_blank');

    addActivity?.({
      action: 'EXPORT',
      module: 'Invoice',
      details: `Dispatched invoice #${invoice.id} via WhatsApp to ${invoice.customer}`
    });
  };

  const handleCopyVpa = (vpa) => {
    navigator.clipboard?.writeText(vpa);
    setCopiedVpa(true);
    setTimeout(() => setCopiedVpa(false), 2000);
  };

  const handleMarkAsPaid = async (inv) => {
    await updateInvoice(inv.id, { ...inv, status: 'paid' });
    setUpiModalInvoice(null);
    addActivity?.({
      action: 'UPDATE',
      module: 'Invoice',
      details: `Settled payment for invoice #${inv.id} via UPI transfer`
    });
  };

  const handleExportInvoicesList = () => {
    generateInvoicesListReport(invoices, { user });
    addActivity?.({
      action: 'EXPORT',
      module: 'Invoice',
      details: `Exported full invoices revenue summary report (${invoices.length} invoices) as PDF`
    });
  };

  return (
    <div className="min-h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Invoice Management</h1>
          <p className="text-gray-600 text-sm">Create, manage, and track all your invoices and receivables</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {invoices.length > 0 && (
            <button 
              type="button"
              onClick={handleDeleteAllInvoices}
              className="bg-white border border-rose-300 hover:bg-rose-50 text-rose-600 px-3.5 py-2.5 rounded-xl font-semibold shadow-xs hover:shadow-sm transition-all flex items-center space-x-2 cursor-pointer text-sm"
              title="Delete all invoices from database"
            >
              <i className="fas fa-trash-alt text-rose-500"></i>
              <span>Clear All Invoices</span>
            </button>
          )}
          <button 
            type="button"
            onClick={handleExportInvoicesList}
            className="bg-white border border-gray-300 hover:border-gray-400 text-gray-700 px-4 py-2.5 rounded-xl font-semibold shadow-xs hover:shadow-sm transition-all flex items-center space-x-2 cursor-pointer text-sm"
            title="Download Invoices & Revenue Summary Report"
          >
            <i className="fas fa-file-pdf text-red-500"></i>
            <span>Export Invoices PDF</span>
          </button>
          <button 
            type="button"
            onClick={openNewModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold shadow-md hover:shadow-lg transition-all flex items-center space-x-2 cursor-pointer text-sm"
          >
            <i className="fas fa-plus"></i>
            <span>Create New Invoice</span>
          </button>
        </div>
      </div>

      {/* Invoices Grid - unchanged */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {invoices.map(invoice => (
          <div key={invoice.id} className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{invoice.id}</h3>
                <p className="text-sm text-gray-600">{invoice.customer}</p>
              </div>
              <span className={`status-badge ${getStatusBadgeClass(invoice.status)}`}>
                {invoice.status.toUpperCase()}
              </span>
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Invoice Date:</span>
                <span className="text-sm font-medium">{new Date(invoice.date).toLocaleDateString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Due Date:</span>
                <span className="text-sm font-medium">{new Date(invoice.dueDate).toLocaleDateString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Amount:</span>
                <span className="text-lg font-bold text-indigo-600">{formatCurrency(invoice.amount)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
              <button 
                type="button"
                onClick={() => downloadInvoice(invoice)}
                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                title="Download GST Tax Invoice PDF"
              >
                <i className="fas fa-file-pdf text-red-500 text-xs"></i>
                <span>PDF Bill</span>
              </button>
              <button 
                type="button"
                onClick={() => handleShareWhatsApp(invoice)}
                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                title="Share Invoice & Due Details via WhatsApp"
              >
                <i className="fab fa-whatsapp text-emerald-600 text-sm"></i>
                <span>WhatsApp</span>
              </button>
              {invoice.status?.toLowerCase() === 'pending' ? (
                <button 
                  type="button"
                  onClick={() => handleOpenUpiModal(invoice)}
                  className="bg-amber-50 hover:bg-amber-100 text-amber-800 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                  title="Collect Payment with Dynamic UPI QR (Pending)"
                >
                  <i className="fas fa-qrcode text-amber-600 text-xs"></i>
                  <span>Collect UPI</span>
                </button>
              ) : invoice.status?.toLowerCase() === 'paid' ? (
                <button 
                  type="button"
                  disabled
                  className="bg-emerald-50 text-emerald-700 border border-emerald-200/60 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 cursor-not-allowed opacity-80"
                  title="Payment already paid and settled. UPI payment collection cannot be opened."
                >
                  <i className="fas fa-check-circle text-emerald-600 text-xs"></i>
                  <span>Paid (UPI Off)</span>
                </button>
              ) : (
                <button 
                  type="button"
                  disabled
                  className="bg-gray-100 text-gray-400 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 cursor-not-allowed opacity-60 border border-gray-200"
                  title={`UPI collection unavailable (Status: ${(invoice.status || 'draft').toUpperCase()})`}
                >
                  <i className="fas fa-qrcode text-gray-400 text-xs"></i>
                  <span>Collect UPI</span>
                </button>
              )}
              <button 
                type="button"
                onClick={() => openEditModal(invoice)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
              >
                <i className="fas fa-edit text-slate-500 text-xs"></i>
                <span>Edit</span>
              </button>
              <button 
                type="button"
                onClick={() => handleDeleteSingleInvoice(invoice.id)}
                className="col-span-2 bg-rose-50 hover:bg-rose-100 text-rose-700 py-1.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                title="Delete this Invoice"
              >
                <i className="fas fa-trash-alt text-rose-500 text-xs"></i>
                <span>Delete Invoice</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modern Invoice Studio Modal (v2.0) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-7xl w-full h-[92vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden">
            {/* Studio Top Control Bar */}
            <div className="px-6 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center text-base">
                  <i className="fas fa-file-invoice-dollar"></i>
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-950/60 border border-indigo-800/80 px-2 py-0.5 rounded-full">
                      {editingInvoice ? 'Edit Invoice Studio' : 'Interactive Invoice Studio'}
                    </span>
                    <span className="text-slate-600 text-xs">•</span>
                    <span className="text-xs text-slate-300 font-semibold">{user?.organizationName || 'Merchant'}</span>
                  </div>
                  <div className="flex items-center space-x-2 mt-0.5">
                    <span className="text-sm font-bold text-slate-400">Invoice:</span>
                    <input
                      type="text"
                      value={formData.invoiceId}
                      onChange={(e) => setFormData(prev => ({ ...prev, invoiceId: e.target.value }))}
                      className="text-base font-black font-mono text-amber-400 bg-transparent border-b border-dashed border-slate-600 hover:border-amber-400 focus:border-amber-400 focus:outline-none px-1 py-0.5"
                      placeholder="INV-XXXX"
                      title="Click to customize invoice number"
                    />
                  </div>
                </div>
              </div>

              {/* Center: View Switcher */}
              <div className="flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setStudioView('split')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer ${
                    studioView === 'split' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Side-by-side Editor & Live Document Preview"
                >
                  <i className="fas fa-columns"></i>
                  <span className="hidden sm:inline">Split Studio</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioView('editor')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer ${
                    studioView === 'editor' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Full Form Editor Focus"
                >
                  <i className="fas fa-edit"></i>
                  <span className="hidden sm:inline">Form Only</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioView('preview')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer ${
                    studioView === 'preview' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                  }`}
                  title="Full Visual Tax Invoice Preview"
                >
                  <i className="fas fa-eye"></i>
                  <span className="hidden sm:inline">Live Preview</span>
                </button>
              </div>

              {/* Right: Close Window */}
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setEditingInvoice(null);
                }}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Close Invoice Studio"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
            </div>

            {/* Studio Workspace Content */}
            <div className="flex-1 overflow-hidden p-4 sm:p-6 bg-slate-50/50">
              <div className={`h-full ${studioView === 'split' ? 'grid grid-cols-1 lg:grid-cols-12 gap-6' : 'max-w-4xl mx-auto'}`}>
                {/* LEFT: Interactive Form Editor (Visible in 'split' and 'editor' views) */}
                {(studioView === 'split' || studioView === 'editor') && (
                  <div className={`${studioView === 'split' ? 'lg:col-span-7' : 'w-full'} h-full overflow-y-auto pr-1 space-y-5`}>
                    
                    {/* 1. Client & Billing Card */}
                    <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                        <div className="flex items-center space-x-2">
                          <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">1</span>
                          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Client & Bill-To Details</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowQuickCustomerModal(true)}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-colors flex items-center space-x-1 cursor-pointer"
                        >
                          <i className="fas fa-user-plus text-[10px]"></i>
                          <span>Quick Add Client</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Customer Type-Ahead Combobox */}
                        <div className="relative">
                          <div className="flex justify-between items-center mb-1">
                            <label className="block text-xs font-bold text-gray-700">Customer Name *</label>
                            {formData.customerId && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                <i className="fas fa-check-circle mr-1"></i>Linked Client
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              value={customerSearchText}
                              onChange={(e) => handleCustomerInputChange(e.target.value)}
                              onKeyDown={handleCustomerKeyDown}
                              onFocus={() => {
                                setCustomerDropdownOpen(true);
                                setHighlightedCustomerIndex(0);
                              }}
                              placeholder="Type letter to search customer or enter name..."
                              required
                              className="w-full pl-3 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-indigo-600 focus:outline-none"
                            />
                            {customerSearchText && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomerSearchText('');
                                  setFormData(prev => ({
                                    ...prev,
                                    customerId: '',
                                    customer: '',
                                    customerPhone: '',
                                    customerEmail: '',
                                    customerAddress: '',
                                    customerGstin: ''
                                  }));
                                }}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs cursor-pointer"
                                title="Clear customer"
                              >
                                <i className="fas fa-times-circle"></i>
                              </button>
                            )}
                          </div>

                          {/* Floating Type-Ahead Customer Dropdown */}
                          {customerDropdownOpen && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-2xl z-40 max-h-56 overflow-y-auto">
                              {(() => {
                                const matches = getFilteredCustomers(customerSearchText);

                                return (
                                  <div className="p-1">
                                    <div className="px-2.5 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex justify-between items-center border-b border-gray-100">
                                      <span>Database Contacts ({matches.length})</span>
                                      <div className="flex items-center space-x-1">
                                        <span className="text-[9px] text-indigo-500 font-semibold normal-case">↑↓ arrows • ↵ Enter</span>
                                        <button
                                          type="button"
                                          onClick={() => setCustomerDropdownOpen(false)}
                                          className="text-gray-400 hover:text-gray-600 text-xs cursor-pointer ml-1"
                                        >
                                          <i className="fas fa-times"></i>
                                        </button>
                                      </div>
                                    </div>

                                    {matches.map((cust, idx) => {
                                      const isHighlighted = idx === highlightedCustomerIndex;
                                      return (
                                        <div
                                          key={cust.id || cust.customer_id}
                                          id={`cust-opt-${idx}`}
                                          onMouseEnter={() => setHighlightedCustomerIndex(idx)}
                                          onClick={() => handleSelectCustomer(cust)}
                                          className={`p-2 rounded-lg cursor-pointer transition-colors flex items-center justify-between ${
                                            isHighlighted ? 'bg-indigo-100 text-indigo-900 border border-indigo-200' : 'hover:bg-indigo-50/80 text-gray-900'
                                          }`}
                                        >
                                          <div>
                                            <div className="font-bold text-xs flex items-center space-x-1">
                                              <span>{cust.name}</span>
                                              {isHighlighted && <span className="text-[10px] text-indigo-600 font-mono">↵</span>}
                                            </div>
                                            <div className="text-[10px] text-gray-500">
                                              {cust.phone && <span className="mr-2"><i className="fas fa-phone-alt text-[9px] mr-0.5"></i>{cust.phone}</span>}
                                              {cust.email && <span>{cust.email}</span>}
                                            </div>
                                          </div>
                                          {cust.gstin && (
                                            <span className="text-[9px] font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 font-bold">
                                              {cust.gstin}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}

                                    <div className="p-2 border-t border-gray-100 mt-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCustomerDropdownOpen(false);
                                          if (customerSearchText) {
                                            setQuickCustomerData(prev => ({ ...prev, name: customerSearchText }));
                                          }
                                          setShowQuickCustomerModal(true);
                                        }}
                                        className="w-full py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                                      >
                                        <i className="fas fa-user-plus text-[10px]"></i>
                                        <span>+ Register New Client "{customerSearchText || 'New'}"</span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">Client Mobile / WhatsApp</label>
                          <input
                            type="text"
                            value={formData.customerPhone}
                            onChange={(e) => setFormData(prev => ({ ...prev, customerPhone: e.target.value }))}
                            placeholder="+91 98765 43210"
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">GSTIN / Tax ID (Optional)</label>
                          <input
                            type="text"
                            value={formData.customerGstin}
                            onChange={(e) => setFormData(prev => ({ ...prev, customerGstin: e.target.value.toUpperCase() }))}
                            placeholder="27AAAAA0000A1Z5"
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none uppercase"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-gray-700 mb-1">Billing Address</label>
                          <input
                            type="text"
                            value={formData.customerAddress}
                            onChange={(e) => setFormData(prev => ({ ...prev, customerAddress: e.target.value }))}
                            placeholder="Street, City, State, Pincode"
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. Metadata, Dates & Payment Terms */}
                    <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs">
                      <div className="flex items-center space-x-2 mb-3 pb-2 border-b border-gray-100">
                        <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">2</span>
                        <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Invoice Terms & Schedule</h3>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="block text-xs font-bold text-gray-700">Invoice Date</label>
                            <button
                              type="button"
                              onClick={() => setFormData(prev => ({ ...prev, date: new Date().toISOString().split('T')[0] }))}
                              className="text-[10px] text-indigo-600 hover:underline font-bold"
                            >
                              Today
                            </button>
                          </div>
                          <input
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-indigo-600 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">Due Date</label>
                          <input
                            type="date"
                            value={formData.dueDate}
                            onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value, paymentTerms: 'custom' }))}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-indigo-600 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">Status</label>
                          <select
                            value={formData.status}
                            onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:border-indigo-600 focus:outline-none capitalize"
                          >
                            <option value="draft">Draft</option>
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="overdue">Overdue</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1">Payment Method</label>
                          <select
                            value={formData.paymentMethod}
                            onChange={(e) => setFormData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:border-indigo-600 focus:outline-none capitalize"
                          >
                            <option value="bank_transfer">Bank Transfer (NEFT)</option>
                            <option value="upi">UPI / QR Payment</option>
                            <option value="cash">Cash Settlement</option>
                            <option value="card">Card / Terminal</option>
                            <option value="cheque">Cheque</option>
                          </select>
                        </div>
                      </div>

                      {/* Quick Payment Terms Pills */}
                      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center space-x-2 overflow-x-auto text-xs">
                        <span className="text-gray-400 font-bold whitespace-nowrap text-[11px]">Due Preset:</span>
                        {[
                          { id: 'receipt', label: 'Due on Receipt (0d)' },
                          { id: 'net15', label: 'Net 15 (15d)' },
                          { id: 'net30', label: 'Net 30 (30d)' },
                          { id: 'net60', label: 'Net 60 (60d)' }
                        ].map(term => (
                          <button
                            key={term.id}
                            type="button"
                            onClick={() => handlePaymentTermsChange(term.id)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                              formData.paymentTerms === term.id
                                ? 'bg-indigo-600 text-white shadow-2xs'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {term.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 3. Modern Line Items Workspace */}
                    <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                        <div className="flex items-center space-x-2">
                          <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">3</span>
                          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Line Items & Services</h3>
                        </div>
                        <span className="text-xs text-gray-400 font-medium">
                          {formData.items.length} item{formData.items.length !== 1 ? 's' : ''} added
                        </span>
                      </div>

                      <div className="space-y-3">
                        {formData.items.map((item, idx) => {
                          const itemTotal = (Number(item.quantity) || 0) * (Number(item.price) || 0);
                          const itemTax = itemTotal * ((Number(item.taxRate) || 0) / 100);

                          return (
                            <div key={item.id} className="p-3 bg-gray-50/70 border border-gray-200/80 rounded-xl space-y-2 hover:border-indigo-200 transition-colors">
                              <div className="grid grid-cols-12 gap-2 items-center">
                                {/* Item Name / Product Selector with Type-Ahead Dropdown */}
                                <div className="col-span-12 sm:col-span-5 relative">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <label className="text-[10px] font-bold text-gray-500 uppercase">Item / Description</label>
                                    {item.productId ? (
                                      <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                        <i className="fas fa-check-circle mr-0.5"></i>Catalog Item
                                      </span>
                                    ) : (
                                      <span className="text-[9px] text-gray-400">Type letters to search</span>
                                    )}
                                  </div>
                                  <div className="relative">
                                    <input
                                      type="text"
                                      value={item.name}
                                      onFocus={() => {
                                        setActiveItemDropdownId(item.id);
                                        setHighlightedProductIndex(0);
                                      }}
                                      onKeyDown={(e) => handleItemKeyDown(e, item)}
                                      onChange={(e) => {
                                        handleItemFieldChange(item.id, 'name', e.target.value);
                                        setActiveItemDropdownId(item.id);
                                        setHighlightedProductIndex(0);
                                      }}
                                      placeholder="Type product name or custom item..."
                                      className="w-full px-2.5 py-1.5 pr-7 bg-white border border-gray-200 rounded-lg text-xs font-semibold focus:border-indigo-600 focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (activeItemDropdownId === item.id) {
                                          setActiveItemDropdownId(null);
                                        } else {
                                          setActiveItemDropdownId(item.id);
                                          setHighlightedProductIndex(0);
                                        }
                                      }}
                                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600 text-xs cursor-pointer p-0.5"
                                      title="Toggle product suggestions"
                                    >
                                      <i className={`fas fa-chevron-${activeItemDropdownId === item.id ? 'up' : 'down'} text-[10px]`}></i>
                                    </button>
                                  </div>

                                  {/* Floating Product Suggestions Dropdown */}
                                  {activeItemDropdownId === item.id && (
                                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-2xl z-30 max-h-52 overflow-y-auto">
                                      {(() => {
                                        const matches = getFilteredProducts(item.name);

                                        return (
                                          <div className="p-1">
                                            <div className="px-2.5 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider flex justify-between items-center border-b border-gray-100">
                                              <span>Database Products ({matches.length})</span>
                                              <div className="flex items-center space-x-1">
                                                <span className="text-[9px] text-indigo-500 font-semibold normal-case">↑↓ arrows • ↵ Enter</span>
                                                <button
                                                  type="button"
                                                  onClick={() => setActiveItemDropdownId(null)}
                                                  className="text-gray-400 hover:text-gray-600 text-xs cursor-pointer ml-1"
                                                >
                                                  <i className="fas fa-times"></i>
                                                </button>
                                              </div>
                                            </div>

                                            {matches.length === 0 ? (
                                              <div className="p-3 text-center text-xs text-gray-400">
                                                No matching product in inventory. Type custom description freely!
                                              </div>
                                            ) : (
                                              matches.slice(0, 30).map((p, idx) => {
                                                const isHighlighted = idx === highlightedProductIndex;
                                                return (
                                                  <div
                                                    key={p.id}
                                                    id={`prod-opt-${item.id}-${idx}`}
                                                    onMouseEnter={() => setHighlightedProductIndex(idx)}
                                                    onClick={() => {
                                                      handleSelectProductForItem(item.id, p);
                                                      setActiveItemDropdownId(null);
                                                    }}
                                                    className={`p-2 rounded-lg cursor-pointer transition-colors flex items-center justify-between ${
                                                      isHighlighted
                                                        ? 'bg-indigo-100 text-indigo-900 border border-indigo-200'
                                                        : 'hover:bg-indigo-50/80 text-gray-900'
                                                    }`}
                                                  >
                                                    <div className="min-w-0 pr-2">
                                                      <div className="font-bold text-xs truncate flex items-center space-x-1">
                                                        <span>{p.name}</span>
                                                        {isHighlighted && <span className="text-[10px] text-indigo-600 font-mono">↵</span>}
                                                      </div>
                                                      <div className="text-[10px] text-gray-500 flex items-center space-x-2">
                                                        {p.category && <span>{p.category}</span>}
                                                        {p.sku && <span className="font-mono">SKU: {p.sku}</span>}
                                                        <span className={`${(p.quantity || 0) <= 5 ? 'text-amber-600 font-bold' : 'text-gray-400'}`}>
                                                          Stock: {p.quantity || 0}
                                                        </span>
                                                      </div>
                                                    </div>
                                                    <div className="text-right whitespace-nowrap">
                                                      <span className="font-bold text-indigo-600 text-xs">Rs. {Number(p.price || 0).toFixed(2)}</span>
                                                      {p.taxRate !== undefined && (
                                                        <div className="text-[9px] text-gray-400">+{p.taxRate}% GST</div>
                                                      )}
                                                    </div>
                                                  </div>
                                                );
                                              })
                                            )}
                                          </div>
                                        );
                                      })()}
                                    </div>
                                  )}
                                </div>

                                {/* Quantity with Steppers */}
                                <div className="col-span-4 sm:col-span-2">
                                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Qty</label>
                                  <div className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden">
                                    <button
                                      type="button"
                                      onClick={() => handleItemFieldChange(item.id, 'quantity', Math.max(1, (Number(item.quantity) || 1) - 1))}
                                      className="px-2 py-1 text-gray-500 hover:bg-gray-100 font-bold text-xs"
                                    >
                                      -
                                    </button>
                                    <input
                                      type="number"
                                      min="1"
                                      value={item.quantity}
                                      onChange={(e) => handleItemFieldChange(item.id, 'quantity', Math.max(1, parseFloat(e.target.value) || 1))}
                                      className="w-full text-center py-1 text-xs font-bold focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleItemFieldChange(item.id, 'quantity', (Number(item.quantity) || 1) + 1)}
                                      className="px-2 py-1 text-gray-500 hover:bg-gray-100 font-bold text-xs"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>

                                {/* Unit Price */}
                                <div className="col-span-4 sm:col-span-2">
                                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Price (Rs.)</label>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    value={item.price}
                                    onChange={(e) => handleItemFieldChange(item.id, 'price', parseFloat(e.target.value) || 0)}
                                    className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold focus:border-indigo-600 focus:outline-none"
                                  />
                                </div>

                                {/* GST Rate */}
                                <div className="col-span-3 sm:col-span-2">
                                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">GST Rate</label>
                                  <select
                                    value={item.taxRate}
                                    onChange={(e) => handleItemFieldChange(item.id, 'taxRate', parseFloat(e.target.value) || 0)}
                                    className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold focus:border-indigo-600 focus:outline-none"
                                  >
                                    <option value="0">0%</option>
                                    <option value="5">5%</option>
                                    <option value="12">12%</option>
                                    <option value="18">18%</option>
                                    <option value="28">28%</option>
                                  </select>
                                </div>

                                {/* Row Total & Delete */}
                                <div className="col-span-1 flex items-center justify-end pt-3">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(item.id)}
                                    disabled={formData.items.length <= 1}
                                    className="text-gray-400 hover:text-rose-600 disabled:opacity-20 transition-colors p-1"
                                    title="Remove line item"
                                  >
                                    <i className="fas fa-trash-alt text-xs"></i>
                                  </button>
                                </div>
                              </div>

                              {/* Row Total Substrip */}
                              <div className="flex justify-between items-center text-[11px] text-gray-500 pt-1 border-t border-gray-200/50">
                                <span>Item Tax: <strong>Rs. {itemTax.toFixed(2)}</strong> ({item.taxRate}% GST)</span>
                                <span className="font-bold text-gray-900">
                                  Line Total: Rs. {(itemTotal + itemTax).toFixed(2)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Add Item Trigger */}
                      <button
                        type="button"
                        onClick={handleAddItem}
                        className="mt-3 w-full py-2 bg-indigo-50/60 hover:bg-indigo-100/70 border border-dashed border-indigo-300 text-indigo-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <i className="fas fa-plus text-xs"></i>
                        <span>Add New Line Item</span>
                      </button>
                    </div>

                    {/* 4. Ledger & Financial Adjustments */}
                    <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs space-y-3">
                      <div className="flex items-center space-x-2 mb-2 pb-2 border-b border-gray-100">
                        <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">4</span>
                        <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Discounts, Taxes & Grand Total</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Left: Adjustments Controls */}
                        <div className="space-y-3">
                          {/* Discount Input with % / Fixed Mode */}
                          <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Commercial Discount</label>
                            <div className="flex rounded-xl overflow-hidden border border-gray-200">
                              <div className="flex bg-gray-100 p-0.5">
                                <button
                                  type="button"
                                  onClick={() => setFormData(prev => ({ ...prev, discountType: 'percent' }))}
                                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                                    formData.discountType === 'percent' ? 'bg-white shadow-2xs text-indigo-600' : 'text-gray-500'
                                  }`}
                                >
                                  %
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setFormData(prev => ({ ...prev, discountType: 'fixed' }))}
                                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                                    formData.discountType === 'fixed' ? 'bg-white shadow-2xs text-indigo-600' : 'text-gray-500'
                                  }`}
                                >
                                  Rs.
                                </button>
                              </div>
                              <input
                                type="number"
                                min="0"
                                value={formData.discountValue}
                                onChange={(e) => setFormData(prev => ({ ...prev, discountValue: e.target.value }))}
                                placeholder="0"
                                className="w-full px-3 py-1.5 text-xs font-bold focus:outline-none"
                              />
                            </div>
                          </div>

                          {/* Shipping / Logistics */}
                          <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Shipping / Delivery Charges (Rs.)</label>
                            <input
                              type="number"
                              min="0"
                              value={formData.shippingCharges}
                              onChange={(e) => setFormData(prev => ({ ...prev, shippingCharges: e.target.value }))}
                              placeholder="0.00"
                              className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-indigo-600 focus:outline-none"
                            />
                          </div>

                          {/* Round Off Toggle */}
                          <div className="flex items-center space-x-2 pt-1">
                            <input
                              type="checkbox"
                              id="roundOffCheck"
                              checked={formData.roundOff}
                              onChange={(e) => setFormData(prev => ({ ...prev, roundOff: e.target.checked }))}
                              className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                            />
                            <label htmlFor="roundOffCheck" className="text-xs font-semibold text-gray-700 cursor-pointer">
                              Auto-round off to nearest rupee ({roundOffDiff >= 0 ? `+Rs. ${roundOffDiff.toFixed(2)}` : `-Rs. ${Math.abs(roundOffDiff).toFixed(2)}`})
                            </label>
                          </div>
                        </div>

                        {/* Right: Summary Ledger */}
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs space-y-1.5">
                          <div className="flex justify-between text-gray-600">
                            <span>Subtotal (Taxable):</span>
                            <span>Rs. {subtotalAmount.toFixed(2)}</span>
                          </div>

                          {discountAmount > 0 && (
                            <div className="flex justify-between text-rose-600 font-bold">
                              <span>Discount Applied:</span>
                              <span>-Rs. {discountAmount.toFixed(2)}</span>
                            </div>
                          )}

                          <div className="flex justify-between text-gray-600">
                            <span>CGST (Central Tax):</span>
                            <span>Rs. {cgstAmount.toFixed(2)}</span>
                          </div>

                          <div className="flex justify-between text-gray-600">
                            <span>SGST (State Tax):</span>
                            <span>Rs. {sgstAmount.toFixed(2)}</span>
                          </div>

                          {shippingAmount > 0 && (
                            <div className="flex justify-between text-gray-600">
                              <span>Shipping Charges:</span>
                              <span>+Rs. {shippingAmount.toFixed(2)}</span>
                            </div>
                          )}

                          <div className="pt-2 border-t border-slate-300 flex justify-between items-center text-sm font-bold text-gray-900">
                            <span>Grand Total:</span>
                            <span className="text-base text-indigo-700 font-black">
                              Rs. {finalGrandTotal.toFixed(2)}
                            </span>
                          </div>

                          <div className="text-[10px] text-gray-400 italic pt-1 border-t border-dashed border-slate-200">
                            {formatAmountInWords(finalGrandTotal)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 5. Notes & Terms */}
                    <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Customer Notes</label>
                        <textarea
                          rows="2"
                          value={formData.notes}
                          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none resize-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">Terms & Conditions</label>
                        <textarea
                          rows="2"
                          value={formData.terms}
                          onChange={(e) => setFormData(prev => ({ ...prev, terms: e.target.value }))}
                          className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none resize-none"
                        />
                      </div>
                    </div>

                  </div>
                )}

                {/* RIGHT: Live WYSIWYG Tax Invoice Document Preview (Visible in 'split' and 'preview' views) */}
                {(studioView === 'split' || studioView === 'preview') && (
                  <div className={`${studioView === 'split' ? 'lg:col-span-5' : 'w-full'} h-full overflow-y-auto`}>
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-6 font-sans text-xs space-y-4">
                      {/* Paper Accent Line */}
                      <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-sky-500 to-indigo-800 rounded-full"></div>

                      {/* Document Header */}
                      <div className="flex justify-between items-start pb-3 border-b border-gray-200">
                        <div>
                          <h2 className="text-base font-extrabold text-gray-900 tracking-tight">
                            {user?.organizationName || 'VANIJYA SETU STORE'}
                          </h2>
                          <p className="text-[10px] text-gray-500">{user?.organizationType || 'Retail & Wholesale'}</p>
                          <p className="text-[10px] text-gray-500">{user?.email || 'billing@vanijyasetu.com'}</p>
                          <p className="text-[10px] text-gray-500">{user?.phone || '+91 98765 43210'}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                            TAX INVOICE
                          </span>
                          <p className="font-mono font-bold text-sm text-gray-900 mt-1">
                            #{formData.invoiceId || 'INV-DRAFT'}
                          </p>
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider mt-1 ${
                            getStatusBadgeClass(formData.status)
                          }`}>
                            {formData.status.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {/* Billed To & Dates Strip */}
                      <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50/80 rounded-xl border border-gray-100">
                        <div>
                          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5">Billed To:</span>
                          <p className="font-bold text-gray-900 text-xs">{formData.customer || 'Valued Client'}</p>
                          {formData.customerPhone && <p className="text-[10px] text-gray-600">{formData.customerPhone}</p>}
                          {formData.customerAddress && <p className="text-[10px] text-gray-500 truncate">{formData.customerAddress}</p>}
                          {formData.customerGstin && <p className="text-[10px] font-mono text-indigo-700 font-bold">GSTIN: {formData.customerGstin}</p>}
                        </div>
                        <div className="text-right space-y-0.5">
                          <div>
                            <span className="text-[9px] text-gray-400 uppercase">Invoice Date: </span>
                            <span className="font-bold text-gray-800">{formData.date || 'Today'}</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-gray-400 uppercase">Due Date: </span>
                            <span className="font-bold text-indigo-700">{formData.dueDate || 'On Receipt'}</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-gray-400 uppercase">Payment: </span>
                            <span className="font-bold uppercase text-[10px] text-gray-700">{(formData.paymentMethod || 'bank').replace('_', ' ')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Preview Items Table */}
                      <div className="overflow-hidden rounded-xl border border-gray-200">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-gray-100 text-[10px] font-bold text-gray-600 uppercase border-b border-gray-200">
                            <tr>
                              <th className="py-2 px-2.5">Item</th>
                              <th className="py-2 px-1 text-center">Qty</th>
                              <th className="py-2 px-2 text-right">Price</th>
                              <th className="py-2 px-2 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {formData.items.map((it, idx) => (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="py-2 px-2.5 font-medium text-gray-900 max-w-[140px] truncate">
                                  {it.name || 'Sample Item'}
                                </td>
                                <td className="py-2 px-1 text-center font-bold text-gray-700">
                                  {it.quantity || 1}
                                </td>
                                <td className="py-2 px-2 text-right text-gray-600">
                                  Rs. {Number(it.price || 0).toFixed(2)}
                                </td>
                                <td className="py-2 px-2 text-right font-bold text-gray-900">
                                  Rs. {((Number(it.quantity) || 1) * (Number(it.price) || 0)).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Preview Financial Ledger */}
                      <div className="space-y-1 text-[11px] pt-1 border-t border-gray-200">
                        <div className="flex justify-between text-gray-600">
                          <span>Subtotal:</span>
                          <span>Rs. {subtotalAmount.toFixed(2)}</span>
                        </div>
                        {discountAmount > 0 && (
                          <div className="flex justify-between text-rose-600 font-bold">
                            <span>Discount:</span>
                            <span>-Rs. {discountAmount.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-gray-600">
                          <span>CGST (Central):</span>
                          <span>Rs. {cgstAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>SGST (State):</span>
                          <span>Rs. {sgstAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm font-black text-gray-900 pt-2 border-t border-gray-300">
                          <span>Net Payable:</span>
                          <span className="text-indigo-700">Rs. {finalGrandTotal.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Dynamic Payment QR Box */}
                      <div className="p-3 bg-indigo-50/60 border border-indigo-200/80 rounded-xl flex items-center space-x-3">
                        <img
                          src={getQrCodeImageUrl(
                            generateUpiString({
                              vpa: getOrgUpiVpa(),
                              name: user?.organizationName || 'Merchant',
                              amount: finalGrandTotal,
                              invoiceId: formData.invoiceId || 'INV'
                            }),
                            70
                          )}
                          alt="UPI QR Preview"
                          className="w-14 h-14 bg-white rounded-lg border border-indigo-200 p-0.5"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = generateOfflineQrDataUrl(
                              generateUpiString({
                                vpa: getOrgUpiVpa(),
                                name: user?.organizationName || 'Merchant',
                                amount: finalGrandTotal,
                                invoiceId: formData.invoiceId || 'INV'
                              }),
                              70
                            );
                          }}
                        />
                        <div className="text-[10px] space-y-0.5">
                          <p className="font-bold text-indigo-900">Scan to Pay via UPI</p>
                          <p className="font-mono text-gray-600">{getOrgUpiVpa()}</p>
                          <p className="text-gray-400">BHIM • PhonePe • GPay • Paytm</p>
                        </div>
                      </div>

                      {/* Signatory line */}
                      <div className="pt-4 flex justify-between items-end text-[10px] text-gray-400">
                        <div>
                          <p className="font-bold text-gray-600">Customer Terms:</p>
                          <p className="max-w-[200px] truncate">{formData.terms}</p>
                        </div>
                        <div className="text-right">
                          <div className="h-6 border-b border-gray-300 mb-1 w-28 ml-auto"></div>
                          <span className="font-bold text-gray-700">Authorized Signatory</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Studio Bottom Action Footer */}
            <div className="px-6 py-3.5 bg-white border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setEditingInvoice(null);
                }}
                className="w-full sm:w-auto px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Cancel / Discard
              </button>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                {/* Save Draft */}
                <button
                  type="button"
                  onClick={() => handleSaveInvoice('draft')}
                  className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <i className="fas fa-file-alt text-gray-500"></i>
                  <span>Save as Draft</span>
                </button>

                {/* Save & WhatsApp */}
                <button
                  type="button"
                  onClick={() => handleSaveInvoice('share_whatsapp')}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <i className="fab fa-whatsapp"></i>
                  <span>Save & WhatsApp</span>
                </button>

                {/* Save & Direct PDF Download */}
                <button
                  type="button"
                  onClick={() => handleSaveInvoice('download_pdf')}
                  className="px-3.5 py-2 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-md cursor-pointer"
                  title="Save invoice and instantly download PDF to PC"
                >
                  <i className="fas fa-file-pdf text-red-400"></i>
                  <span>Save & Download PDF</span>
                </button>

                {/* Primary Save */}
                <button
                  type="button"
                  onClick={() => handleSaveInvoice('save')}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-md shadow-indigo-100 cursor-pointer"
                >
                  <i className="fas fa-check-circle"></i>
                  <span>{editingInvoice ? 'Update Invoice' : 'Create Invoice'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Customer Sub-modal */}
      {showQuickCustomerModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 relative z-[101]">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">Quick Register Client</h3>
                <p className="text-xs text-gray-500">Add client details directly into the invoice studio</p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickCustomerModal(false)}
                className="w-7 h-7 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-xs"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleQuickCustomerSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Customer / Business Name *</label>
                <input
                  type="text"
                  value={quickCustomerData.name}
                  onChange={(e) => setQuickCustomerData(prev => ({ ...prev, name: e.target.value }))}
                  required
                  placeholder="e.g. Apex Technologies Ltd"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Mobile / Phone</label>
                  <input
                    type="text"
                    value={quickCustomerData.phone}
                    onChange={(e) => setQuickCustomerData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">GSTIN (Optional)</label>
                  <input
                    type="text"
                    value={quickCustomerData.gstin}
                    onChange={(e) => setQuickCustomerData(prev => ({ ...prev, gstin: e.target.value.toUpperCase() }))}
                    placeholder="27ABCDE1234F1Z5"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={quickCustomerData.email}
                  onChange={(e) => setQuickCustomerData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="accounts@apex.com"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Billing Address</label>
                <input
                  type="text"
                  value={quickCustomerData.address}
                  onChange={(e) => setQuickCustomerData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Industrial Area, Phase 2, Mumbai"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickCustomerModal(false)}
                  className="flex-1 py-2 px-3 border border-gray-300 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100"
                >
                  Register & Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPI QR Payment Collection Modal */}
      {upiModalInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 text-center animate-fadeIn">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Instant UPI Payment
              </span>
              <button 
                type="button"
                onClick={() => setUpiModalInvoice(null)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
            </div>

            <h3 className="text-2xl font-extrabold text-gray-900 mb-0.5">
              {formatCurrency(upiModalInvoice.amount)}
            </h3>
            <p className="text-xs text-gray-500 mb-4 truncate">
              Invoice #{upiModalInvoice.id} • {upiModalInvoice.customer}
            </p>

            {/* Rendered QR Code */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl inline-block mx-auto mb-4 shadow-2xs">
              <img
                src={getQrCodeImageUrl(
                  generateUpiString({
                    vpa: getOrgUpiVpa(),
                    name: user?.organizationName || 'Merchant',
                    amount: upiModalInvoice.amount,
                    invoiceId: upiModalInvoice.id
                  }),
                  200
                )}
                alt="UPI Payment QR Code"
                className="w-44 h-44 mx-auto rounded-lg"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = generateOfflineQrDataUrl(
                    generateUpiString({
                      vpa: getOrgUpiVpa(),
                      name: user?.organizationName || 'Merchant',
                      amount: upiModalInvoice.amount,
                      invoiceId: upiModalInvoice.id
                    }),
                    200
                  );
                }}
              />
              <div className="flex items-center justify-center space-x-2 mt-2 text-[10px] font-bold text-indigo-700">
                <i className="fas fa-mobile-alt"></i>
                <span>GPay • PhonePe • Paytm • BHIM</span>
              </div>
            </div>

            {/* VPA copy strip */}
            <div className="flex items-center justify-between p-2.5 bg-gray-50 border border-gray-200 rounded-xl mb-4 text-xs">
              <span className="font-mono text-gray-700 truncate mr-2 font-semibold">{getOrgUpiVpa()}</span>
              <button
                type="button"
                onClick={() => handleCopyVpa(getOrgUpiVpa())}
                className="px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 rounded-lg font-bold text-[11px] transition-colors flex items-center space-x-1 cursor-pointer"
              >
                <i className={`fas ${copiedVpa ? 'fa-check text-green-600' : 'fa-copy'}`}></i>
                <span>{copiedVpa ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Action buttons */}
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => handleShareWhatsApp(upiModalInvoice)}
                className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
              >
                <i className="fab fa-whatsapp"></i>
                <span>WhatsApp</span>
              </button>
              {upiModalInvoice.status !== 'paid' && (
                <button
                  type="button"
                  onClick={() => handleMarkAsPaid(upiModalInvoice)}
                  className="flex-1 py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <i className="fas fa-check-circle"></i>
                  <span>Mark Paid</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {invoices.length === 0 && !showModal && (
        <div className="text-center py-12">
          <i className="fas fa-receipt text-6xl text-gray-300 mb-4"></i>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No invoices yet</h3>
          <p className="text-gray-600 mb-6">Create your first invoice to get started</p>
          <button 
            onClick={openNewModal}
            className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors"
          >
            Create First Invoice
          </button>
        </div>
      )}
    </div>
  );
};

export default InvoicesPage;
