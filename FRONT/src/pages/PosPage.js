import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { generateUpiString, getQrCodeImageUrl, generateOfflineQrDataUrl } from '../utils/qrCodeGenerator';
import { downloadThermalReceiptPdf } from '../utils/pdfGenerator';

const PosPage = () => {
  const { user } = useAuth();
  const { products = [], customers = [], receipts = [], checkoutPosSale, updateReceipt, deleteReceipt, addActivity, settings } = useData();

  const [activeTab, setActiveTab] = useState('register'); // 'register' | 'receipts'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(() => settings?.cashier?.defaultPaymentMethod || 'cash');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [cashTendered, setCashTendered] = useState('');
  const [completedSale, setCompletedSale] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (settings?.cashier?.defaultPaymentMethod && cart.length === 0) {
      setPaymentMethod(settings.cashier.defaultPaymentMethod);
    }
  }, [settings, cart.length]);

  // Receipts tab filters & edit state
  const [receiptSearch, setReceiptSearch] = useState('');
  const [receiptPaymentFilter, setReceiptPaymentFilter] = useState('all');
  const [receiptDateFilter, setReceiptDateFilter] = useState('all'); // 'all' | 'today' | 'yesterday' | 'week'
  const [receiptSort, setReceiptSort] = useState('newest'); // 'newest' | 'oldest' | 'highest'
  const [editingReceipt, setEditingReceipt] = useState(null);
  const [editFormData, setEditFormData] = useState({
    customer: '',
    phone: '',
    paymentMethod: 'cash',
    cashTendered: 0,
    notes: ''
  });

  const barcodeInputRef = useRef(null);

  // Auto-focus barcode/search input on mount
  useEffect(() => {
    barcodeInputRef.current?.focus();
  }, []);

  const categories = ['all', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))];

  const filteredProducts = products.filter(p => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = !searchTerm || (
      (p.name && p.name.toLowerCase().includes(term)) ||
      (p.sku && p.sku.toLowerCase().includes(term)) ||
      (p.barcode && p.barcode.toLowerCase().includes(term))
    );
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Handle barcode / enter key auto-add
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && filteredProducts.length === 1) {
      e.preventDefault();
      addToCart(filteredProducts[0]);
      setSearchTerm('');
    }
  };

  const addToCart = (product) => {
    if ((product.quantity || 0) <= 0) {
      alert(`"${product.name}" is currently out of stock!`);
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.cartQty >= (product.quantity || 0)) {
          alert(`Cannot add more than available stock (${product.quantity})`);
          return prev;
        }
        return prev.map(item => item.id === product.id ? { ...item, cartQty: item.cartQty + 1 } : item);
      }
      return [...prev, { ...product, cartQty: 1 }];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === productId) {
          const newQty = item.cartQty + delta;
          if (newQty <= 0) return null;
          if (newQty > (item.quantity || 0)) {
            alert(`Maximum available stock reached (${item.quantity})`);
            return item;
          }
          return { ...item, cartQty: newQty };
        }
        return item;
      }).filter(Boolean);
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscountPercent(0);
    setPaymentMethod(settings?.cashier?.defaultPaymentMethod || 'cash');
    setCashTendered('');
  };

  // Financial calculations
  const subtotal = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * item.cartQty), 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const rawTotal = Math.max(0, subtotal - discountAmount);
  const totalAmount = settings?.cashier?.autoRoundTotal ? Math.round(rawTotal) : rawTotal;

  const numCashTendered = parseFloat(cashTendered);
  const changeDue = !isNaN(numCashTendered) ? numCashTendered - totalAmount : 0;

  const getOrgUpiVpa = () => {
    if (settings?.admin?.upiId) return settings.admin.upiId;
    const orgName = user?.organizationName || 'invo.pos';
    const cleanUpiHandle = orgName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'merchant';
    return `${cleanUpiHandle}@invo.upi`;
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Cart is empty. Add products to proceed with checkout.');
      return;
    }

    if (paymentMethod === 'cash' && cashTendered !== '' && numCashTendered < totalAmount) {
      if (!window.confirm(`Cash received (Rs. ${numCashTendered.toFixed(2)}) is less than total amount (Rs. ${totalAmount.toFixed(2)}). Proceed anyway?`)) {
        return;
      }
    }

    setIsProcessing(true);
    try {
      const saleResult = await checkoutPosSale({
        customer: customerName.trim() || 'Retail Walk-in Customer',
        phone: customerPhone.trim(),
        paymentMethod,
        items: cart,
        subtotal,
        discount: discountAmount,
        total: totalAmount,
        cashTendered: !isNaN(numCashTendered) ? numCashTendered : totalAmount,
        changeDue: changeDue > 0 ? changeDue : 0
      });

      const fullReceiptObj = {
        ...saleResult,
        cartItems: [...cart],
        items: [...cart],
        subtotal,
        discountAmount,
        totalAmount,
        total: totalAmount,
        cashTendered: !isNaN(numCashTendered) ? numCashTendered : totalAmount,
        changeDue: changeDue > 0 ? changeDue : 0,
        cashier: user?.name || 'Cashier',
        timestamp: new Date().toLocaleString('en-IN'),
        paymentMethod
      };

      setCompletedSale(fullReceiptObj);

      // Directly auto-download thermal receipt PDF to PC without browser print popup
      try {
        downloadThermalReceiptPdf(fullReceiptObj, user?.organizationName);
      } catch (pdfErr) {
        console.error('Auto download thermal PDF failed:', pdfErr);
      }

      // Play POS checkout audio chime if sound effects enabled
      if (settings?.cashier?.soundEffectsEnabled ?? true) {
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.setValueAtTime(587.33, ctx.currentTime);
            osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.35);
          }
        } catch (audioErr) {}
      }

      clearCart();
    } catch (e) {
      console.error('POS Checkout failed:', e);
      alert('Checkout error. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // --- Receipts Filtering & Analytics ---
  const filteredReceipts = receipts
    .filter(rec => {
      const q = receiptSearch.toLowerCase();
      const matchesSearch = !receiptSearch || (
        (rec.id && rec.id.toLowerCase().includes(q)) ||
        (rec.customer && rec.customer.toLowerCase().includes(q)) ||
        (rec.phone && rec.phone.toLowerCase().includes(q)) ||
        (rec.items && rec.items.some(it => (it.name || it.item_name || '').toLowerCase().includes(q)))
      );

      const matchesPayment = receiptPaymentFilter === 'all' || rec.paymentMethod === receiptPaymentFilter;

      let matchesDate = true;
      if (receiptDateFilter !== 'all') {
        const todayStr = new Date().toISOString().split('T')[0];
        const recDate = rec.date || (rec.timestamp ? rec.timestamp.split(' ')[0] : '');
        if (receiptDateFilter === 'today') {
          matchesDate = recDate === todayStr;
        } else if (receiptDateFilter === 'yesterday') {
          const yestStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];
          matchesDate = recDate === yestStr;
        } else if (receiptDateFilter === 'week') {
          const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
          matchesDate = recDate >= sevenDaysAgo;
        }
      }

      return matchesSearch && matchesPayment && matchesDate;
    })
    .sort((a, b) => {
      if (receiptSort === 'highest') return (b.total || 0) - (a.total || 0);
      if (receiptSort === 'oldest') return (a.id || '').localeCompare(b.id || '');
      return (b.id || '').localeCompare(a.id || ''); // newest first
    });

  const totalReceiptsRevenue = filteredReceipts.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  const totalCashCollected = filteredReceipts
    .filter(r => r.paymentMethod === 'cash')
    .reduce((sum, r) => sum + (Number(r.cashTendered || r.total) || 0), 0);
  const totalChangeGiven = filteredReceipts
    .filter(r => r.paymentMethod === 'cash')
    .reduce((sum, r) => sum + (Number(r.changeDue) || 0), 0);
  const totalUpiRevenue = filteredReceipts
    .filter(r => r.paymentMethod === 'upi')
    .reduce((sum, r) => sum + (Number(r.total) || 0), 0);

  const handleOpenEditReceipt = (rec) => {
    setEditingReceipt(rec);
    setEditFormData({
      customer: rec.customer || '',
      phone: rec.phone || '',
      paymentMethod: rec.paymentMethod || 'cash',
      cashTendered: rec.cashTendered !== undefined ? rec.cashTendered : rec.total,
      notes: rec.notes || ''
    });
  };

  const handleSaveEditReceipt = (e) => {
    e.preventDefault();
    if (!editingReceipt) return;

    const newCashTendered = Number(editFormData.cashTendered) || Number(editingReceipt.total);
    const newChangeDue = editFormData.paymentMethod === 'cash' ? Math.max(0, newCashTendered - Number(editingReceipt.total)) : 0;

    updateReceipt(editingReceipt.id, {
      customer: editFormData.customer.trim() || 'Retail Walk-in Customer',
      phone: editFormData.phone.trim(),
      paymentMethod: editFormData.paymentMethod,
      cashTendered: newCashTendered,
      changeDue: newChangeDue,
      notes: editFormData.notes.trim()
    });

    setEditingReceipt(null);
  };

  const handleDeleteReceipt = (receiptId) => {
    if (window.confirm(`Are you sure you want to delete Receipt #${receiptId}?`)) {
      deleteReceipt(receiptId);
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
              <i className="fas fa-bolt text-emerald-600"></i>
              <span>High-Speed Counter Terminal</span>
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-600 font-semibold">{user?.organizationName}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Point of Sale (POS) & Receipts
          </h1>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-gray-500 font-medium">Cashier: <strong>{user?.name || 'Staff'}</strong></span>
          {activeTab === 'register' && (
            <button
              type="button"
              onClick={clearCart}
              disabled={cart.length === 0}
              className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 hover:text-rose-600 text-xs font-semibold rounded-xl shadow-2xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>

      {/* Tabs Switcher: Billing Counter vs Receipts & Sales History */}
      <div className="flex items-center space-x-3 mb-6 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`py-2 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'register'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <i className="fas fa-cash-register"></i>
          <span>Billing Counter</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('receipts')}
          className={`py-2 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all cursor-pointer ${
            activeTab === 'receipts'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          <i className="fas fa-receipt"></i>
          <span>Receipts & Order History</span>
          <span className={`px-2 py-0.5 rounded-full text-xs font-black ${
            activeTab === 'receipts' ? 'bg-white text-indigo-700' : 'bg-indigo-50 text-indigo-700'
          }`}>
            {receipts.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Billing Counter Register */}
      {activeTab === 'register' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full min-w-0">
          {/* Left Side: Product Catalog (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col space-y-4 min-w-0">
          {/* Search Input */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
            <div className="relative">
              <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
              <input
                ref={barcodeInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search products by name or SKU (Press Enter to add)..."
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 focus:bg-white focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-xs sm:text-sm font-semibold transition-all"
              />
            </div>

            {/* Categories */}
            <div className="flex items-center space-x-2 overflow-x-auto mt-3 pb-1">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  {cat === 'all' ? 'All Products' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 min-w-0 max-h-[600px] overflow-y-auto pr-1">
            {filteredProducts.map(prod => {
              const inStock = (prod.quantity || 0) > 0;
              const cartItem = cart.find(c => c.id === prod.id);

              return (
                <div
                  key={prod.id}
                  onClick={() => addToCart(prod)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    inStock
                      ? 'bg-white hover:bg-indigo-50/50 hover:border-indigo-300 border-gray-200 shadow-2xs hover:shadow-xs'
                      : 'bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start mb-1.5">
                      <span className="text-[10px] font-mono font-bold text-gray-400">{prod.sku}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                        inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {inStock ? `${prod.quantity} in stock` : 'Out of stock'}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug">{prod.name}</h4>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                    <span className="text-xs font-extrabold text-indigo-700">Rs. {prod.price}</span>
                    {cartItem ? (
                      <span className="px-2 py-0.5 bg-indigo-600 text-white text-[11px] font-bold rounded-lg">
                        {cartItem.cartQty} in cart
                      </span>
                    ) : (
                      <span className="w-6 h-6 rounded-lg bg-gray-100 group-hover:bg-indigo-600 text-gray-700 flex items-center justify-center text-xs">
                        <i className="fas fa-plus"></i>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Cart & Checkout Ledger (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-100 shadow-xs p-5 flex flex-col justify-between min-w-0">
          <div>
            {/* Customer Inputs */}
            <div className="mb-4 space-y-2 pb-4 border-b border-gray-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Customer Details</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Customer Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="tel"
                  placeholder="Mobile (For WhatsApp)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Cart Items List */}
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Cart Items ({cart.length})</h3>
              <span className="text-xs font-semibold text-gray-500">Units: {cart.reduce((s, i) => s + i.cartQty, 0)}</span>
            </div>

            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 mb-4">
              {cart.map(item => (
                <div key={item.id} className="p-2.5 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between text-xs">
                  <div className="min-w-0 flex-1 mr-2">
                    <p className="font-bold text-gray-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-gray-500">Rs. {item.price} each</p>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center space-x-1.5 mr-3">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -1)}
                      className="w-6 h-6 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 flex items-center justify-center font-bold"
                    >
                      -
                    </button>
                    <span className="w-5 text-center font-bold text-gray-900">{item.cartQty}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                      className="w-6 h-6 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 flex items-center justify-center font-bold"
                    >
                      +
                    </button>
                  </div>

                  <span className="font-bold text-gray-900 w-16 text-right">
                    Rs. {(item.price * item.cartQty).toFixed(2)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    className="ml-2 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <i className="fas fa-trash text-xs"></i>
                  </button>
                </div>
              ))}

              {cart.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <i className="fas fa-shopping-basket text-3xl mb-2 text-gray-300"></i>
                  <p className="text-xs">No items added to cart yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Checkout & Tender Summary */}
          <div className="pt-3 border-t border-gray-100 space-y-3">
            {/* Discount selector */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600 font-medium">Discount:</span>
              <div className="flex items-center space-x-1">
                {[0, 5, 10, 15].map(pct => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDiscountPercent(pct)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                      discountPercent === pct ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method Selector */}
            <div>
              <span className="block text-xs font-semibold text-gray-600 mb-1.5">Payment Tender:</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'cash', label: 'Cash', icon: 'fa-money-bill-wave' },
                  { id: 'upi', label: 'Instant UPI', icon: 'fa-qrcode' },
                  { id: 'card', label: 'Card / POS', icon: 'fa-credit-card' }
                ].map(tender => (
                  <button
                    key={tender.id}
                    type="button"
                    onClick={() => setPaymentMethod(tender.id)}
                    className={`py-2 px-1 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                      paymentMethod === tender.id
                        ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-700 shadow-2xs'
                        : 'bg-gray-50 border border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <i className={`fas ${tender.icon}`}></i>
                    <span>{tender.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Cash Received and Change Return Panel */}
            {paymentMethod === 'cash' && totalAmount > 0 && (
              <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-2.5 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-950 flex items-center">
                    <i className="fas fa-hand-holding-usd mr-1.5 text-emerald-600"></i>
                    Cash Received from Customer
                  </span>
                  {cashTendered !== '' && !isNaN(numCashTendered) && (
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      changeDue >= 0
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-red-100 text-red-700 border border-red-200'
                    }`}>
                      {changeDue >= 0 ? `Change: Rs. ${changeDue.toFixed(2)}` : `Short: Rs. ${Math.abs(changeDue).toFixed(2)}`}
                    </span>
                  )}
                </div>

                {/* Amount input */}
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    placeholder={`Enter cash given (e.g. ${Math.ceil(totalAmount)})`}
                    className="w-full pl-8 pr-7 py-2 bg-white border border-emerald-300 focus:border-emerald-600 rounded-xl focus:ring-2 focus:ring-emerald-200 text-sm font-bold text-gray-900 outline-none"
                  />
                  {cashTendered && (
                    <button
                      type="button"
                      onClick={() => setCashTendered('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs p-1"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  )}
                </div>

                {/* Quick denomination chips */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setCashTendered(totalAmount.toString())}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-lg text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                  >
                    Exact (₹{totalAmount.toFixed(0)})
                  </button>
                  {[
                    Math.ceil(totalAmount / 50) * 50,
                    Math.ceil(totalAmount / 100) * 100,
                    Math.ceil(totalAmount / 500) * 500
                  ]
                    .filter((val, idx, arr) => val > totalAmount && arr.indexOf(val) === idx)
                    .slice(0, 2)
                    .map(chip => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setCashTendered(chip.toString())}
                        className="px-2.5 py-1 bg-white hover:bg-emerald-100 border border-emerald-200 text-gray-700 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors shadow-2xs"
                      >
                        ₹{chip}
                      </button>
                    ))}
                  {[100, 200, 500, 2000]
                    .filter(note => note >= totalAmount)
                    .slice(0, 3)
                    .map(note => (
                      <button
                        key={`note-${note}`}
                        type="button"
                        onClick={() => setCashTendered(note.toString())}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                      >
                        ₹{note}
                      </button>
                    ))}
                </div>

                {/* Return Change or Shortfall Display banner */}
                {cashTendered !== '' && !isNaN(numCashTendered) && (
                  <div className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                    changeDue >= 0
                      ? 'bg-emerald-100/90 border-emerald-300 text-emerald-950 font-bold'
                      : 'bg-red-50 border-red-200 text-red-800 font-semibold'
                  }`}>
                    <span className="flex items-center">
                      <i className={`fas ${changeDue >= 0 ? 'fa-coins text-emerald-600' : 'fa-exclamation-circle text-red-500'} mr-1.5`}></i>
                      {changeDue >= 0 ? 'Change to Return Customer:' : 'Cash Shortage:'}
                    </span>
                    <span className={`text-base font-black ${changeDue >= 0 ? 'text-emerald-800' : 'text-red-600'}`}>
                      Rs. {Math.abs(changeDue).toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* In-Line UPI QR Preview if UPI Selected */}
            {paymentMethod === 'upi' && totalAmount > 0 && (
              <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex items-center justify-between animate-fadeIn">
                <div className="text-xs">
                  <p className="font-bold text-indigo-900">Scan to Pay via UPI</p>
                  <p className="text-[11px] font-mono text-indigo-700">{getOrgUpiVpa()}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">Customer scans with GPay/PhonePe</p>
                </div>
                <img
                  src={getQrCodeImageUrl(
                    generateUpiString({
                      vpa: getOrgUpiVpa(),
                      name: user?.organizationName || 'Merchant',
                      amount: totalAmount,
                      invoiceId: 'COUNTER'
                    }),
                    100
                  )}
                  alt="UPI QR"
                  className="w-14 h-14 rounded-lg border border-indigo-200 bg-white"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = generateOfflineQrDataUrl(
                      generateUpiString({
                        vpa: getOrgUpiVpa(),
                        name: user?.organizationName || 'Merchant',
                        amount: totalAmount,
                        invoiceId: 'COUNTER'
                      }),
                      100
                    );
                  }}
                />
              </div>
            )}

            {/* Total Row */}
            <div className="p-3 bg-slate-900 text-white rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Net Payable Amount</span>
                <p className="text-2xl font-black text-amber-400">Rs. {totalAmount.toFixed(2)}</p>
              </div>
              <button
                type="button"
                onClick={handleCheckout}
                disabled={cart.length === 0 || isProcessing}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                {isProcessing ? (
                  <span>Processing...</span>
                ) : (
                  <>
                    <i className="fas fa-arrow-circle-down"></i>
                    <span>Checkout & Download</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Tab 2: Receipts & Order History */}
      {activeTab === 'receipts' && (
        <div className="space-y-6 w-full min-w-0 animate-fadeIn">
          {/* Analytics Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500">Total Receipts</span>
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm font-bold">
                  <i className="fas fa-receipt"></i>
                </div>
              </div>
              <div className="text-2xl font-black text-gray-900">{filteredReceipts.length}</div>
              <div className="text-[11px] text-gray-400 mt-1">
                {receipts.length} total orders stored
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500">Gross Sales Volume</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm font-bold">
                  <i className="fas fa-coins"></i>
                </div>
              </div>
              <div className="text-2xl font-black text-emerald-700">Rs. {totalReceiptsRevenue.toFixed(2)}</div>
              <div className="text-[11px] text-emerald-600 font-medium mt-1">
                From {filteredReceipts.length} filtered transactions
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500">Cash In Counter</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-sm font-bold">
                  <i className="fas fa-money-bill-wave"></i>
                </div>
              </div>
              <div className="text-2xl font-black text-amber-700">Rs. {Math.max(0, totalCashCollected - totalChangeGiven).toFixed(2)}</div>
              <div className="text-[11px] text-gray-400 mt-1">
                Recv: Rs. {totalCashCollected.toFixed(2)} | Change: Rs. {totalChangeGiven.toFixed(2)}
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500">Digital / UPI Sales</span>
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-sm font-bold">
                  <i className="fas fa-qrcode"></i>
                </div>
              </div>
              <div className="text-2xl font-black text-sky-700">Rs. {totalUpiRevenue.toFixed(2)}</div>
              <div className="text-[11px] text-gray-400 mt-1">
                Direct to bank QR / VPA
              </div>
            </div>
          </div>

          {/* Filters & Search Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
              <input
                type="text"
                value={receiptSearch}
                onChange={(e) => setReceiptSearch(e.target.value)}
                placeholder="Search receipts by #ID, customer name, phone, item..."
                className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {receiptSearch && (
                <button
                  type="button"
                  onClick={() => setReceiptSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs cursor-pointer"
                >
                  <i className="fas fa-times-circle"></i>
                </button>
              )}
            </div>

            {/* Payment Method Filter */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-gray-500 whitespace-nowrap">Payment:</span>
              <select
                value={receiptPaymentFilter}
                onChange={(e) => setReceiptPaymentFilter(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:border-indigo-600"
              >
                <option value="all">All Modes</option>
                <option value="cash">Cash Only</option>
                <option value="upi">UPI / QR Only</option>
                <option value="card">Card Only</option>
              </select>
            </div>

            {/* Date Range Filter */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-gray-500 whitespace-nowrap">Date:</span>
              <select
                value={receiptDateFilter}
                onChange={(e) => setReceiptDateFilter(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:border-indigo-600"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="week">Last 7 Days</option>
              </select>
            </div>

            {/* Sort Filter */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-gray-500 whitespace-nowrap">Sort:</span>
              <select
                value={receiptSort}
                onChange={(e) => setReceiptSort(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none focus:border-indigo-600"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="highest">Highest Amount</option>
              </select>
            </div>

            {(receiptSearch || receiptPaymentFilter !== 'all' || receiptDateFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setReceiptSearch('');
                  setReceiptPaymentFilter('all');
                  setReceiptDateFilter('all');
                  setReceiptSort('newest');
                }}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Receipts Table */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            {filteredReceipts.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-2xl flex items-center justify-center mx-auto mb-3 text-2xl">
                  <i className="fas fa-receipt"></i>
                </div>
                <h4 className="text-base font-bold text-gray-800 mb-1">No Receipts Found</h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                  No sales match your search query or filter criteria. Complete counter sales in the Billing Counter tab to record receipts.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Go to Billing Counter
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Receipt #</th>
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Customer Details</th>
                      <th className="py-3 px-4">Items Summary</th>
                      <th className="py-3 px-4">Payment Tender</th>
                      <th className="py-3 px-4 text-right">Net Total</th>
                      <th className="py-3 px-4 text-center">Slip & Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {filteredReceipts.map(rec => {
                      const itemsList = rec.cartItems || rec.items || [];
                      const tender = (rec.paymentMethod || 'cash').toLowerCase();
                      return (
                        <tr key={rec.id} className="hover:bg-indigo-50/30 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                            #{rec.id}
                          </td>
                          <td className="py-3 px-4 text-gray-600 whitespace-nowrap">
                            <div>{rec.date || (rec.timestamp ? rec.timestamp.split(',')[0] : 'Today')}</div>
                            <div className="text-[10px] text-gray-400">{rec.timestamp ? rec.timestamp.split(',')[1] : ''}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-gray-900">{rec.customer || 'Retail Walk-in'}</div>
                            {rec.phone && <div className="text-[10px] text-gray-500"><i className="fas fa-phone-alt text-[9px] mr-1"></i>{rec.phone}</div>}
                          </td>
                          <td className="py-3 px-4">
                            <div className="text-gray-800 font-semibold">
                              {itemsList.length} item{itemsList.length !== 1 ? 's' : ''}
                            </div>
                            <div className="text-[10px] text-gray-500 max-w-[180px] truncate">
                              {itemsList.map(it => `${it.name || it.item_name} (x${it.cartQty || it.quantity || 1})`).join(', ')}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                              tender === 'cash' ? 'bg-emerald-100 text-emerald-800' :
                              tender === 'upi' ? 'bg-indigo-100 text-indigo-800' :
                              'bg-amber-100 text-amber-800'
                            }`}>
                              <i className={`mr-1 text-[9px] ${
                                tender === 'cash' ? 'fas fa-money-bill-wave' :
                                tender === 'upi' ? 'fas fa-qrcode' : 'fas fa-credit-card'
                              }`}></i>
                              {tender}
                            </span>
                            {tender === 'cash' && rec.cashTendered !== undefined && (
                              <div className="text-[10px] text-gray-500 mt-0.5">
                                Recv: Rs. {Number(rec.cashTendered).toFixed(2)} | Chg: Rs. {Number(rec.changeDue || 0).toFixed(2)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-gray-900 text-sm whitespace-nowrap">
                            Rs. {Number(rec.total || rec.totalAmount || rec.amount || 0).toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              {/* Direct Download Thermal Slip to PC */}
                              <button
                                type="button"
                                onClick={() => downloadThermalReceiptPdf(rec, user?.organizationName)}
                                title="Download 80mm Thermal Receipt PDF directly to PC"
                                className="px-2.5 py-1.5 bg-gray-900 hover:bg-black text-white rounded-lg text-xs font-bold transition-all flex items-center space-x-1 shadow-xs cursor-pointer"
                              >
                                <i className="fas fa-file-download text-amber-400"></i>
                                <span className="hidden sm:inline">Slip</span>
                              </button>

                              {/* Edit Receipt Data */}
                              <button
                                type="button"
                                onClick={() => handleOpenEditReceipt(rec)}
                                title="Edit Customer, Tender & Notes"
                                className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-all cursor-pointer"
                              >
                                <i className="fas fa-edit"></i>
                              </button>

                              {/* Delete Receipt */}
                              <button
                                type="button"
                                onClick={() => handleDeleteReceipt(rec.id)}
                                title="Delete Receipt Record"
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-bold transition-all cursor-pointer"
                              >
                                <i className="fas fa-trash-alt"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POS Thermal Slip Receipt Modal (Post Sale) */}
      {completedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 animate-fadeIn text-center">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 text-xl">
              <i className="fas fa-check"></i>
            </div>
            <h3 className="text-lg font-bold text-gray-900">Sale Completed!</h3>
            <p className="text-xs text-gray-500 mb-4">Stock adjusted & receipt #{completedSale.id} saved</p>

            {/* Thermal Receipt Preview Box */}
            <div className="p-4 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-left font-mono text-xs space-y-2 mb-4">
              <div className="text-center pb-2 border-b border-gray-300">
                <p className="font-bold text-sm uppercase">{user?.organizationName}</p>
                <p className="text-[10px] text-gray-500">{completedSale.timestamp}</p>
                <p className="text-[10px] font-bold">REC: #{completedSale.id}</p>
              </div>

              <div className="space-y-1 py-1 border-b border-gray-300">
                {(completedSale.cartItems || completedSale.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between text-[11px]">
                    <span className="truncate mr-2">{it.name} x{it.cartQty || it.quantity || 1}</span>
                    <span className="font-bold">Rs. {((it.price || 0) * (it.cartQty || it.quantity || 1)).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-1 flex justify-between font-bold text-sm">
                <span>TOTAL AMOUNT:</span>
                <span>Rs. {Number(completedSale.totalAmount || completedSale.total || 0).toFixed(2)}</span>
              </div>

              {completedSale.paymentMethod === 'cash' && (
                <div className="pt-1 border-t border-dashed border-gray-300 text-[11px] space-y-0.5">
                  <div className="flex justify-between text-gray-600">
                    <span>Cash Tendered:</span>
                    <span>Rs. {Number(completedSale.cashTendered || completedSale.totalAmount || completedSale.total).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-700">
                    <span>Change Returned:</span>
                    <span>Rs. {Number(completedSale.changeDue || 0).toFixed(2)}</span>
                  </div>
                </div>
              )}

              <div className="text-[10px] text-gray-500 text-center pt-2">
                Paid via {(completedSale.paymentMethod || 'cash').toUpperCase()} • Thank you!
              </div>
            </div>

            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => downloadThermalReceiptPdf(completedSale, user?.organizationName)}
                className="flex-1 py-2.5 px-3 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-md cursor-pointer"
              >
                <i className="fas fa-file-download text-amber-400"></i>
                <span>Download Slip</span>
              </button>
              <button
                type="button"
                onClick={() => setCompletedSale(null)}
                className="flex-1 py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                New Customer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Receipt Modal */}
      {editingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Edit Receipt #{editingReceipt.id}
                </h3>
                <p className="text-xs text-gray-500">
                  Update customer billing record, payment mode & notes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingReceipt(null)}
                className="w-7 h-7 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-xs cursor-pointer"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleSaveEditReceipt} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={editFormData.customer}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, customer: e.target.value }))}
                  placeholder="e.g. Retail Walk-in Customer / John Doe"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Customer Phone
                </label>
                <input
                  type="text"
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['cash', 'upi', 'card'].map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEditFormData(prev => ({ ...prev, paymentMethod: m }))}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold uppercase transition-all cursor-pointer ${
                        editFormData.paymentMethod === m
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {editFormData.paymentMethod === 'cash' && (
                <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-gray-700">Bill Total:</span>
                    <span className="font-bold text-gray-900">Rs. {Number(editingReceipt.total || 0).toFixed(2)}</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Cash Tendered / Received (Rs.)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.cashTendered}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, cashTendered: e.target.value }))}
                      className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-200"
                    />
                  </div>
                  <div className="flex justify-between items-center text-xs font-bold text-emerald-700 pt-1 border-t border-amber-200">
                    <span>Change Returned:</span>
                    <span>
                      Rs. {Math.max(0, (Number(editFormData.cashTendered) || 0) - Number(editingReceipt.total || 0)).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Notes / Remarks
                </label>
                <textarea
                  rows="2"
                  value={editFormData.notes}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional order comments or reference details..."
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReceipt(null)}
                  className="flex-1 py-2 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-indigo-100"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PosPage;
