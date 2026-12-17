import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { generateQuotationPdf, formatCurrency } from '../utils/pdfGenerator';

const QuotationsPage = () => {
  const { user } = useAuth();
  const { quotations = [], customers = [], products = [], addQuotation, updateQuotation, deleteQuotation, convertQuotationToInvoice, addActivity } = useData();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [convertingId, setConvertingId] = useState(null);

  // New Quote Form State
  const initialForm = {
    customer: '',
    customerId: '',
    validityDays: 15,
    notes: 'Quotation valid for 15 days from date of issue.',
    items: [{ item_name: '', quantity: 1, price: 0 }]
  };
  const [formData, setFormData] = useState(initialForm);

  const filteredQuotes = quotations.filter(q => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = !searchTerm || (
      (q.customer && q.customer.toLowerCase().includes(term)) ||
      (q.id && q.id.toLowerCase().includes(term))
    );
    const matchesStatus = filterStatus === 'all' || q.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleAddItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { item_name: '', quantity: 1, price: 0 }]
    }));
  };

  const handleRemoveItem = (index) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index)
    }));
  };

  const handleItemChange = (index, field, value) => {
    setFormData(prev => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };
      return { ...prev, items };
    });
  };

  const handleProductSelect = (index, prod) => {
    setFormData(prev => {
      const items = [...prev.items];
      items[index] = {
        item_name: prod.name,
        quantity: 1,
        price: Number(prod.price) || 0,
        tax: Number(prod.taxRate) || 18
      };
      return { ...prev, items };
    });
  };

  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.quantity) || 1)), 0);
  };

  const handleSubmitQuote = (e) => {
    e.preventDefault();
    if (!formData.customer.trim()) {
      alert('Please select or specify customer name.');
      return;
    }

    const validItems = formData.items.filter(it => it.item_name && it.item_name.trim());
    if (validItems.length === 0) {
      alert('Please add at least one product item.');
      return;
    }

    const today = new Date();
    const validDate = new Date(today.getTime() + (Number(formData.validityDays) || 15) * 86400000);

    const newQuote = {
      customer: formData.customer.trim(),
      customerId: formData.customerId,
      date: today.toISOString().split('T')[0],
      validUntil: validDate.toISOString().split('T')[0],
      status: 'pending',
      notes: formData.notes,
      items: validItems,
      amount: calculateTotal(validItems)
    };

    addQuotation(newQuote);
    setShowModal(false);
    setFormData(initialForm);
  };

  const handleConvert = async (quote) => {
    if (window.confirm(`Convert Quotation #${quote.id} into an official Tax Invoice? This will automatically deduct inventory stock and record the sale.`)) {
      setConvertingId(quote.id);
      try {
        await convertQuotationToInvoice(quote.id);
        alert(`Success! Quotation #${quote.id} has been converted into an official Tax Invoice.`);
      } catch (err) {
        alert('Failed to convert quotation. Please try again.');
      } finally {
        setConvertingId(null);
      }
    }
  };

  // Professional Quotation PDF Generator (Wrapped client name, executive layout)
  const downloadQuotationPdf = (quote) => {
    generateQuotationPdf(quote, { user, customers });
    addActivity?.({
      action: 'EXPORT',
      module: 'Quotation',
      details: `Exported quotation PDF for #${quote.id}`
    });
  };

  return (
    <div className="w-full max-w-full min-w-0 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
              {user?.organizationName}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500 font-semibold">Estimates & Proposals</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Quotations & Estimates
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Issue commercial quotes, generate formal proposals, and convert directly to Tax Invoices in 1-click
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 hover:shadow-indigo-200 transition-all flex items-center space-x-2 cursor-pointer flex-shrink-0"
        >
          <i className="fas fa-plus"></i>
          <span>Create New Quotation</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs mb-6 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search quotation ID, customer..."
            className="w-full pl-9 pr-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          {['all', 'pending', 'converted'].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                filterStatus === status
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Quotations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredQuotes.map(quote => {
          const isConverted = quote.status === 'converted';

          return (
            <div key={quote.id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-lg">
                      {quote.id}
                    </span>
                    <h3 className="text-base font-bold text-gray-900 mt-2 truncate">{quote.customer}</h3>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isConverted ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {quote.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-gray-600 mb-4 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Issued On:</span>
                    <span className="font-semibold text-gray-800">{new Date(quote.date).toLocaleDateString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Valid Until:</span>
                    <span className="font-semibold text-gray-800">{new Date(quote.validUntil || quote.date).toLocaleDateString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-gray-200">
                    <span className="font-bold text-gray-700">Estimated Total:</span>
                    <span className="font-extrabold text-indigo-700 text-sm">{formatCurrency(quote.amount)}</span>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Items Summary</p>
                  <ul className="text-xs text-gray-700 space-y-1 max-h-24 overflow-y-auto">
                    {(quote.items || []).map((it, idx) => (
                      <li key={idx} className="flex justify-between text-gray-600">
                        <span className="truncate mr-2">• {it.item_name || it.name}</span>
                        <span className="font-semibold whitespace-nowrap">x{it.quantity}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Actions Strip */}
              <div className="pt-3 border-t border-gray-100 space-y-2">
                {!isConverted ? (
                  <button
                    type="button"
                    onClick={() => handleConvert(quote)}
                    disabled={convertingId === quote.id}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <i className="fas fa-magic text-emerald-200"></i>
                    <span>{convertingId === quote.id ? 'Converting...' : 'Convert to Tax Invoice'}</span>
                  </button>
                ) : (
                  <div className="p-1.5 bg-emerald-50 text-emerald-800 rounded-xl text-center text-xs font-bold border border-emerald-100">
                    <i className="fas fa-check-circle mr-1 text-emerald-600"></i>
                    Converted to Live Invoice
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => downloadQuotationPdf(quote)}
                    className="py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1"
                  >
                    <i className="fas fa-file-pdf text-red-500"></i>
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this quotation?')) {
                        deleteQuotation(quote.id);
                      }
                    }}
                    className="py-1.5 bg-gray-50 hover:bg-red-50 hover:text-red-600 text-gray-600 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1"
                  >
                    <i className="fas fa-trash-alt text-xs"></i>
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredQuotes.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 p-8">
          <i className="fas fa-file-invoice text-4xl text-gray-300 mb-3"></i>
          <h3 className="text-base font-bold text-gray-800">No Quotations Found</h3>
          <p className="text-xs text-gray-500 mt-1 mb-4">Draft client proposals and convert them to invoices when approved.</p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
          >
            Create First Quotation
          </button>
        </div>
      )}

      {/* Create Quotation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto animate-fadeIn">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900">Create New Quotation / Estimate</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleSubmitQuote} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Customer / Client</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter or select customer name"
                    value={formData.customer}
                    onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                  {customers.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {customers.slice(0, 3).map(c => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setFormData({ ...formData, customer: c.name, customerId: c.id })}
                          className="text-[10px] bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-2 py-0.5 rounded-md font-semibold"
                        >
                          + {c.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Validity Period (Days)</label>
                  <select
                    value={formData.validityDays}
                    onChange={(e) => setFormData({ ...formData, validityDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                  >
                    <option value={7}>7 Days</option>
                    <option value={15}>15 Days (Recommended)</option>
                    <option value={30}>30 Days</option>
                    <option value={60}>60 Days</option>
                  </select>
                </div>
              </div>

              {/* Items Table */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-bold text-gray-700 uppercase">Items & Pricing</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    + Add Item Row
                  </button>
                </div>

                <div className="space-y-2">
                  {formData.items.map((it, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <input
                        type="text"
                        placeholder="Item name / description"
                        value={it.item_name}
                        onChange={(e) => handleItemChange(idx, 'item_name', e.target.value)}
                        className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium"
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={it.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                        className="w-16 px-2 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-center font-medium"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Price"
                        value={it.price}
                        onChange={(e) => handleItemChange(idx, 'price', Number(e.target.value))}
                        className="w-24 px-2 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-right font-medium"
                      />
                      {formData.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-gray-400 hover:text-red-600 p-1"
                        >
                          <i className="fas fa-trash-alt text-xs"></i>
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {products.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <span className="text-[10px] text-gray-400 font-bold uppercase mr-1">Quick Select:</span>
                    {products.slice(0, 4).map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleProductSelect(formData.items.length - 1, p)}
                        className="text-[10px] bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-0.5 rounded-md"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Total & Submit */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-500">Quotation Total</span>
                  <p className="text-xl font-extrabold text-indigo-700">
                    Rs. {calculateTotal(formData.items).toFixed(2)}
                  </p>
                </div>

                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100"
                  >
                    Save Quotation
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuotationsPage;
