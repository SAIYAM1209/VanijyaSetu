import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import ProductForm from '../components/ProductForm';
import SupplierForm from '../components/SupplierForm';
import StockAdjustment from '../components/StockAdjustment';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generatePdfHeader, generatePdfFooter, getTableStyles, formatCurrency, generateSummaryCards, generateSuppliersReport } from '../utils/pdfGenerator';

const InventoryPage = () => {
  const { 
    products = [], 
    suppliers = [], 
    purchaseOrders = [], 
    addProduct, 
    updateProduct, 
    deleteProduct, 
    addSupplier, 
    updateSupplier, 
    deleteSupplier, 
    addPurchaseOrder, 
    receivePurchaseOrder,
    addActivity,
    settings 
  } = useData();

  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  // Navigation & View State
  const [activeTab, setActiveTab] = useState('products'); // 'products' | 'suppliers' | 'po'
  const [layoutMode, setLayoutMode] = useState('grid'); // 'grid' | 'table'
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStockStatus, setFilterStockStatus] = useState('all'); // 'all' | 'healthy' | 'low' | 'out'
  const [sortBy, setSortBy] = useState('name_asc'); // 'name_asc' | 'stock_asc' | 'stock_desc' | 'price_desc' | 'value_desc'
  const [supplierFilterStatus, setSupplierFilterStatus] = useState('all'); // 'all' | 'active' | 'inactive'
  const [supplierSortBy, setSupplierSortBy] = useState('name_asc'); // 'name_asc' | 'items_desc' | 'rating_desc' | 'credit_desc'

  // Modals
  const [showProductForm, setShowProductForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showStockAdjustment, setShowStockAdjustment] = useState(false);
  const [stockAdjustmentProductId, setStockAdjustmentProductId] = useState(null);
  const [showPoModal, setShowPoModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  // PO Form State
  const [poFormData, setPoFormData] = useState({
    supplier: '',
    supplierId: '',
    productName: '',
    productId: '',
    quantity: 50,
    costPrice: 0,
    expectedDays: 7,
    notes: ''
  });

  useEffect(() => {
    const tab = searchParams.get('tab');
    const action = searchParams.get('action');
    if (tab === 'suppliers') {
      setActiveTab('suppliers');
    } else if (tab === 'po') {
      setActiveTab('po');
    } else if (tab === 'products') {
      setActiveTab('products');
    }

    if (action === 'add') {
      if (tab === 'suppliers') {
        setSelectedSupplier(null);
        setShowSupplierForm(true);
      } else {
        setSelectedProduct(null);
        setShowProductForm(true);
      }
    }
  }, [searchParams]);

  // Dynamic Categories derived entirely from real database records (No hardcoded static lists)
  const dynamicCategories = ['all', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))];

  // Stock Analytics Calculations
  const healthyProducts = products.filter(p => (Number(p.quantity) || 0) > (Number(p.reorderLevel) || 10));
  const lowStockProducts = products.filter(p => (Number(p.quantity) || 0) > 0 && (Number(p.quantity) || 0) <= (Number(p.reorderLevel) || 10));
  const outOfStockProducts = products.filter(p => (Number(p.quantity) || 0) <= 0);

  const totalRetailValuation = products.reduce((sum, p) => sum + ((Number(p.quantity) || 0) * (Number(p.price) || 0)), 0);
  const totalCostValuation = products.reduce((sum, p) => sum + ((Number(p.quantity) || 0) * (Number(p.costPrice) || (Number(p.price) * 0.7) || 0)), 0);
  const totalMarginProfit = totalRetailValuation - totalCostValuation;
  const averageMarginPercent = totalRetailValuation > 0 ? ((totalMarginProfit / totalRetailValuation) * 100).toFixed(1) : 0;

  // Filtered & Sorted Products
  const filteredProducts = products.filter(product => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch = !term || (
      (product.name && product.name.toLowerCase().includes(term)) ||
      (product.sku && product.sku.toLowerCase().includes(term)) ||
      (product.barcode && product.barcode.includes(term)) ||
      (product.description && product.description.toLowerCase().includes(term)) ||
      (product.category && product.category.toLowerCase().includes(term))
    );

    if (!matchesSearch) return false;

    if (filterCategory !== 'all' && product.category !== filterCategory) {
      return false;
    }

    const qty = Number(product.quantity) || 0;
    const reorder = Number(product.reorderLevel) || 10;

    if (filterStockStatus === 'healthy') return qty > reorder;
    if (filterStockStatus === 'low') return qty > 0 && qty <= reorder;
    if (filterStockStatus === 'out') return qty <= 0;

    return true;
  }).sort((a, b) => {
    if (sortBy === 'name_asc') {
      return (a.name || '').localeCompare(b.name || '');
    }
    if (sortBy === 'stock_asc') {
      return (Number(a.quantity) || 0) - (Number(b.quantity) || 0);
    }
    if (sortBy === 'stock_desc') {
      return (Number(b.quantity) || 0) - (Number(a.quantity) || 0);
    }
    if (sortBy === 'price_desc') {
      return (Number(b.price) || 0) - (Number(a.price) || 0);
    }
    if (sortBy === 'value_desc') {
      const valA = (Number(a.quantity) || 0) * (Number(a.price) || 0);
      const valB = (Number(b.quantity) || 0) * (Number(b.price) || 0);
      return valB - valA;
    }
    return 0;
  });

  // Filtered & Sorted Suppliers
  const filteredSuppliers = suppliers.filter(s => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch = !term || (
      (s.name && s.name.toLowerCase().includes(term)) ||
      (s.contactEmail && s.contactEmail.toLowerCase().includes(term)) ||
      (s.contactPhone && s.contactPhone.includes(term)) ||
      (s.contactPerson && s.contactPerson.toLowerCase().includes(term)) ||
      (s.gstin && s.gstin.toLowerCase().includes(term)) ||
      (s.address && s.address.toLowerCase().includes(term))
    );

    if (!matchesSearch) return false;

    if (supplierFilterStatus !== 'all') {
      const sStatus = (s.status || 'active').toLowerCase();
      if (sStatus !== supplierFilterStatus) return false;
    }

    return true;
  }).sort((a, b) => {
    if (supplierSortBy === 'name_asc') {
      return (a.name || '').localeCompare(b.name || '');
    }
    if (supplierSortBy === 'items_desc') {
      const countA = products.filter(p => String(p.supplierId) === String(a.id)).length;
      const countB = products.filter(p => String(p.supplierId) === String(b.id)).length;
      return countB - countA;
    }
    if (supplierSortBy === 'rating_desc') {
      return (Number(b.rating) || 5) - (Number(a.rating) || 5);
    }
    if (supplierSortBy === 'credit_desc') {
      return (Number(b.creditLimit) || 0) - (Number(a.creditLimit) || 0);
    }
    return 0;
  });

  // Stock Status Badge Helper
  const getStockStatusDetails = (quantity, reorderLevel) => {
    const qty = Number(quantity) || 0;
    const reorder = Number(reorderLevel) || 10;
    if (qty <= 0) {
      return {
        label: 'Out of Stock',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        dotClass: 'bg-rose-500',
        progressClass: 'bg-rose-500',
        percent: 0
      };
    }
    if (qty <= reorder) {
      const pct = Math.min(100, Math.round((qty / (reorder * 2)) * 100));
      return {
        label: 'Low Stock Alert',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
        dotClass: 'bg-amber-500',
        progressClass: 'bg-amber-500',
        percent: Math.max(15, pct)
      };
    }
    return {
      label: 'Healthy Stock',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500',
      progressClass: 'bg-emerald-500',
      percent: 100
    };
  };

  // Quick Inline Stock Adjustment (+/- delta)
  const handleQuickStockDelta = async (e, product, delta) => {
    e.stopPropagation();
    const currentQty = parseInt(product.quantity || 0, 10);
    const newQty = Math.max(0, currentQty + delta);
    try {
      await updateProduct(product.id, {
        ...product,
        quantity: newQty
      });
      addActivity?.({
        action: 'UPDATE',
        module: 'Inventory',
        details: `Quick adjusted stock for ${product.name} by ${delta > 0 ? `+${delta}` : delta} (New count: ${newQty})`
      });
    } catch (err) {
      console.error('Failed to quick adjust stock:', err);
    }
  };

  const openAdjustmentModal = (prod = null) => {
    setStockAdjustmentProductId(prod?.id || null);
    setShowStockAdjustment(true);
  };

  const openPoModal = (prod = null, sup = null) => {
    let targetSupplier = sup;
    if (!targetSupplier && prod && prod.supplierId) {
      targetSupplier = suppliers.find(s => String(s.id) === String(prod.supplierId));
    }
    if (!targetSupplier) {
      targetSupplier = suppliers[0] || null;
    }

    // Filter products supplied strictly by this target supplier
    const matchingProducts = targetSupplier
      ? products.filter(p => String(p.supplierId) === String(targetSupplier.id))
      : products;

    const chosenProduct = prod || matchingProducts[0] || products[0] || null;
    const cost = chosenProduct ? (Number(chosenProduct.costPrice) || Math.round(Number(chosenProduct.price) * 0.7)) : 100;

    const leadDays = Number(settings?.stockManager?.defaultPoLeadDays) || 7;
    const multiplier = Number(settings?.stockManager?.reorderQuantityMultiplier) || 3;
    const notesTemplate = settings?.stockManager?.defaultPoNotes || 'Stock replenishment order';

    setPoFormData({
      supplier: targetSupplier?.name || '',
      supplierId: targetSupplier?.id || '',
      productName: chosenProduct ? chosenProduct.name : '',
      productId: chosenProduct ? chosenProduct.id : '',
      quantity: chosenProduct ? Math.max(20, (Number(chosenProduct.reorderLevel) || 10) * multiplier) : 50,
      costPrice: cost,
      expectedDays: leadDays,
      notes: chosenProduct ? `${notesTemplate} for ${chosenProduct.name}` : notesTemplate
    });
    setShowPoModal(true);
  };

  const handlePoSupplierChange = (newSupplierName) => {
    const sup = suppliers.find(s => s.name === newSupplierName);
    const supId = sup ? sup.id : '';
    // Filter ONLY items supplied by this vendor
    const matchingProducts = products.filter(p => String(p.supplierId) === String(supId));
    const firstProduct = matchingProducts[0] || null;

    setPoFormData(prev => ({
      ...prev,
      supplier: newSupplierName,
      supplierId: supId,
      productName: firstProduct ? firstProduct.name : '',
      productId: firstProduct ? firstProduct.id : '',
      costPrice: firstProduct ? (Number(firstProduct.costPrice) || Math.round(Number(firstProduct.price) * 0.7)) : 0
    }));
  };

  const handleSubmitPo = (e) => {
    e.preventDefault();
    const today = new Date();
    const expectedDate = new Date(today.getTime() + (Number(poFormData.expectedDays) || 7) * 86400000).toISOString().split('T')[0];

    const newPo = {
      supplier: poFormData.supplier,
      supplierId: poFormData.supplierId,
      orderDate: today.toISOString().split('T')[0],
      expectedDate,
      status: 'ordered',
      amount: (Number(poFormData.quantity) || 1) * (Number(poFormData.costPrice) || 0),
      notes: poFormData.notes,
      items: [
        {
          name: poFormData.productName,
          productId: poFormData.productId,
          quantity: Number(poFormData.quantity) || 1,
          costPrice: Number(poFormData.costPrice) || 0
        }
      ]
    };

    addPurchaseOrder(newPo);
    setShowPoModal(false);
    setActiveTab('po');
  };

  const handleReceivePo = (poId) => {
    if (window.confirm('Confirm receipt of this Purchase Order shipment? This will automatically update warehouse inventory counts.')) {
      receivePurchaseOrder(poId);
    }
  };

  const handleExportPdf = () => {
    if (activeTab === 'suppliers') {
      generateSuppliersReport(filteredSuppliers, { user, products });
    } else {
      generateInventoryReport();
    }
  };

  const generateInventoryReport = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });
    const orgName = user?.organizationName || 'INVO Commercial Enterprise';

    const headerY = generatePdfHeader(doc, {
      title: 'Inventory Valuation & Stock Status Report',
      subtitle: `Total Products: ${filteredProducts.length} • Real-time DB Snapshot`,
      organization: orgName
    });

    const tableStartY = generateSummaryCards(doc, headerY + 2, [
      { label: 'Catalog SKUs', value: filteredProducts.length, color: 'indigo' },
      { label: 'Healthy Stock', value: healthyProducts.length, color: 'emerald' },
      { label: 'Low Stock Alerts', value: lowStockProducts.length, color: 'amber' },
      { label: 'Stock Valuation', value: formatCurrency(totalRetailValuation), color: 'indigo' }
    ]);

    const tableColumn = ["SKU", "Product Name", "Category", "Stock", "Unit Price", "Total Valuation"];
    const tableRows = filteredProducts.map(p => {
      const qty = Number(p.quantity) || 0;
      const price = Number(p.price) || 0;
      return [
        p.sku || 'N/A',
        p.name || 'N/A',
        p.category || 'General',
        `${qty} ${p.unit || 'pcs'}`,
        formatCurrency(price).replace('Rs. ', ''),
        formatCurrency(qty * price).replace('Rs. ', '')
      ];
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      ...getTableStyles(tableStartY),
      columnStyles: {
        0: { cellWidth: 26, fontStyle: 'bold' },
        1: { cellWidth: 54 },
        2: { cellWidth: 32 },
        3: { cellWidth: 22, halign: 'center' },
        4: { cellWidth: 24, halign: 'right' },
        5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' }
      }
    });

    generatePdfFooter(doc, orgName);
    doc.save('inventory-valuation-report.pdf');

    addActivity?.({
      action: 'EXPORT',
      module: 'Inventory',
      details: `Generated Inventory Valuation PDF Report (${filteredProducts.length} items)`
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* 1. Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Inventory & Stock Assets</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-full">
              {user?.organizationName || 'Live Database'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Real-time multi-tenant warehouse stock control, barcode tracking & replenishment pipeline
          </p>
        </div>

        {/* Global Quick Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportPdf}
            className="px-3 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center space-x-1.5 cursor-pointer"
            title="Download PDF Report"
          >
            <i className="fas fa-file-pdf text-rose-500"></i>
            <span>Export PDF</span>
          </button>

          {user && user.role !== 'employee' && (
            <>
              <button
                type="button"
                onClick={() => openAdjustmentModal()}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-amber-100 flex items-center space-x-1.5 cursor-pointer"
                title="Perform Stock Count Adjustment"
              >
                <i className="fas fa-sliders"></i>
                <span>Adjust Stock</span>
              </button>

              <button
                type="button"
                onClick={() => openPoModal()}
                className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-100 flex items-center space-x-1.5 cursor-pointer"
                title="Create Restock Purchase Order"
              >
                <i className="fas fa-truck-ramp-box"></i>
                <span>+ New PO</span>
              </button>

              <button
                type="button"
                onClick={() => { setSelectedProduct(null); setShowProductForm(true); }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-200 flex items-center space-x-1.5 cursor-pointer"
              >
                <i className="fas fa-plus"></i>
                <span>+ Add Product</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. Executive KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Products */}
        <div className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs relative overflow-hidden group hover:border-indigo-200 transition-all">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Total SKUs</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs">
              <i className="fas fa-boxes-stacked"></i>
            </div>
          </div>
          <div className="text-2xl font-black text-gray-900 mt-2">{products.length}</div>
          <div className="flex items-center space-x-1 text-[11px] text-gray-500 font-semibold mt-1">
            <span>{dynamicCategories.length - 1} Active Categories</span>
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-indigo-50 rounded-full opacity-50 group-hover:scale-125 transition-transform pointer-events-none"></div>
        </div>

        {/* Healthy Stock */}
        <div className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs relative overflow-hidden group hover:border-emerald-200 transition-all">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">In Stock (Healthy)</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs">
              <i className="fas fa-circle-check"></i>
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2">{healthyProducts.length}</div>
          <div className="flex items-center space-x-1 text-[11px] text-emerald-600 font-semibold mt-1">
            <span>{products.length > 0 ? `${Math.round((healthyProducts.length / products.length) * 100)}% of Catalog` : '0%'}</span>
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-emerald-50 rounded-full opacity-50 group-hover:scale-125 transition-transform pointer-events-none"></div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs relative overflow-hidden group hover:border-amber-200 transition-all">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Low Stock Alerts</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xs">
              <i className="fas fa-triangle-exclamation"></i>
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-amber-700">{lowStockProducts.length}</span>
            {lowStockProducts.length > 0 && (
              <button
                type="button"
                onClick={() => openPoModal(lowStockProducts[0])}
                className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold rounded-lg transition-all shadow-2xs cursor-pointer"
                title="Create Restock Order"
              >
                + Restock
              </button>
            )}
          </div>
          <div className="text-[11px] text-amber-700 font-semibold mt-1">
            {outOfStockProducts.length > 0 ? `⚠️ ${outOfStockProducts.length} items depleted (0 stock)` : 'At or below reorder level'}
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-amber-50 rounded-full opacity-50 group-hover:scale-125 transition-transform pointer-events-none"></div>
        </div>

        {/* Total Stock Asset Valuation */}
        <div className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs relative overflow-hidden group hover:border-indigo-200 transition-all">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Total Asset Valuation</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs">
              <i className="fas fa-chart-line"></i>
            </div>
          </div>
          <div className="text-2xl font-black text-gray-900 mt-2">{formatCurrency(totalRetailValuation)}</div>
          <div className="flex items-center justify-between text-[11px] text-gray-500 font-semibold mt-1">
            <span>Cost: {formatCurrency(totalCostValuation)}</span>
            <span className="text-emerald-600 font-bold">+{averageMarginPercent}%</span>
          </div>
          <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-indigo-50 rounded-full opacity-50 group-hover:scale-125 transition-transform pointer-events-none"></div>
        </div>
      </div>

      {/* 3. Navigation Tab Bar */}
      <div className="bg-white rounded-3xl border border-gray-200/80 p-2 shadow-xs flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {[
            { id: 'products', label: 'Inventory Products', count: products.length, icon: 'fa-boxes-stacked' },
            { id: 'suppliers', label: 'Supplier Partners', count: suppliers.length, icon: 'fa-handshake' },
            { id: 'po', label: 'Purchase Orders', count: purchaseOrders.length, icon: 'fa-file-signature' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold flex items-center space-x-2 transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <i className={`fas ${tab.icon} text-xs`}></i>
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                activeTab === tab.id ? 'bg-slate-800 text-indigo-300' : 'bg-gray-100 text-gray-600'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. PRODUCTS TAB CONTENT */}
      {/* ========================================================= */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          {/* Controls Bar: Search, Category Chips, Stock Filter, Sort, Layout */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-4 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
              {/* Search Bar */}
              <div className="relative flex-1 w-full">
                <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by product name, SKU, barcode, category..."
                  className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs cursor-pointer"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                )}
              </div>

              <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
                {/* Stock Status Filter */}
                <select
                  value={filterStockStatus}
                  onChange={(e) => setFilterStockStatus(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="all">All Stock Status</option>
                  <option value="healthy">In Stock (Healthy)</option>
                  <option value="low">Low Stock Alerts</option>
                  <option value="out">Out of Stock</option>
                </select>

                {/* Sort Selector */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="name_asc">Sort: Name (A-Z)</option>
                  <option value="stock_asc">Sort: Stock (Low to High)</option>
                  <option value="stock_desc">Sort: Stock (High to Low)</option>
                  <option value="price_desc">Sort: Price (High to Low)</option>
                  <option value="value_desc">Sort: Total Valuation</option>
                </select>

                {/* Layout Mode Toggle */}
                <div className="flex items-center bg-gray-100 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setLayoutMode('grid')}
                    className={`p-1.5 px-2.5 rounded-lg transition-all cursor-pointer ${
                      layoutMode === 'grid' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-gray-400 hover:text-gray-700'
                    }`}
                    title="Cards Grid View"
                  >
                    <i className="fas fa-th-large"></i>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode('table')}
                    className={`p-1.5 px-2.5 rounded-lg transition-all cursor-pointer ${
                      layoutMode === 'table' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-gray-400 hover:text-gray-700'
                    }`}
                    title="Dense Enterprise Table"
                  >
                    <i className="fas fa-list"></i>
                  </button>
                </div>
              </div>
            </div>

            {/* Dynamic Category Chips Bar (Direct from database) */}
            <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider pr-1">Category:</span>
              {dynamicCategories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`px-3 py-1 rounded-xl transition-all whitespace-nowrap cursor-pointer text-[11px] ${
                    filterCategory === cat
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Grid View Mode */}
          {layoutMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map(product => {
                const stockDetails = getStockStatusDetails(product.quantity, product.reorderLevel);
                const retailPrice = Number(product.price) || 0;
                const costPrice = Number(product.costPrice) || Math.round(retailPrice * 0.7);
                const totalValue = (Number(product.quantity) || 0) * retailPrice;
                const profitMargin = retailPrice > 0 ? (((retailPrice - costPrice) / retailPrice) * 100).toFixed(0) : 0;

                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs hover:shadow-xl hover:border-indigo-200 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Header Card */}
                      <div className="flex justify-between items-start mb-2.5">
                        <div className="min-w-0 pr-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md inline-block mb-1">
                            {product.category || 'General'}
                          </span>
                          <h3 className="text-sm font-extrabold text-gray-900 truncate" title={product.name}>
                            {product.name}
                          </h3>
                        </div>

                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 flex items-center space-x-1 ${stockDetails.badgeClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${stockDetails.dotClass}`}></span>
                          <span>{stockDetails.label}</span>
                        </span>
                      </div>

                      {/* SKU & Barcode Strip */}
                      <div className="flex items-center space-x-2 text-[11px] mb-2">
                        <span className="font-mono font-bold text-gray-500 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-md">
                          SKU: {product.sku || 'N/A'}
                        </span>
                        {product.barcode && (
                          <span className="font-mono text-gray-600 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-md flex items-center space-x-1" title="Barcode EAN">
                            <i className="fas fa-barcode text-[10px] text-gray-400"></i>
                            <span>{product.barcode}</span>
                          </span>
                        )}
                      </div>

                      {/* Supplier Partner Tag */}
                      <div className="flex items-center space-x-1.5 text-[11px] text-gray-500 mb-2.5">
                        <i className="fas fa-truck text-[10px] text-indigo-500 shrink-0"></i>
                        <span className="truncate">
                          Supplier: <span className="font-bold text-gray-800">{suppliers.find(s => String(s.id) === String(product.supplierId))?.name || 'Unassigned'}</span>
                        </span>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-gray-500 line-clamp-2 mb-4 h-8">
                        {product.description || 'No detailed specifications provided for this product.'}
                      </p>

                      {/* Visual Stock Health Bar */}
                      <div className="bg-gray-50 border border-gray-100 p-3 rounded-2xl mb-4 space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-500 font-medium text-[11px]">Warehouse Stock</span>
                          <div className="font-black text-gray-900 flex items-center space-x-1">
                            <span className="text-sm">{product.quantity || 0}</span>
                            <span className="text-[10px] text-gray-400 font-semibold">{product.unit || 'pcs'}</span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${stockDetails.progressClass}`}
                            style={{ width: `${stockDetails.percent}%` }}
                          ></div>
                        </div>

                        <div className="flex justify-between items-center text-[10px] text-gray-400 font-bold">
                          <span>Reorder Alert: {product.reorderLevel || 10}</span>
                          <span>GST Rate: {product.taxRate || 18}%</span>
                        </div>
                      </div>

                      {/* Pricing Summary */}
                      <div className="grid grid-cols-2 gap-2 mb-4">
                        <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400 block">Selling Price</span>
                          <span className="text-xs font-black text-gray-900 block mt-0.5">{formatCurrency(retailPrice)}</span>
                          <span className="text-[9px] font-bold text-emerald-600 block mt-0.5">Margin: +{profitMargin}%</span>
                        </div>

                        <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400 block">Stock Asset Value</span>
                          <span className="text-xs font-black text-indigo-700 block mt-0.5">{formatCurrency(totalValue)}</span>
                          <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">Cost: {formatCurrency(costPrice)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Card Actions Footer */}
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                      {/* Inline Quick Count Adjusters */}
                      <div className="flex items-center space-x-1 bg-gray-100 p-0.5 rounded-xl text-xs font-bold">
                        <button
                          type="button"
                          onClick={(e) => handleQuickStockDelta(e, product, -1)}
                          disabled={(product.quantity || 0) <= 0}
                          className="w-6 h-6 rounded-lg bg-white hover:bg-rose-50 text-gray-700 hover:text-rose-600 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                          title="Reduce 1 unit"
                        >
                          -1
                        </button>
                        <span className="px-1 text-[11px] text-gray-500 font-bold">Quick</span>
                        <button
                          type="button"
                          onClick={(e) => handleQuickStockDelta(e, product, 5)}
                          className="w-6 h-6 rounded-lg bg-white hover:bg-emerald-50 text-gray-700 hover:text-emerald-600 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                          title="Add 5 units"
                        >
                          +5
                        </button>
                      </div>

                      {/* Modal Actions */}
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openPoModal(product)}
                          className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1 cursor-pointer"
                          title={`Issue Purchase Order for ${product.name}`}
                        >
                          <i className="fas fa-cart-plus text-[10px]"></i>
                          <span>PO</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openAdjustmentModal(product)}
                          className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1 cursor-pointer"
                          title="Detailed Stock Audit Adjustment"
                        >
                          <i className="fas fa-sliders text-[10px]"></i>
                          <span>Adjust</span>
                        </button>

                        {user && user.role !== 'employee' && (
                          <>
                            <button
                              type="button"
                              onClick={() => { setSelectedProduct(product); setShowProductForm(true); }}
                              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs transition-colors cursor-pointer"
                              title="Edit Product"
                            >
                              <i className="fas fa-edit text-[11px]"></i>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete "${product.name}" from inventory?`)) {
                                  deleteProduct(product.id);
                                }
                              }}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs transition-colors cursor-pointer"
                              title="Delete Product"
                            >
                              <i className="fas fa-trash-alt text-[11px]"></i>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Table View Mode */}
          {layoutMode === 'table' && (
            <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Product Info</th>
                      <th className="py-3 px-4">SKU & Barcode</th>
                      <th className="py-3 px-4">Stock Status</th>
                      <th className="py-3 px-4 text-center">Quick Adjust</th>
                      <th className="py-3 px-4 text-right">Selling Price</th>
                      <th className="py-3 px-4 text-right">Total Valuation</th>
                      <th className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredProducts.map(product => {
                      const stockDetails = getStockStatusDetails(product.quantity, product.reorderLevel);
                      const retailPrice = Number(product.price) || 0;
                      const costPrice = Number(product.costPrice) || Math.round(retailPrice * 0.7);
                      const totalVal = (Number(product.quantity) || 0) * retailPrice;
                      const marginPct = retailPrice > 0 ? (((retailPrice - costPrice) / retailPrice) * 100).toFixed(0) : 0;

                      return (
                        <tr key={product.id} className="hover:bg-indigo-50/40 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-gray-900">{product.name}</div>
                            <div className="flex items-center space-x-1.5 text-[10px] text-gray-400 font-semibold mt-0.5">
                              <span className="text-indigo-600 font-bold">{product.category || 'General'}</span>
                              <span>•</span>
                              <span>Tax: {product.taxRate || 18}%</span>
                              <span>•</span>
                              <span className="text-slate-600 font-medium">
                                <i className="fas fa-truck text-[9px] mr-1 text-slate-400"></i>
                                {suppliers.find(s => String(s.id) === String(product.supplierId))?.name || 'Unassigned'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-mono font-bold text-gray-700">{product.sku || 'N/A'}</div>
                            {product.barcode && (
                              <div className="text-[10px] font-mono text-gray-400 flex items-center space-x-1 mt-0.5">
                                <i className="fas fa-barcode text-[9px]"></i>
                                <span>{product.barcode}</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center space-x-2">
                              <span className="font-black text-sm text-gray-900">{product.quantity || 0}</span>
                              <span className="text-[10px] text-gray-400 font-semibold">{product.unit || 'pcs'}</span>
                              <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${stockDetails.badgeClass}`}>
                                {stockDetails.label}
                              </span>
                            </div>
                            <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                              Alert at ≤ {product.reorderLevel || 10}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="inline-flex items-center space-x-1 bg-gray-100 p-0.5 rounded-xl">
                              <button
                                type="button"
                                onClick={(e) => handleQuickStockDelta(e, product, -1)}
                                disabled={(product.quantity || 0) <= 0}
                                className="w-6 h-6 rounded-lg bg-white hover:bg-rose-50 text-gray-700 hover:text-rose-600 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shadow-2xs font-bold text-[10px]"
                                title="Reduce stock by 1"
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleQuickStockDelta(e, product, 5)}
                                className="w-6 h-6 rounded-lg bg-white hover:bg-emerald-50 text-gray-700 hover:text-emerald-600 flex items-center justify-center transition-colors cursor-pointer shadow-2xs font-bold text-[10px]"
                                title="Add 5 units"
                              >
                                +5
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="font-bold text-gray-900">{formatCurrency(retailPrice)}</div>
                            <div className="text-[10px] font-bold text-emerald-600">+{marginPct}% Margin</div>
                          </td>
                          <td className="py-3 px-4 text-right font-black text-indigo-700">
                            {formatCurrency(totalVal)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              <button
                                type="button"
                                onClick={() => openPoModal(product)}
                                className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-bold cursor-pointer"
                                title={`Issue Purchase Order for ${product.name}`}
                              >
                                <i className="fas fa-cart-plus"></i>
                              </button>
                              <button
                                type="button"
                                onClick={() => openAdjustmentModal(product)}
                                className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold cursor-pointer"
                                title="Audit Adjustment"
                              >
                                <i className="fas fa-sliders"></i>
                              </button>
                              {user && user.role !== 'employee' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => { setSelectedProduct(product); setShowProductForm(true); }}
                                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs cursor-pointer"
                                    title="Edit Product"
                                  >
                                    <i className="fas fa-edit"></i>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (window.confirm(`Permanently delete "${product.name}"?`)) {
                                        deleteProduct(product.id);
                                      }
                                    }}
                                    className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs cursor-pointer"
                                    title="Delete Product"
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

          {/* Empty State */}
          {filteredProducts.length === 0 && (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-200/80 p-8 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl mx-auto mb-4">
                <i className="fas fa-box-open"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">No products match your criteria</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mb-6">
                Try clearing your search term, changing the category filter, or add a new product to your inventory.
              </p>
              <div className="flex items-center justify-center space-x-3">
                <button
                  type="button"
                  onClick={() => { setSearchTerm(''); setFilterCategory('all'); setFilterStockStatus('all'); }}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={() => { setSelectedProduct(null); setShowProductForm(true); }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 cursor-pointer"
                >
                  + Add Product
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. SUPPLIER PARTNERS TAB CONTENT */}
      {/* ========================================================= */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          {/* Executive Partner KPI Metrics Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 shadow-2xs flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm shrink-0 font-black">
                <i className="fas fa-handshake"></i>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 truncate">Active Partners</div>
                <div className="text-base font-black text-gray-900">
                  {suppliers.filter(s => (s.status || 'active') === 'active').length} <span className="text-[11px] font-semibold text-gray-400">/ {suppliers.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 shadow-2xs flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-sm shrink-0 font-black">
                <i className="fas fa-boxes-stacked"></i>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 truncate">Sourced Products</div>
                <div className="text-base font-black text-gray-900">
                  {products.filter(p => p.supplierId).length} <span className="text-[11px] font-semibold text-gray-400">of {products.length} SKUs</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 shadow-2xs flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0 font-black">
                <i className="fas fa-clock"></i>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 truncate">Standard Terms</div>
                <div className="text-base font-black text-emerald-700">Net 30 Days</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200/80 p-3.5 shadow-2xs flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-sm shrink-0 font-black">
                <i className="fas fa-wallet"></i>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 truncate">Sourced Valuation</div>
                <div className="text-base font-black text-gray-900 truncate">
                  {formatCurrency(products.filter(p => p.supplierId).reduce((sum, p) => sum + ((Number(p.quantity) || 0) * (Number(p.price) || 0)), 0))}
                </div>
              </div>
            </div>
          </div>

          {/* Controls Bar: Search, Status Filter, Sort, Add Supplier Partner Button */}
          <div className="bg-white rounded-3xl border border-gray-200/80 p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search partners by company name, contact, email, GSTIN, city..."
                className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs cursor-pointer"
                >
                  <i className="fas fa-times"></i>
                </button>
              )}
            </div>

            {/* Filter & Sort Controls */}
            <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
              <select
                value={supplierFilterStatus}
                onChange={(e) => setSupplierFilterStatus(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:border-indigo-600 focus:outline-none"
              >
                <option value="all">All Partners ({suppliers.length})</option>
                <option value="active">Active Vendors</option>
                <option value="inactive">Inactive / On Hold</option>
              </select>

              <select
                value={supplierSortBy}
                onChange={(e) => setSupplierSortBy(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:border-indigo-600 focus:outline-none"
              >
                <option value="name_asc">Sort: Name (A-Z)</option>
                <option value="items_desc">Sort: Most Items Supplied</option>
                <option value="rating_desc">Sort: Highest Rating</option>
                <option value="credit_desc">Sort: Credit Line Limit</option>
              </select>

              {user && user.role !== 'employee' && (
                <button
                  type="button"
                  onClick={() => { setSelectedSupplier(null); setShowSupplierForm(true); }}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 flex items-center space-x-1.5 cursor-pointer shrink-0"
                >
                  <i className="fas fa-plus"></i>
                  <span>Add Supplier Partner</span>
                </button>
              )}
            </div>
          </div>

          {/* Supplier Partner Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSuppliers.map(supplier => {
              const suppliedProducts = products.filter(p => String(p.supplierId) === String(supplier.id));
              const initials = (supplier.name || 'SP').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'SP';
              const isActive = (supplier.status || 'active') === 'active';

              return (
                <div
                  key={supplier.id}
                  className="bg-white rounded-3xl border border-gray-200/80 p-5 shadow-xs hover:shadow-xl hover:border-indigo-300 transition-all flex flex-col justify-between group relative overflow-hidden"
                >
                  {/* Subtle Background Accent */}
                  <div className="absolute -top-10 -right-10 w-28 h-28 bg-indigo-50/50 rounded-full blur-xl group-hover:scale-150 transition-transform pointer-events-none"></div>

                  <div>
                    {/* Top Identity Row */}
                    <div className="flex items-start justify-between mb-3.5 relative z-10">
                      <div className="flex items-center space-x-3 min-w-0 pr-2">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-black text-xs flex items-center justify-center shadow-md shadow-indigo-100 shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-1.5">
                            <h3 className="text-sm font-black text-gray-900 truncate group-hover:text-indigo-600 transition-colors" title={supplier.name}>
                              {supplier.name}
                            </h3>
                            <span title="Verified Enterprise Supplier" className="shrink-0">
                              <i className="fas fa-certificate text-indigo-500 text-[10px]"></i>
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 text-[11px] text-gray-500 font-medium mt-0.5">
                            <span className="truncate">Contact: {supplier.contactPerson || 'Authorized Lead'}</span>
                            <span>•</span>
                            <div className="flex items-center space-x-1 text-amber-500 shrink-0">
                              <i className="fas fa-star text-[9px]"></i>
                              <span className="text-[10px] font-bold text-gray-700">{supplier.rating || 5}.0</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 flex items-center space-x-1.5 ${
                        isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
                        <span>{isActive ? 'Active' : 'On Hold'}</span>
                      </span>
                    </div>

                    {/* GSTIN Badge Strip */}
                    {supplier.gstin ? (
                      <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1 text-[11px] font-mono text-slate-700 font-bold mb-3">
                        <div className="flex items-center space-x-1.5 truncate">
                          <i className="fas fa-stamp text-[10px] text-indigo-500 shrink-0"></i>
                          <span className="truncate">GSTIN: {supplier.gstin}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(supplier.gstin);
                              alert(`Copied GSTIN ${supplier.gstin} to clipboard`);
                            }
                          }}
                          className="text-gray-400 hover:text-indigo-600 transition-colors cursor-pointer shrink-0 ml-2"
                          title="Copy GSTIN"
                        >
                          <i className="fas fa-copy text-[10px]"></i>
                        </button>
                      </div>
                    ) : null}

                    {/* Contact & Logistics Details */}
                    <div className="space-y-1.5 text-xs text-gray-600 mb-4 bg-gray-50/70 p-3 rounded-2xl border border-gray-100">
                      <div className="flex items-center space-x-2 truncate">
                        <i className="fas fa-phone-alt text-[10px] text-indigo-500 w-3.5 shrink-0"></i>
                        <a
                          href={supplier.contactPhone ? `tel:${supplier.contactPhone}` : undefined}
                          className="font-semibold text-gray-800 hover:text-indigo-600 transition-colors truncate"
                        >
                          {supplier.contactPhone || 'No phone registered'}
                        </a>
                      </div>

                      <div className="flex items-center space-x-2 truncate">
                        <i className="fas fa-envelope text-[10px] text-indigo-500 w-3.5 shrink-0"></i>
                        <a
                          href={supplier.contactEmail ? `mailto:${supplier.contactEmail}` : undefined}
                          className="text-gray-600 hover:text-indigo-600 transition-colors truncate"
                        >
                          {supplier.contactEmail || 'No email registered'}
                        </a>
                      </div>

                      <div className="flex items-start space-x-2">
                        <i className="fas fa-map-marker-alt text-[10px] text-indigo-500 w-3.5 shrink-0 mt-0.5"></i>
                        <span className="text-gray-500 line-clamp-1 text-[11px]">{supplier.address || 'Standard Hub Address'}</span>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-gray-200/60 text-[11px] font-bold text-gray-700">
                        <span className="flex items-center space-x-1">
                          <i className="fas fa-handshake text-[10px] text-indigo-500"></i>
                          <span>Terms: {supplier.paymentTerms || 'Net 30'}</span>
                        </span>
                        {supplier.creditLimit ? (
                          <span className="text-slate-500 font-semibold">
                            Credit Line: {formatCurrency(supplier.creditLimit)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Supplied Catalog Items Showcase */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-700 mb-1.5">
                        <span className="flex items-center space-x-1">
                          <i className="fas fa-boxes-stacked text-[10px] text-indigo-500"></i>
                          <span>Supplied Products</span>
                        </span>
                        <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full text-[10px] font-bold border border-indigo-100">
                          {suppliedProducts.length} {suppliedProducts.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>

                      {suppliedProducts.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                          {suppliedProducts.map(p => {
                            const qty = Number(p.quantity) || 0;
                            const reorder = Number(p.reorderLevel) || 10;
                            const dotColor = qty <= 0 ? 'bg-rose-500' : qty <= reorder ? 'bg-amber-500' : 'bg-emerald-500';

                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => openPoModal(p)}
                                className="text-[10px] bg-slate-100 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200 text-slate-700 px-2.5 py-1 rounded-xl border border-slate-200/80 font-medium flex items-center space-x-1.5 transition-all cursor-pointer"
                                title={`Click to reorder ${p.name} (Current Stock: ${qty} ${p.unit || 'pcs'} | Cost: ₹${p.costPrice || 0})`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></span>
                                <span className="truncate max-w-[150px]">{p.name}</span>
                                <span className="font-bold text-gray-500">({qty})</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[10px] text-gray-400 italic bg-gray-50/50 p-2 rounded-xl border border-dashed border-gray-200">
                          No products currently mapped to this supplier partner.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Action Footer */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => openPoModal(null, supplier)}
                      className="py-1.5 px-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-bold transition-colors flex items-center space-x-1.5 cursor-pointer"
                    >
                      <i className="fas fa-file-invoice-dollar text-[11px]"></i>
                      <span>+ Issue PO</span>
                    </button>

                    {user && user.role !== 'employee' && (
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => { setSelectedSupplier(supplier); setShowSupplierForm(true); }}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs transition-colors cursor-pointer"
                          title="Edit Supplier Partner"
                        >
                          <i className="fas fa-edit text-[11px]"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete supplier partner "${supplier.name}"?`)) {
                              deleteSupplier(supplier.id);
                            }
                          }}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs transition-colors cursor-pointer"
                          title="Delete Supplier Partner"
                        >
                          <i className="fas fa-trash-alt text-[11px]"></i>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Empty State */}
          {filteredSuppliers.length === 0 && (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-200/80 p-8 shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl mx-auto mb-4">
                <i className="fas fa-truck-ramp-box"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">No supplier partners found</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mb-6">
                Register verified B2B distributor partners to streamline warehouse fulfillment and purchase orders.
              </p>
              {user && user.role !== 'employee' && (
                <button
                  type="button"
                  onClick={() => { setSelectedSupplier(null); setShowSupplierForm(true); }}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 cursor-pointer"
                >
                  + Add Supplier Partner
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. PURCHASE ORDERS TAB CONTENT */}
      {/* ========================================================= */}
      {activeTab === 'po' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-gray-200/80 p-4 shadow-xs flex items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search PO by supplier, product or order ID..."
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>

            <button
              type="button"
              onClick={() => openPoModal()}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-100 flex items-center space-x-1.5 cursor-pointer"
            >
              <i className="fas fa-plus"></i>
              <span>Create Purchase Order</span>
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">PO Ref / ID</th>
                    <th className="py-3 px-4">Supplier Partner</th>
                    <th className="py-3 px-4">Items Ordered</th>
                    <th className="py-3 px-4">Order Date</th>
                    <th className="py-3 px-4">Expected Delivery</th>
                    <th className="py-3 px-4 text-right">PO Total</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {purchaseOrders.map(po => {
                    const isReceived = po.status === 'received';
                    return (
                      <tr key={po.id} className="hover:bg-indigo-50/40 transition-colors">
                        <td className="py-3 px-4 font-mono font-black text-indigo-700">
                          {po.id}
                        </td>
                        <td className="py-3 px-4 font-bold text-gray-900">
                          {po.supplier || 'Distribution Hub'}
                        </td>
                        <td className="py-3 px-4 text-gray-600">
                          {po.items && po.items.length > 0 ? (
                            <div>
                              <div className="font-semibold text-gray-800">{po.items[0].name}</div>
                              <span className="text-[10px] text-gray-400">Qty: {po.items[0].quantity} • @ ₹{po.items[0].costPrice}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">General Consignment</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-gray-600">{po.orderDate}</td>
                        <td className="py-3 px-4 text-gray-600">{po.expectedDate}</td>
                        <td className="py-3 px-4 text-right font-black text-gray-900">
                          {formatCurrency(po.amount || 0)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                            isReceived ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {isReceived ? '✓ Received' : '⏳ In Transit'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {!isReceived ? (
                            <button
                              type="button"
                              onClick={() => handleReceivePo(po.id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                              title="Mark Shipment as Received & Restock"
                            >
                              Receive & Restock
                            </button>
                          ) : (
                            <span className="text-[10px] text-gray-400 font-semibold">Processed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Product Form Modal */}
      {showProductForm && (
        <ProductForm
          product={selectedProduct}
          availableCategories={dynamicCategories.filter(c => c !== 'all')}
          suppliers={suppliers}
          onSubmit={selectedProduct ? (p) => { updateProduct(selectedProduct.id, p); setShowProductForm(false); setSelectedProduct(null); } : (p) => { addProduct(p); setShowProductForm(false); }}
          onCancel={() => { setShowProductForm(false); setSelectedProduct(null); }}
        />
      )}

      {/* Supplier Form Modal */}
      {showSupplierForm && (
        <SupplierForm
          supplier={selectedSupplier}
          onSubmit={selectedSupplier ? (s) => { updateSupplier(selectedSupplier.id, s); setShowSupplierForm(false); setSelectedSupplier(null); } : (s) => { addSupplier(s); setShowSupplierForm(false); }}
          onCancel={() => { setShowSupplierForm(false); setSelectedSupplier(null); }}
        />
      )}

      {/* Stock Adjustment Modal */}
      {showStockAdjustment && (
        <StockAdjustment
          initialProductId={stockAdjustmentProductId}
          onClose={() => { setShowStockAdjustment(false); setStockAdjustmentProductId(null); }}
        />
      )}

      {/* Purchase Order Modal */}
      {showPoModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden transform transition-all animate-scaleUp">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center text-lg border border-purple-500/30">
                  <i className="fas fa-truck-ramp-box"></i>
                </div>
                <div>
                  <h3 className="font-extrabold text-sm tracking-tight">Generate Purchase Order</h3>
                  <p className="text-[11px] text-slate-400">Restock catalog items directly from vendor</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPoModal(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
            </div>

            <form onSubmit={handleSubmitPo} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Select Supplier *</label>
                <select
                  value={poFormData.supplier}
                  onChange={(e) => handlePoSupplierChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-purple-600 focus:outline-none transition-all"
                  required
                >
                  <option value="">-- Choose Supplier Partner --</option>
                  {suppliers.map(s => {
                    const suppliedCount = products.filter(p => String(p.supplierId) === String(s.id)).length;
                    return (
                      <option key={s.id} value={s.name}>
                        {s.name} ({suppliedCount} items • {s.paymentTerms || 'Net 30'})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-gray-700">Product to Replenish *</label>
                  {poFormData.supplierId && (
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                      {products.filter(p => String(p.supplierId) === String(poFormData.supplierId)).length} items supplied
                    </span>
                  )}
                </div>
                {(() => {
                  const eligibleProducts = poFormData.supplierId
                    ? products.filter(p => String(p.supplierId) === String(poFormData.supplierId))
                    : [];

                  return (
                    <>
                      <select
                        value={poFormData.productName}
                        onChange={(e) => {
                          const chosenName = e.target.value;
                          const p = eligibleProducts.find(prod => prod.name === chosenName) || products.find(prod => prod.name === chosenName);
                          setPoFormData(prev => ({
                            ...prev,
                            productName: chosenName,
                            productId: p ? p.id : '',
                            costPrice: p ? (Number(p.costPrice) || Math.round(Number(p.price) * 0.7)) : prev.costPrice
                          }));
                        }}
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-purple-600 focus:outline-none transition-all disabled:opacity-50 disabled:bg-gray-100"
                        required
                        disabled={!poFormData.supplierId || eligibleProducts.length === 0}
                      >
                        {!poFormData.supplierId ? (
                          <option value="">-- Please select a supplier partner first --</option>
                        ) : eligibleProducts.length === 0 ? (
                          <option value="">-- No products linked to this supplier --</option>
                        ) : (
                          <>
                            <option value="">-- Choose Product ({eligibleProducts.length} supplied) --</option>
                            {eligibleProducts.map(p => (
                              <option key={p.id} value={p.name}>
                                {p.name} (Stock: {p.quantity || 0} {p.unit || 'pcs'} | Cost: ₹{p.costPrice || 0})
                              </option>
                            ))}
                          </>
                        )}
                      </select>

                      {poFormData.supplierId && eligibleProducts.length === 0 && (
                        <p className="text-[11px] text-amber-600 font-semibold mt-1.5 flex items-center space-x-1">
                          <i className="fas fa-exclamation-triangle text-[10px]"></i>
                          <span>No catalog products are linked to this supplier. Please assign this vendor to products in the inventory catalog.</span>
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Order Qty *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={poFormData.quantity}
                    onChange={(e) => setPoFormData(prev => ({ ...prev, quantity: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-purple-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Unit Cost (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={poFormData.costPrice}
                    onChange={(e) => setPoFormData(prev => ({ ...prev, costPrice: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-purple-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Lead Days</label>
                  <input
                    type="number"
                    min="1"
                    value={poFormData.expectedDays}
                    onChange={(e) => setPoFormData(prev => ({ ...prev, expectedDays: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-purple-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Total Calculation */}
              <div className="p-3 bg-purple-50/60 border border-purple-100 rounded-2xl flex justify-between items-center text-xs">
                <span className="font-bold text-purple-900">Total Purchase Commitment:</span>
                <span className="text-sm font-black text-purple-900">
                  {formatCurrency((Number(poFormData.quantity) || 0) * (Number(poFormData.costPrice) || 0))}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Order Notes (Optional)</label>
                <input
                  type="text"
                  value={poFormData.notes}
                  onChange={(e) => setPoFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Bulk batch delivery instructions"
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 focus:bg-white focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => setShowPoModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-100 flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <i className="fas fa-paper-plane"></i>
                  <span>Issue Purchase Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;