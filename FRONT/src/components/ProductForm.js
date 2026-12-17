import React, { useState, useEffect } from 'react';

const ProductForm = ({ product, onSubmit, onCancel, availableCategories = [], suppliers = [] }) => {
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    description: '',
    category: availableCategories[0] || 'General',
    price: 0,
    costPrice: 0,
    quantity: 0,
    reorderLevel: 10,
    supplierId: '',
    barcode: '',
    taxRate: 18,
    unit: 'pcs'
  });

  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [errors, setErrors] = useState({});

  const standardUnits = ['pcs', 'kg', 'g', 'liter', 'ml', 'box', 'pack', 'bottle', 'bag', 'strip', 'kit', 'meter'];

  useEffect(() => {
    if (product) {
      setFormData({
        ...product,
        price: Number(product.price || 0),
        costPrice: Number(product.costPrice || 0),
        quantity: Number(product.quantity || 0),
        reorderLevel: Number(product.reorderLevel || 10),
        taxRate: Number(product.taxRate || 18),
        unit: product.unit || 'pcs'
      });
      if (product.category && availableCategories.length > 0 && !availableCategories.includes(product.category)) {
        setIsCustomCategory(true);
        setCustomCategoryInput(product.category);
      }
    } else {
      const timestamp = Date.now().toString().slice(-6);
      const defaultCat = availableCategories[0] || 'General';
      setFormData(prev => ({
        ...prev,
        sku: `PRD-${timestamp}`,
        category: defaultCat,
        barcode: `890${Math.floor(1000000 + Math.random() * 9000000)}`
      }));
    }
  }, [product, availableCategories]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name || !formData.name.trim()) {
      newErrors.name = 'Product name is required';
    }
    if (!formData.sku || !formData.sku.trim()) {
      newErrors.sku = 'SKU identifier is required';
    }
    if (Number(formData.price) < 0) {
      newErrors.price = 'Selling price cannot be negative';
    }
    if (Number(formData.costPrice) < 0) {
      newErrors.costPrice = 'Cost price cannot be negative';
    }
    if (Number(formData.quantity) < 0) {
      newErrors.quantity = 'Stock quantity cannot be negative';
    }
    if (Number(formData.reorderLevel) < 0) {
      newErrors.reorderLevel = 'Reorder alert level cannot be negative';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      const finalCategory = isCustomCategory ? (customCategoryInput.trim() || 'General') : (formData.category || 'General');
      onSubmit({
        ...formData,
        category: finalCategory,
        price: parseFloat(formData.price) || 0,
        costPrice: parseFloat(formData.costPrice) || 0,
        quantity: parseInt(formData.quantity, 10) || 0,
        reorderLevel: parseInt(formData.reorderLevel, 10) || 10,
        taxRate: parseFloat(formData.taxRate) || 0,
        supplierId: formData.supplierId ? parseInt(formData.supplierId, 10) : null
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'price' || name === 'costPrice' || name === 'quantity' || name === 'reorderLevel' || name === 'taxRate'
        ? value
        : value
    }));

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const generateBarcode = () => {
    const barcode = `890${Math.floor(10000000 + Math.random() * 90000000)}`;
    setFormData(prev => ({ ...prev, barcode }));
  };

  // Live calculation of profit margin
  const sellingPrice = parseFloat(formData.price) || 0;
  const costPrice = parseFloat(formData.costPrice) || 0;
  const grossProfit = sellingPrice - costPrice;
  const marginPercent = sellingPrice > 0 ? ((grossProfit / sellingPrice) * 100).toFixed(1) : 0;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-gray-100 overflow-hidden transform transition-all animate-scaleUp max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-lg border border-indigo-500/30">
              <i className="fas fa-boxes-stacked"></i>
            </div>
            <div>
              <h3 className="font-extrabold text-sm tracking-tight">
                {product ? `Edit Product: ${product.name}` : 'Register New Inventory Product'}
              </h3>
              <p className="text-[11px] text-slate-400">Database-backed catalog entry</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <i className="fas fa-times text-sm"></i>
          </button>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Profit & Margin Calculator Banner */}
          <div className="bg-gradient-to-r from-slate-50 to-indigo-50/40 border border-gray-200/80 rounded-2xl p-3 flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">Estimated Margin</span>
              <span className={`text-sm font-black mt-0.5 block ${grossProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                ₹{grossProfit.toFixed(2)} ({marginPercent}%)
              </span>
            </div>
            <div className="text-right text-[11px] text-gray-500 font-medium">
              <span>Selling Price: ₹{sellingPrice.toFixed(2)}</span>
              <span className="block text-[10px] text-gray-400">Cost: ₹{costPrice.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Product Name */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">Product Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name || ''}
                onChange={handleChange}
                placeholder="e.g. Basmati Rice 5kg or Samsung UHD TV"
                className={`w-full px-3.5 py-2.5 bg-gray-50 border rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:outline-none transition-all ${
                  errors.name ? 'border-rose-400 focus:border-rose-500' : 'border-gray-200 focus:border-indigo-600'
                }`}
              />
              {errors.name && <p className="text-[10px] text-rose-600 font-bold mt-1">{errors.name}</p>}
            </div>

            {/* SKU */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">SKU Code *</label>
              <input
                type="text"
                name="sku"
                value={formData.sku || ''}
                onChange={handleChange}
                placeholder="e.g. GROC-RICE-01"
                className={`w-full px-3.5 py-2.5 bg-gray-50 border rounded-xl text-xs font-mono font-bold text-gray-900 focus:bg-white focus:outline-none transition-all ${
                  errors.sku ? 'border-rose-400 focus:border-rose-500' : 'border-gray-200 focus:border-indigo-600'
                }`}
              />
              {errors.sku && <p className="text-[10px] text-rose-600 font-bold mt-1">{errors.sku}</p>}
            </div>

            {/* Barcode */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-gray-700">Barcode</label>
                <button
                  type="button"
                  onClick={generateBarcode}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  Generate EAN
                </button>
              </div>
              <input
                type="text"
                name="barcode"
                value={formData.barcode || ''}
                onChange={handleChange}
                placeholder="Scan or enter barcode"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>

            {/* Category Selector (Database Driven) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-gray-700">Category *</label>
                <button
                  type="button"
                  onClick={() => setIsCustomCategory(!isCustomCategory)}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  {isCustomCategory ? 'Pick Existing' : '+ New Category'}
                </button>
              </div>

              {isCustomCategory ? (
                <input
                  type="text"
                  value={customCategoryInput}
                  onChange={(e) => setCustomCategoryInput(e.target.value)}
                  placeholder="Type new category name..."
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-indigo-300 rounded-xl text-xs font-bold text-indigo-900 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                />
              ) : (
                <select
                  name="category"
                  value={formData.category || (availableCategories[0] || 'General')}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                >
                  {availableCategories.length > 0 ? (
                    availableCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))
                  ) : (
                    <option value="General">General Goods</option>
                  )}
                </select>
              )}
            </div>

            {/* Unit */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Unit of Measure</label>
              <select
                name="unit"
                value={formData.unit || 'pcs'}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              >
                {standardUnits.map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>

            {/* Selling Price */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Selling Price (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>

            {/* Cost Price */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Cost Price (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                name="costPrice"
                value={formData.costPrice}
                onChange={handleChange}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>

            {/* Initial Stock */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Current Stock Units *</label>
              <input
                type="number"
                min="0"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                placeholder="0"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>

            {/* Reorder Level Alert */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Reorder Level Alert *</label>
              <input
                type="number"
                min="0"
                name="reorderLevel"
                value={formData.reorderLevel}
                onChange={handleChange}
                placeholder="10"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>

            {/* Supplier (Database-Driven) */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Primary Supplier</label>
              <select
                name="supplierId"
                value={formData.supplierId || ''}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              >
                <option value="">-- No Direct Supplier Linked --</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            {/* GST Tax Rate */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">GST Tax Rate (%)</label>
              <select
                name="taxRate"
                value={formData.taxRate}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              >
                <option value="0">0% (Nil / Exempt)</option>
                <option value="5">5% GST</option>
                <option value="12">12% GST</option>
                <option value="18">18% GST (Standard)</option>
                <option value="28">28% GST (Luxury / Electronics)</option>
              </select>
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">Product Description</label>
              <textarea
                name="description"
                rows={2}
                value={formData.description || ''}
                onChange={handleChange}
                placeholder="Key specifications, ingredients, or model details..."
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-gray-100 flex items-center space-x-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 flex items-center justify-center space-x-2 cursor-pointer"
            >
              <i className="fas fa-check"></i>
              <span>{product ? 'Save Changes' : 'Add to Inventory'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProductForm;