import React, { useState, useEffect } from 'react';

const SupplierForm = ({ supplier, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    gstin: '',
    paymentTerms: 'Net 30',
    creditLimit: 0,
    status: 'active',
    rating: 5
  });

  const [errors, setErrors] = useState({});
  const paymentTermsOptions = ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Net 90', 'Immediate / Cash', 'Advance'];

  useEffect(() => {
    if (supplier) {
      setFormData({
        ...supplier,
        paymentTerms: supplier.paymentTerms || 'Net 30',
        creditLimit: Number(supplier.creditLimit || 0),
        rating: Number(supplier.rating || 5),
        status: supplier.status || 'active'
      });
    }
  }, [supplier]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name || !formData.name.trim()) {
      newErrors.name = 'Supplier partner company name is required';
    }

    if (!formData.contactEmail || !formData.contactEmail.trim()) {
      newErrors.contactEmail = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail.trim())) {
      newErrors.contactEmail = 'Please provide a valid email format';
    }

    if (!formData.contactPhone || !formData.contactPhone.trim()) {
      newErrors.contactPhone = 'Contact phone number is required';
    } else {
      const digitsOnly = formData.contactPhone.replace(/\D/g, '');
      if (digitsOnly.length < 10 || digitsOnly.length > 12) {
        newErrors.contactPhone = 'Please provide a valid 10-digit phone number';
      }
    }

    if (!formData.address || !formData.address.trim()) {
      newErrors.address = 'Warehouse or hub address is required';
    }

    if (formData.gstin && formData.gstin.trim()) {
      const cleanGstin = formData.gstin.trim().toUpperCase();
      if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGstin)) {
        newErrors.gstin = 'Invalid GSTIN format (e.g. 27ABCDE1234F1Z5)';
      }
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
        contactPerson: formData.contactPerson ? formData.contactPerson.trim() : '',
        contactEmail: formData.contactEmail ? formData.contactEmail.trim() : '',
        contactPhone: formData.contactPhone ? formData.contactPhone.trim() : '',
        address: formData.address ? formData.address.trim() : '',
        gstin: formData.gstin ? formData.gstin.trim().toUpperCase() : '',
        creditLimit: parseFloat(formData.creditLimit) || 0,
        rating: parseInt(formData.rating, 10) || 5
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'creditLimit' || name === 'rating'
        ? (value === '' ? '' : Number(value))
        : (name === 'gstin' ? value.toUpperCase() : value)
    }));

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[120] p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-gray-100 overflow-hidden transform transition-all animate-scaleUp max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-lg border border-indigo-500/30">
              <i className="fas fa-handshake"></i>
            </div>
            <div>
              <h3 className="font-extrabold text-sm tracking-tight">
                {supplier ? 'Edit Supplier Partner' : 'Add Supplier Partner'}
              </h3>
              <p className="text-[11px] text-slate-400">
                Manage verified B2B distributor credentials, delivery terms & catalog linkage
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

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Section 1: Partner Identity & Status */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold">
                1
              </span>
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-700">
                Partner Identity & Classification
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Company / Distributor Name *
                </label>
                <div className="relative">
                  <i className="fas fa-building absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                  <input
                    type="text"
                    name="name"
                    value={formData.name || ''}
                    onChange={handleChange}
                    placeholder="e.g. Adani Wilmar Wholesale Hub, Samsung Electronics B2B"
                    className={`w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:outline-none transition-all ${
                      errors.name ? 'border-rose-300 focus:border-rose-500 bg-rose-50/30' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                </div>
                {errors.name && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center space-x-1">
                    <i className="fas fa-exclamation-circle text-[10px]"></i>
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Key Contact Person
                </label>
                <div className="relative">
                  <i className="fas fa-user-tie absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                  <input
                    type="text"
                    name="contactPerson"
                    value={formData.contactPerson || ''}
                    onChange={handleChange}
                    placeholder="e.g. Rajesh Singhania (Head of Accounts)"
                    className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Partner Status
                  </label>
                  <select
                    name="status"
                    value={formData.status || 'active'}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                  >
                    <option value="active">Active Vendor</option>
                    <option value="inactive">On Hold / Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Rating Grade
                  </label>
                  <select
                    name="rating"
                    value={formData.rating || 5}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                  >
                    <option value="5">★★★★★ (5 Stars)</option>
                    <option value="4">★★★★☆ (4 Stars)</option>
                    <option value="3">★★★☆☆ (3 Stars)</option>
                    <option value="2">★★☆☆☆ (2 Stars)</option>
                    <option value="1">★☆☆☆☆ (1 Star)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Direct Communications & Hub Location */}
          <div className="pt-2 border-t border-gray-100">
            <div className="flex items-center space-x-2 mb-3">
              <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-[10px] font-bold">
                2
              </span>
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-700">
                Contact & Logistics Dispatch
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <i className="fas fa-envelope absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                  <input
                    type="email"
                    name="contactEmail"
                    value={formData.contactEmail || ''}
                    onChange={handleChange}
                    placeholder="orders@partnerhub.com"
                    className={`w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:outline-none transition-all ${
                      errors.contactEmail ? 'border-rose-300 focus:border-rose-500 bg-rose-50/30' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                </div>
                {errors.contactEmail && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center space-x-1">
                    <i className="fas fa-exclamation-circle text-[10px]"></i>
                    <span>{errors.contactEmail}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Contact Phone / WhatsApp *
                </label>
                <div className="relative">
                  <i className="fas fa-phone-alt absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                  <input
                    type="text"
                    name="contactPhone"
                    value={formData.contactPhone || ''}
                    onChange={handleChange}
                    placeholder="+91 98200 12345"
                    className={`w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border rounded-xl text-xs font-semibold text-gray-800 focus:bg-white focus:outline-none transition-all ${
                      errors.contactPhone ? 'border-rose-300 focus:border-rose-500 bg-rose-50/30' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                </div>
                {errors.contactPhone && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center space-x-1">
                    <i className="fas fa-exclamation-circle text-[10px]"></i>
                    <span>{errors.contactPhone}</span>
                  </p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Warehouse Logistics / Regional Hub Address *
                </label>
                <div className="relative">
                  <i className="fas fa-map-marker-alt absolute left-3.5 top-3 text-gray-400 text-xs"></i>
                  <textarea
                    rows={2}
                    name="address"
                    value={formData.address || ''}
                    onChange={handleChange}
                    placeholder="Complete street address, industrial zone, city, state and PIN code..."
                    className={`w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border rounded-xl text-xs font-medium text-gray-800 focus:bg-white focus:outline-none transition-all ${
                      errors.address ? 'border-rose-300 focus:border-rose-500 bg-rose-50/30' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                </div>
                {errors.address && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center space-x-1">
                    <i className="fas fa-exclamation-circle text-[10px]"></i>
                    <span>{errors.address}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Commercial Terms & Tax Compliance */}
          <div className="pt-2 border-t border-gray-100">
            <div className="flex items-center space-x-2 mb-3">
              <span className="w-6 h-6 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-[10px] font-bold">
                3
              </span>
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-700">
                Commercial Agreement & GST Compliance
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  GSTIN Tax Identifier
                </label>
                <div className="relative">
                  <i className="fas fa-stamp absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                  <input
                    type="text"
                    name="gstin"
                    maxLength={15}
                    value={formData.gstin || ''}
                    onChange={handleChange}
                    placeholder="27ABCDE1234F1Z5"
                    className={`w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border rounded-xl text-xs font-mono font-bold text-gray-900 focus:bg-white focus:outline-none transition-all uppercase ${
                      errors.gstin ? 'border-rose-300 focus:border-rose-500 bg-rose-50/30' : 'border-gray-200 focus:border-indigo-600'
                    }`}
                  />
                </div>
                {errors.gstin && (
                  <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center space-x-1">
                    <i className="fas fa-exclamation-circle text-[9px]"></i>
                    <span>{errors.gstin}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Payment Settlement Terms
                </label>
                <select
                  name="paymentTerms"
                  value={formData.paymentTerms || 'Net 30'}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                >
                  {paymentTermsOptions.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  B2B Credit Line Limit (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-black text-xs">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    name="creditLimit"
                    value={formData.creditLimit === 0 ? '' : formData.creditLimit}
                    onChange={handleChange}
                    placeholder="0"
                    className="w-full pl-8 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-black text-gray-900 focus:bg-white focus:border-indigo-600 focus:outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Form Action Footer */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-end space-x-3 shrink-0">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 active:scale-95 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-200 transition-all cursor-pointer flex items-center space-x-2"
            >
              <i className="fas fa-check text-xs"></i>
              <span>{supplier ? 'Save Partner Changes' : 'Add Supplier Partner'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SupplierForm;