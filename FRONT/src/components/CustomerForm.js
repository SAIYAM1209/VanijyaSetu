import React, { useState, useEffect } from 'react';

const CustomerForm = ({ customer, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    gstin: '',
    status: 'active',
    creditLimit: 0,
    paymentTerms: '30 days'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || '',
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || '',
        gstin: customer.gstin || '',
        status: customer.status || 'active',
        creditLimit: customer.creditLimit || 0,
        paymentTerms: customer.paymentTerms || '30 days',
        id: customer.id
      });
    }
  }, [customer]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name || !formData.name.trim()) {
      newErrors.name = 'Customer / Company name is required';
    }
    
    if (formData.email && formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Invalid email address format';
    }
    
    if (!formData.phone || !formData.phone.trim()) {
      newErrors.phone = 'Phone / WhatsApp number is required';
    } else if (formData.phone.replace(/\D/g, '').length < 10) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }
    
    if (formData.gstin && formData.gstin.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstin.trim().toUpperCase())) {
      newErrors.gstin = 'Invalid GSTIN format (e.g. 27ABCDE1234F1Z5)';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit({
        ...formData,
        name: formData.name.trim(),
        email: (formData.email || '').trim(),
        phone: (formData.phone || '').trim(),
        address: (formData.address || '').trim(),
        gstin: (formData.gstin || '').trim().toUpperCase(),
        creditLimit: Number(formData.creditLimit) || 0
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'gstin' ? value.toUpperCase() : value
    }));
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-gray-100 flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center text-sm">
              <i className="fas fa-user-plus"></i>
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {customer ? 'Edit Client Profile' : 'Register New Customer'}
              </h2>
              <p className="text-xs text-slate-400">
                {customer ? `Update details for ${customer.name}` : 'Add client to database with credit & tax details'}
              </p>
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

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Section 1: Basic Identity */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 pb-1 border-b border-gray-100 flex items-center space-x-1.5">
              <i className="fas fa-id-card text-xs"></i>
              <span>Basic Identity & Contact</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Customer / Business Name *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Apex Industrial Supplies Ltd"
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs font-semibold focus:bg-white focus:outline-none transition-all ${
                      errors.name ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-100' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                  <i className="fas fa-building absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                </div>
                {errors.name && <p className="mt-1 text-[11px] text-rose-600 font-bold">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Mobile / WhatsApp Number *
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs font-semibold focus:bg-white focus:outline-none transition-all ${
                      errors.phone ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-100' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                  <i className="fab fa-whatsapp absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 text-xs"></i>
                </div>
                {errors.phone && <p className="mt-1 text-[11px] text-rose-600 font-bold">{errors.phone}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Email Address (Optional)
                </label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="accounts@apexsupplies.com"
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs font-semibold focus:bg-white focus:outline-none transition-all ${
                      errors.email ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-100' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                  <i className="fas fa-envelope absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                </div>
                {errors.email && <p className="mt-1 text-[11px] text-rose-600 font-bold">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:border-indigo-600 focus:outline-none"
                >
                  <option value="active">Active (Verified Client)</option>
                  <option value="inactive">Inactive / On Hold</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Taxation & Address */}
          <div className="space-y-4 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 pb-1 border-b border-gray-100 flex items-center space-x-1.5">
              <i className="fas fa-receipt text-xs"></i>
              <span>Tax & Commercial Ledger Details</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  GSTIN (15 Digits)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="gstin"
                    maxLength={15}
                    value={formData.gstin}
                    onChange={handleChange}
                    placeholder="27AAAAA0000A1Z5"
                    className={`w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs font-mono font-bold uppercase focus:bg-white focus:outline-none transition-all ${
                      errors.gstin ? 'border-rose-400 focus:border-rose-500 ring-2 ring-rose-100' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                  <i className="fas fa-stamp absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                </div>
                {errors.gstin && <p className="mt-1 text-[11px] text-rose-600 font-bold">{errors.gstin}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Credit Limit (Rs.)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="500"
                    name="creditLimit"
                    value={formData.creditLimit}
                    onChange={handleChange}
                    placeholder="50000"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:bg-white focus:border-indigo-600 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">INR</span>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Billing & Delivery Address
                </label>
                <textarea
                  name="address"
                  rows={2}
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Plot No. 42, GIDC Industrial Estate, Mumbai, Maharashtra 400001"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-100 flex items-center space-x-1.5 cursor-pointer"
            >
              <i className="fas fa-check-circle"></i>
              <span>{customer ? 'Update Client' : 'Save & Register Client'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomerForm;