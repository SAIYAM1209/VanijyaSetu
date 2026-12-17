import React, { useState } from 'react';
import { useData } from '../contexts/DataContext';

const StockAdjustment = ({ onClose, initialProductId }) => {
  const { products = [], updateProduct, addActivity } = useData();
  const [selectedProduct, setSelectedProduct] = useState(initialProductId ? String(initialProductId) : (products[0]?.id ? String(products[0]?.id) : ''));
  const [adjustmentType, setAdjustmentType] = useState('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('received');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const product = products.find(p => String(p.id) === String(selectedProduct));
  const currentStock = product ? parseInt(product.quantity || 0, 10) : 0;
  const adjustQty = parseInt(quantity || 0, 10);
  const projectedStock = adjustmentType === 'add' 
    ? currentStock + adjustQty 
    : Math.max(0, currentStock - adjustQty);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!product) {
      alert('Please select a valid product from your inventory');
      return;
    }

    if (!quantity || adjustQty <= 0) {
      alert('Please enter a valid adjustment quantity greater than 0');
      return;
    }

    if (adjustmentType === 'remove' && currentStock - adjustQty < 0) {
      alert(`Cannot reduce stock below 0. Current available stock is ${currentStock} units.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const updatedProduct = {
        ...product,
        quantity: projectedStock
      };

      await updateProduct(product.id, updatedProduct);

      addActivity?.({
        action: 'UPDATE',
        module: 'Inventory',
        details: `${adjustmentType === 'add' ? 'Added' : 'Deducted'} ${adjustQty} units for ${product.name} (${reason}). New stock: ${projectedStock}`
      });

      onClose();
    } catch (err) {
      console.error('Failed to adjust stock:', err);
      alert('Error updating stock: ' + (err.message || 'Unknown error'));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110] p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-gray-100 overflow-hidden transform transition-all animate-scaleUp">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-lg border border-amber-500/30">
              <i className="fas fa-boxes-packing"></i>
            </div>
            <div>
              <h3 className="font-extrabold text-sm tracking-tight">Stock Adjustment</h3>
              <p className="text-[11px] text-slate-400">Update warehouse & shop floor counts</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <i className="fas fa-times text-sm"></i>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Product Select */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Select Inventory Product *
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              required
            >
              <option value="">-- Choose a product from catalog --</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} (SKU: {p.sku || 'N/A'} • In Stock: {p.quantity || 0} {p.unit || 'pcs'})
                </option>
              ))}
            </select>
          </div>

          {/* Live Stock Calculator Card */}
          {product && (
            <div className="bg-gradient-to-br from-indigo-50/70 to-blue-50/40 border border-indigo-100 rounded-2xl p-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider block">Current</span>
                  <span className="text-base font-black text-gray-900 mt-0.5 block">{currentStock}</span>
                </div>
                <div className="flex flex-col items-center justify-center">
                  <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider block">
                    {adjustmentType === 'add' ? '+ Adding' : '- Removing'}
                  </span>
                  <span className="text-xs font-black text-indigo-700 mt-0.5 block">{adjustQty || 0}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider block">Resulting</span>
                  <span className={`text-base font-black mt-0.5 block ${projectedStock <= (product.reorderLevel || 10) ? 'text-amber-600' : 'text-emerald-700'}`}>
                    {projectedStock}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Adjustment Direction */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Adjustment Operation *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAdjustmentType('add')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  adjustmentType === 'add'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <i className="fas fa-plus-circle text-emerald-600"></i>
                <span>Add Stock (+)</span>
              </button>
              <button
                type="button"
                onClick={() => setAdjustmentType('remove')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  adjustmentType === 'remove'
                    ? 'bg-rose-50 border-rose-500 text-rose-800 shadow-xs'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <i className="fas fa-minus-circle text-rose-600"></i>
                <span>Reduce Stock (-)</span>
              </button>
            </div>
          </div>

          {/* Quantity & Reason Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Quantity Units *
              </label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                placeholder="e.g. 25"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Reason *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                required
              >
                <option value="received">Direct Stock Received</option>
                <option value="correction">Audit Count Correction</option>
                <option value="return">Customer Return</option>
                <option value="damaged">Damaged / Broken</option>
                <option value="expired">Expired Stock</option>
                <option value="theft">Loss / Discrepancy</option>
                <option value="other">Other Operational</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Remarks / Internal Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
              placeholder="e.g. Batch verified by inventory manager"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !quantity || adjustQty <= 0}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-check"></i>
                  <span>Apply Stock Change</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StockAdjustment;