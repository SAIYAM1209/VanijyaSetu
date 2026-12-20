import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useNavigate, Link } from 'react-router-dom';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const LoginPage = () => {
  const { login, user } = useAuth();
  const { refetchData, addActivity } = useData();
  const navigate = useNavigate();

  // Multi-Tenant Organization state
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [manualOrgName, setManualOrgName] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const [isOrgConfirmed, setIsOrgConfirmed] = useState(false);
  const [selectedRole, setSelectedRole] = useState('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  
  // Forgot password modal state (2-step Email OTP flow)
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetStep, setResetStep] = useState(1); // 1: enter email, 2: enter OTP + new password
  const [resetLoading, setResetLoading] = useState(false);
  const [resetForm, setResetForm] = useState({
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  // Free trial modal state
  const [showFreeTrial, setShowFreeTrial] = useState(false);
  const [trialForm, setTrialForm] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    businessType: '',
    employeeCount: ''
  });
  const [trialError, setTrialError] = useState('');
  const [trialSuccess, setTrialSuccess] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Fetch organizations from PostgreSQL database on mount
  useEffect(() => {
    fetch(`${BASE_URL}/api/organizations`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setOrganizations(data);
        }
      })
      .catch(err => {
        console.error('Failed to load organizations from API:', err);
        const fallback = [
          { id: 1, code: 'grocery', name: 'FreshMart Supermarket', type: 'Grocery & Daily Needs', description: 'Daily essentials, fresh produce, dairy, staples, and FMCG supplies' },
          { id: 2, code: 'electronics', name: 'Voltix Electronics & Gadgets', type: 'Consumer Electronics & IT', description: 'Laptops, smartphones, audio systems, smart TVs, and tech accessories' },
          { id: 3, code: 'medicine', name: 'MediCare Pharmacy & Healthcare', type: 'Pharmacy & Medical Supplies', description: 'Prescription medicines, healthcare products, medical devices, and wellness items' }
        ];
        setOrganizations(fallback);
      });
  }, []);

  // Handle click outside to close organization dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Scroll highlighted dropdown option into view during keyboard navigation
  useEffect(() => {
    if (isDropdownOpen && highlightedIndex >= 0) {
      const el = document.getElementById(`org-opt-${highlightedIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [highlightedIndex, isDropdownOpen]);

  const currentOrg = organizations.find(o => o.id.toString() === selectedOrgId.toString());

  // Database credentials helper config for the 3 organizations
  const orgCredsHelp = {
    '1': {
      grocery: true,
      admin: { user: 'admin', pass: 'grocery123', name: 'Ramesh Sharma' },
      cashier: { user: 'cashier', pass: 'cashier123', name: 'Sunil Verma' },
      stock_manager: { user: 'stock_manager', pass: 'stock123', name: 'Pooja Patel' }
    },
    '2': {
      electronics: true,
      admin: { user: 'admin', pass: 'electro123', name: 'Vikram Mehta' },
      cashier: { user: 'cashier', pass: 'cashier123', name: 'Amit Shah' },
      stock_manager: { user: 'stock_manager', pass: 'stock123', name: 'Kunal Roy' }
    },
    '3': {
      medicine: true,
      admin: { user: 'admin', pass: 'pharma123', name: 'Dr. Arvind Joshi' },
      cashier: { user: 'cashier', pass: 'cashier123', name: 'Deepak Tiwari' },
      stock_manager: { user: 'stock_manager', pass: 'stock123', name: 'Neha Gupta' }
    }
  };

  // Filter organizations dynamically based on typed text
  const filteredOrgs = organizations.filter(org => {
    if (!manualOrgName.trim()) return true;
    const query = manualOrgName.trim().toLowerCase();
    return (
      org.name.toLowerCase().includes(query) ||
      org.code.toLowerCase().includes(query) ||
      (org.type && org.type.toLowerCase().includes(query))
    );
  });

  // Check if current typed/selected organization is registered in database
  const matchedRegisteredOrg = organizations.find(o => 
    (selectedOrgId && o.id.toString() === selectedOrgId.toString()) ||
    (manualOrgName.trim() && (
      o.name.toLowerCase() === manualOrgName.trim().toLowerCase() ||
      o.code.toLowerCase() === manualOrgName.trim().toLowerCase()
    ))
  );

  const isUnregisteredName = Boolean(manualOrgName.trim() && !matchedRegisteredOrg);

  const handleSelectOrgItem = (org) => {
    setSelectedOrgId(org.id.toString());
    setManualOrgName(org.name);
    setIsDropdownOpen(false);
    setHighlightedIndex(-1);
    setLoginError('');
  };

  const handleInputChange = (val) => {
    setManualOrgName(val);
    setIsDropdownOpen(true);
    setHighlightedIndex(0);
    setLoginError('');
    if (val.trim()) {
      const cleanTyped = val.trim().toLowerCase();
      const exactMatched = organizations.find(o => 
        o.name.toLowerCase() === cleanTyped ||
        o.code.toLowerCase() === cleanTyped
      );
      if (exactMatched) {
        setSelectedOrgId(exactMatched.id.toString());
      } else {
        const partialMatched = organizations.find(o => 
          o.name.toLowerCase().includes(cleanTyped) ||
          o.code.toLowerCase().includes(cleanTyped)
        );
        if (partialMatched) {
          setSelectedOrgId(partialMatched.id.toString());
        } else {
          setSelectedOrgId('');
        }
      }
    } else {
      setSelectedOrgId('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(0);
      } else if (filteredOrgs.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % filteredOrgs.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setHighlightedIndex(filteredOrgs.length - 1);
      } else if (filteredOrgs.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + filteredOrgs.length) % filteredOrgs.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isDropdownOpen && highlightedIndex >= 0 && highlightedIndex < filteredOrgs.length) {
        handleSelectOrgItem(filteredOrgs[highlightedIndex]);
      } else {
        handleProceedToLogin();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsDropdownOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const handleProceedToLogin = () => {
    setLoginError('');
    setIsDropdownOpen(false);

    if (!manualOrgName.trim()) {
      setLoginError('Please type or select an organization from the dropdown list.');
      setIsDropdownOpen(true);
      return;
    }

    const matched = organizations.find(o => 
      (selectedOrgId && o.id.toString() === selectedOrgId.toString()) ||
      o.name.toLowerCase() === manualOrgName.trim().toLowerCase() ||
      o.code.toLowerCase() === manualOrgName.trim().toLowerCase()
    );

    if (!matched) {
      setLoginError(`"${manualOrgName}" is not a registered organization. Please select a registered organization to sign in.`);
      setIsDropdownOpen(true);
      return;
    }

    const effectiveOrgId = matched.id.toString();
    setSelectedOrgId(effectiveOrgId);
    setManualOrgName(matched.name);
    setIsOrgConfirmed(true);

    const targetRole = selectedRole || 'admin';
    setSelectedRole(targetRole);
    const creds = orgCredsHelp[effectiveOrgId]?.[targetRole];
    if (creds) {
      setUsername(creds.user);
      // Only auto-fill password for cashier, require manual password for admin and stock_manager
      if (targetRole === 'cashier') {
        setPassword(creds.pass);
      } else {
        setPassword('');
      }
    } else {
      setUsername(targetRole);
      setPassword('');
    }
  };

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setLoginError('');
    const effectiveOrgId = selectedOrgId || '1';
    const creds = orgCredsHelp[effectiveOrgId]?.[role];
    if (creds) {
      setUsername(creds.user);
      // Only auto-fill password for cashier, require manual password for admin and stock_manager
      if (role === 'cashier') {
        setPassword(creds.pass);
      } else {
        setPassword('');
      }
    } else {
      setUsername(role);
      setPassword('');
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setLoginError('');

    const effectiveOrgId = selectedOrgId || '1';

    if (!selectedRole) {
      setLoginError('Please select your role.');
      return;
    }

    if (!username.trim() || !password) {
      setLoginError('Please enter both username and password.');
      return;
    }

    setLoginLoading(true);

    try {
      const response = await fetch(`${BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: parseInt(effectiveOrgId, 10),
          username: username.trim(),
          password: password,
          role: selectedRole
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setLoginError(data.error || 'Invalid credentials for the selected organization.');
        setLoginLoading(false);
        return;
      }

      // Successful login from PostgreSQL database!
      login({
        ...data.user,
        organizationName: manualOrgName.trim() || data.user.organization_name || data.user.organizationName,
        businessName: manualOrgName.trim() || data.user.organization_name || data.user.businessName
      });
      
      addActivity?.({
        user: data.user.name || data.user.username,
        userId: `EMP-00${data.user.id || 1}`,
        role: data.user.role,
        action: 'LOGIN',
        module: 'Auth',
        details: `Operator ${data.user.name || data.user.username} authenticated as ${(data.user.role || '').toUpperCase()} for ${manualOrgName.trim() || data.user.organization_name}`,
        organizationId: data.user.organizationId || effectiveOrgId
      });

      // Trigger data refetch for this organization
      if (refetchData) {
        setTimeout(() => refetchData(), 100);
      }

      switch(data.user.role) {
        case 'admin':
          navigate('/dashboard');
          break;
        case 'cashier':
          navigate('/invoices');
          break;
        case 'stock_manager':
          navigate('/inventory');
          break;
        default:
          navigate('/dashboard');
      }
    } catch (err) {
      console.error('Login error:', err);
      setLoginError('Could not connect to backend server. Make sure BACK is running on port 3001.');
    } finally {
      setLoginLoading(false);
    }
  };

  const openForgotPasswordModal = () => {
    setResetStep(1);
    setResetForm({ email: '', otp: '', newPassword: '', confirmPassword: '' });
    setResetError('');
    setResetSuccess('');
    setShowForgotPassword(true);
  };

  const closeForgotPasswordModal = () => {
    setShowForgotPassword(false);
    setResetStep(1);
    setResetForm({ email: '', otp: '', newPassword: '', confirmPassword: '' });
    setResetError('');
    setResetSuccess('');
  };

  const handleRequestResetOtp = async (e) => {
    e?.preventDefault();
    const cleanEmail = resetForm.email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setResetError('Please enter a valid email address.');
      return;
    }

    setResetLoading(true);
    setResetError('');
    setResetSuccess('');

    try {
      const response = await fetch(`${BASE_URL}/api/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          organizationId: parseInt(selectedOrgId || '1', 10)
        })
      });
      const data = await response.json();

      if (!response.ok) {
        setResetError(data.error || 'Unable to send reset OTP.');
        return;
      }

      setResetSuccess(data.message || `Verification OTP sent to ${cleanEmail}. Check your inbox.`);
      setResetStep(2);
    } catch (err) {
      console.error('Forgot password error:', err);
      setResetError('Cannot connect to server. Please try again in a moment.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const { email, otp, newPassword, confirmPassword } = resetForm;

    if (!otp.trim() || !newPassword || !confirmPassword) {
      setResetError('Please enter the 6-digit OTP and your new password.');
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      setResetError('OTP must be a 6-digit number.');
      return;
    }

    if (newPassword.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    setResetError('');
    setResetSuccess('');

    try {
      const response = await fetch(`${BASE_URL}/api/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
          newPassword,
          organizationId: parseInt(selectedOrgId || '1', 10)
        })
      });
      const data = await response.json();

      if (!response.ok) {
        setResetError(data.error || 'Failed to reset password.');
        return;
      }

      setResetSuccess(data.message || 'Password updated successfully!');
      setPassword('');

      setTimeout(() => {
        closeForgotPasswordModal();
      }, 2000);
    } catch (err) {
      console.error('Reset password error:', err);
      setResetError('Cannot connect to server. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleFreeTrial = (e) => {
    e.preventDefault();
    const { businessName, ownerName, email, phone, businessType, employeeCount } = trialForm;
    
    if (!businessName || !ownerName || !email || !phone || !businessType || !employeeCount) {
      setTrialError('Please fill all fields.');
      return;
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setTrialError('Please enter a valid email.');
      return;
    }
    
    if (!/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
      setTrialError('Phone must be 10 digits.');
      return;
    }
    
    setTrialSuccess(`Welcome ${businessName}! Your 30-day free trial has been activated for ${employeeCount} employees.`);
    setTrialError('');
    
    setTimeout(() => {
      setShowFreeTrial(false);
      setTrialForm({ businessName: '', ownerName: '', email: '', phone: '', businessType: '', employeeCount: '' });
      setTrialSuccess('');
    }, 4000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle light background accents */}
      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-50/70 via-slate-50 to-purple-50/50 pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-indigo-100/40 to-transparent blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center mb-6">
        <Link 
          to="/" 
          className="inline-flex items-center space-x-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-1.5 rounded-full transition-all mb-4"
        >
          <i className="fas fa-arrow-left text-[10px]"></i>
          <span>Back to Home</span>
        </Link>
        <div className="flex items-center justify-center space-x-3 mb-2">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <i className="fas fa-layer-group text-lg"></i>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
            Vanijya<span className="text-indigo-600">Setu</span>
          </h1>
        </div>
        <p className="mt-1 text-sm text-gray-500 font-medium">
          Cloud-Native Multi-Tenant ERP &amp; Retail POS
        </p>
      </div>

      {/* Login Card */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        {!isOrgConfirmed ? (
          /* Step 1: Single Typing Area with Dynamic Dropdown */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl shadow-xl shadow-slate-200/70 border border-gray-100">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs">
                <i className="fas fa-building text-xl"></i>
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Select Organization</h2>
              <p className="text-sm text-gray-500 mt-1">Start typing your organization name to select from the dropdown</p>
            </div>

            {loginError && (
              <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start space-x-2.5">
                <i className="fas fa-exclamation-triangle text-red-500 mt-0.5 flex-shrink-0"></i>
                <span className="font-medium">{loginError}</span>
              </div>
            )}

            <div className="space-y-4">
              {/* Single Typing Area with Real-time Dropdown */}
              <div ref={dropdownRef} className="relative">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Organization / Shop Name
                  </label>
                  <span className="text-[11px] text-gray-400 flex items-center">
                    <i className="fas fa-keyboard mr-1 text-[10px]"></i> Use ↑ ↓ arrows to navigate
                  </span>
                </div>
                <div className="relative">
                  <i className="fas fa-store absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500 text-sm pointer-events-none"></i>
                  <input
                    type="text"
                    value={manualOrgName}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onFocus={() => setIsDropdownOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type organization name (e.g. FreshMart, Voltix...)"
                    className={`w-full pl-11 pr-20 py-3.5 bg-white hover:bg-gray-50 focus:bg-white border-2 rounded-xl focus:ring-4 focus:outline-none transition-all text-gray-900 text-sm font-semibold placeholder-gray-400 ${
                      isUnregisteredName 
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-100' 
                        : matchedRegisteredOrg 
                        ? 'border-emerald-300 focus:border-emerald-500 focus:ring-emerald-100'
                        : 'border-indigo-200 focus:border-indigo-600 focus:ring-indigo-100'
                    }`}
                    autoComplete="off"
                  />
                  
                  {/* Action buttons inside input: Clear button and Dropdown toggle */}
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-1">
                    {manualOrgName && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualOrgName('');
                          setSelectedOrgId('');
                          setHighlightedIndex(-1);
                          setIsDropdownOpen(true);
                        }}
                        className="text-gray-400 hover:text-gray-600 p-1.5 text-xs rounded-md transition-colors cursor-pointer"
                        title="Clear"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="text-indigo-600 hover:text-indigo-800 p-1.5 text-xs rounded-md hover:bg-indigo-50 transition-colors cursor-pointer"
                      title="Toggle dropdown list"
                    >
                      <i className={`fas ${isDropdownOpen ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
                    </button>
                  </div>
                </div>

                {/* Dropdown list that opens based on typing or focus */}
                {isDropdownOpen && (
                  <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 max-h-72 overflow-y-auto z-50 divide-y divide-gray-100 animate-fadeIn">
                    <div className="p-2.5 bg-gray-50/95 text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between border-b border-gray-100">
                      <span className="flex items-center space-x-1.5">
                        <span>{manualOrgName.trim() ? 'Matching Organizations' : 'Registered Organizations'}</span>
                        <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-50 px-1.5 py-0.5 rounded-full">{filteredOrgs.length} found</span>
                      </span>
                      <span className="text-[10px] text-gray-400 font-normal flex items-center">
                        <i className="fas fa-arrows-up-down text-[9px] mr-1"></i> use ↑ ↓ & Enter
                      </span>
                    </div>

                    {filteredOrgs.length > 0 ? (
                      filteredOrgs.map((org, index) => {
                        const isSelected = selectedOrgId.toString() === org.id.toString();
                        const isHighlighted = highlightedIndex === index;
                        return (
                          <button
                            key={org.id}
                            id={`org-opt-${index}`}
                            type="button"
                            onMouseEnter={() => setHighlightedIndex(index)}
                            onClick={() => handleSelectOrgItem(org)}
                            className={`w-full p-3 text-left flex items-start space-x-3 transition-colors cursor-pointer ${
                              isHighlighted
                                ? 'bg-indigo-100/90 text-indigo-950 ring-2 ring-inset ring-indigo-500 font-bold'
                                : isSelected
                                ? 'bg-indigo-50 text-indigo-950 font-medium'
                                : 'hover:bg-slate-50 text-gray-800'
                            }`}
                          >
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                              isHighlighted || isSelected ? 'bg-indigo-600 text-white shadow-xs' : 'bg-indigo-100 text-indigo-600'
                            }`}>
                              <i className={`fas ${
                                org.code === 'grocery' ? 'fa-shopping-basket' :
                                org.code === 'electronics' ? 'fa-bolt' :
                                org.code === 'medicine' ? 'fa-pills' :
                                'fa-store'
                              } text-sm`}></i>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between">
                                <h4 className="text-sm font-bold truncate text-gray-900">{org.name}</h4>
                                <div className="flex items-center space-x-1.5 ml-2 flex-shrink-0">
                                  {isSelected && (
                                    <span className="text-[10px] font-bold text-indigo-600 flex items-center bg-indigo-100 px-2 py-0.5 rounded-full">
                                      <i className="fas fa-check mr-1 text-[8px]"></i> Selected
                                    </span>
                                  )}
                                  {isHighlighted && (
                                    <span className="text-[10px] font-semibold text-indigo-600 bg-white border border-indigo-200 px-1.5 py-0.5 rounded shadow-2xs">
                                      Enter ↵
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-indigo-600 font-medium truncate">{org.type}</p>
                              {org.description && (
                                <p className="text-[11px] text-gray-400 truncate mt-0.5">{org.description}</p>
                              )}
                            </div>
                          </button>
                        );
                      })
                    ) : (
                      /* Not Registered alert inside dropdown */
                      <div className="p-4 text-center bg-red-50/70 rounded-xl m-2.5 border border-red-200">
                        <div className="w-10 h-10 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-xs">
                          <i className="fas fa-times-circle text-lg"></i>
                        </div>
                        <h4 className="text-sm font-bold text-red-900">"{manualOrgName}" is Not Registered</h4>
                        <p className="text-xs text-red-700 mt-1">
                          This organization is not registered in our database.
                        </p>
                        <p className="text-[11px] text-gray-500 mt-2 font-medium">
                          Please select from registered organizations below:
                        </p>
                        <div className="mt-2.5 space-y-1.5 text-left">
                          {organizations.map((org) => (
                            <button
                              key={org.id}
                              type="button"
                              onClick={() => handleSelectOrgItem(org)}
                              className="w-full px-3 py-2 bg-white hover:bg-indigo-50 border border-gray-200 hover:border-indigo-300 rounded-xl text-xs font-bold text-gray-800 hover:text-indigo-600 flex items-center justify-between transition-all cursor-pointer shadow-2xs"
                            >
                              <span className="flex items-center space-x-2">
                                <span>{org.code === 'grocery' ? '🛒' : org.code === 'electronics' ? '⚡' : '💊'}</span>
                                <span>{org.name}</span>
                              </span>
                              <span className="text-[10px] text-indigo-600 font-semibold">{org.type}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Dynamic preview / warning card */}
              {isUnregisteredName ? (
                /* Unregistered organization warning banner */
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-start space-x-3 transition-all animate-fadeIn">
                  <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
                    <i className="fas fa-exclamation-triangle text-base"></i>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 bg-red-100 px-2 py-0.5 rounded-full flex items-center">
                        <i className="fas fa-times-circle mr-1 text-[9px]"></i> Not Registered
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-red-900 truncate mt-0.5">
                      "{manualOrgName}" is not registered
                    </h4>
                    <p className="text-xs text-red-600 mt-0.5">
                      This organization does not exist in the database. Please select a registered organization to sign in.
                    </p>
                  </div>
                </div>
              ) : matchedRegisteredOrg ? (
                /* Registered organization verified card */
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/90 rounded-2xl flex items-start space-x-3 transition-all animate-fadeIn">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                    <i className={`fas ${
                      matchedRegisteredOrg.code === 'grocery' ? 'fa-shopping-basket' :
                      matchedRegisteredOrg.code === 'electronics' ? 'fa-bolt' :
                      matchedRegisteredOrg.code === 'medicine' ? 'fa-pills' :
                      'fa-store'
                    } text-sm`}></i>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/90 px-2 py-0.5 rounded-full flex items-center">
                        <i className="fas fa-check-circle mr-1 text-[9px]"></i> Registered Organization
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-gray-900 truncate mt-0.5">
                      {matchedRegisteredOrg.name}
                    </h4>
                    <p className="text-xs text-emerald-700 font-medium">
                      {matchedRegisteredOrg.type}
                    </p>
                    {matchedRegisteredOrg.description && (
                      <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{matchedRegisteredOrg.description}</p>
                    )}
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                disabled={!manualOrgName.trim() || isUnregisteredName}
                onClick={handleProceedToLogin}
                className="w-full py-3.5 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 hover:shadow-indigo-200 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed text-sm mt-3"
              >
                <span>Continue to Login Form</span>
                <i className="fas fa-arrow-right text-xs"></i>
              </button>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{' '}
                <button
                  type="button"
                  className="text-indigo-600 hover:text-indigo-700 font-bold hover:underline cursor-pointer ml-1"
                  onClick={() => setShowFreeTrial(true)}
                >
                  Start Free Trial
                </button>
              </p>
            </div>
          </div>
        ) : (
          /* Step 2: Main Login Form with selected organization & auto-filled credentials */
          <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl shadow-xl shadow-slate-200/70 border border-gray-100">
            <div className="text-center mb-5">
              <h2 className="text-2xl font-bold text-gray-900">Sign In</h2>
              <p className="text-sm text-gray-500 mt-1">Select your role to sign in to your dashboard</p>
            </div>

            {loginError && (
              <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start space-x-2.5">
                <i className="fas fa-exclamation-triangle text-red-500 mt-0.5 flex-shrink-0"></i>
                <span className="font-medium">{loginError}</span>
              </div>
            )}

            {/* Selected Organization Header Banner with Change Option */}
            <div className="mb-5 p-3.5 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl flex items-center justify-between shadow-2xs">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm flex-shrink-0">
                  <i className={`fas ${
                    currentOrg?.code === 'grocery' ? 'fa-shopping-basket' :
                    currentOrg?.code === 'electronics' ? 'fa-bolt' :
                    currentOrg?.code === 'medicine' ? 'fa-pills' :
                    'fa-store'
                  }`}></i>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-100/90 px-2 py-0.5 rounded-full">
                      Organization
                    </span>
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm truncate">{manualOrgName.trim() || currentOrg?.name || 'Organization'}</h3>
                  <p className="text-[11px] text-gray-500 truncate">{currentOrg?.type || 'Custom Shop / Business'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOrgConfirmed(false);
                  setPassword('');
                }}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-white hover:bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-lg shadow-2xs transition-all cursor-pointer whitespace-nowrap ml-2"
                title="Select a different organization"
              >
                <i className="fas fa-exchange-alt mr-1 text-[10px]"></i> Change
              </button>
            </div>

            {/* Role Selection (Clicking role automatically populates username and password) */}
            <div className="mb-5">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                Select Role
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { role: 'admin', label: 'Admin / Owner', icon: 'fa-crown', color: 'text-amber-500' },
                  { role: 'cashier', label: 'Cashier', icon: 'fa-cash-register', color: 'text-emerald-500' },
                  { role: 'stock_manager', label: 'Stock Mgr', icon: 'fa-boxes-stacked', color: 'text-blue-500' }
                ].map(({ role, label, icon, color }) => {
                  const isSelected = selectedRole === role;
                  return (
                    <button
                      type="button"
                      key={role}
                      onClick={() => handleRoleSelect(role)}
                      className={`p-3 rounded-2xl border text-center transition-all duration-200 cursor-pointer flex flex-col items-center justify-center ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-200 text-indigo-950 shadow-sm scale-[1.02]'
                          : 'border-gray-200 bg-gray-50 hover:bg-gray-100 hover:border-gray-300 text-gray-700 hover:text-gray-900'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center mb-1.5 transition-colors ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white text-gray-600 border border-gray-200'
                        }`}
                      >
                        <i className={`fas ${icon} ${isSelected ? 'text-white' : color} text-sm`}></i>
                      </div>
                      <span className="text-xs font-bold truncate max-w-full">
                        {label}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] text-indigo-600 font-semibold flex items-center mt-0.5">
                          <i className="fas fa-check text-[9px] mr-1"></i> Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="username" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Username / Login ID
                </label>
                <div className="relative">
                  <i className="fas fa-user absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                  <input
                    type="text"
                    id="username"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all text-gray-900 text-sm font-medium placeholder-gray-400"
                    placeholder="Enter username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Password
                  </label>
                  {selectedRole === 'cashier' ? (
                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center">
                      <i className="fas fa-check-circle mr-1 text-[9px]"></i> Auto-filled for Cashier
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center">
                      <i className="fas fa-key mr-1 text-[9px]"></i> Enter password manually
                    </span>
                  )}
                </div>
                <div className="relative">
                  <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    className="w-full pl-11 pr-11 py-3 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none transition-all text-gray-900 text-sm font-medium placeholder-gray-400"
                    placeholder={selectedRole === 'cashier' ? "Password auto-filled" : "Enter password manually"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none p-1 cursor-pointer"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="ml-2 text-sm text-gray-600">Remember organization</span>
                </label>
                <button
                  type="button"
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                  onClick={openForgotPasswordModal}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white py-3.5 px-6 rounded-xl font-bold text-base shadow-lg shadow-indigo-100 hover:shadow-indigo-200 transition-all transform hover:-translate-y-0.5 cursor-pointer mt-2 flex items-center justify-center space-x-2"
              >
                {loginLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Authenticating against Database...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to {manualOrgName.trim() || currentOrg?.name || 'Organization'}</span>
                    <i className="fas fa-arrow-right text-xs"></i>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{' '}
                <button
                  type="button"
                  className="text-indigo-600 hover:text-indigo-700 font-bold hover:underline cursor-pointer ml-1"
                  onClick={() => setShowFreeTrial(true)}
                >
                  Start Free Trial
                </button>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Forgot Password Modal (Email OTP Reset) */}
      {showForgotPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={closeForgotPasswordModal}
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto z-10">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Reset Password</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {manualOrgName.trim() || currentOrg?.name || 'Organization'} • Step {resetStep} of 2
                </p>
              </div>
              <button
                type="button"
                onClick={closeForgotPasswordModal}
                className="text-gray-400 hover:text-gray-600 text-2xl p-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                ×
              </button>
            </div>

            {resetSuccess && (
              <div className="mb-4 p-3.5 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm flex items-center">
                <i className="fas fa-check-circle mr-2 text-green-600"></i>
                <span>{resetSuccess}</span>
              </div>
            )}
            {resetError && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-center">
                <i className="fas fa-exclamation-circle mr-2 text-red-600"></i>
                <span>{resetError}</span>
              </div>
            )}

            {resetStep === 1 ? (
              <form onSubmit={handleRequestResetOtp} className="space-y-4">
                <p className="text-xs text-gray-600 leading-relaxed">
                  Enter your registered email address. We will send a 6-digit verification code to reset your password.
                </p>
                <div className="relative">
                  <i className="fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                  <input
                    type="email"
                    placeholder="Registered Email Address *"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                    value={resetForm.email}
                    onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold transition-all shadow-md cursor-pointer disabled:opacity-60"
                  disabled={resetLoading}
                >
                  {resetLoading ? 'Sending OTP...' : 'Send Reset OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div className="flex items-center justify-between text-xs bg-indigo-50 border border-indigo-100 rounded-xl px-3.5 py-2.5 text-indigo-800">
                  <span className="truncate font-medium">{resetForm.email}</span>
                  <button
                    type="button"
                    onClick={() => { setResetStep(1); setResetError(''); setResetSuccess(''); }}
                    className="text-indigo-600 hover:underline font-bold ml-2 whitespace-nowrap cursor-pointer"
                  >
                    Change
                  </button>
                </div>
                <div className="relative">
                  <i className="fas fa-shield-alt absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-Digit Email OTP *"
                    className="w-full pl-11 pr-4 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900 tracking-widest font-mono"
                    value={resetForm.otp}
                    onChange={(e) => setResetForm({ ...resetForm, otp: e.target.value })}
                    required
                  />
                </div>
                <div className="relative">
                  <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                  <input
                    type="password"
                    placeholder="New Password (min 6 chars) *"
                    className="w-full pl-11 pr-4 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                    value={resetForm.newPassword}
                    onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
                    required
                  />
                </div>
                <div className="relative">
                  <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                  <input
                    type="password"
                    placeholder="Confirm New Password *"
                    className="w-full pl-11 pr-4 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                    value={resetForm.confirmPassword}
                    onChange={(e) => setResetForm({ ...resetForm, confirmPassword: e.target.value })}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold transition-all mt-1 shadow-md cursor-pointer disabled:opacity-60"
                  disabled={resetLoading || (resetSuccess && resetSuccess.includes('updated'))}
                >
                  {resetLoading ? 'Updating Password...' : 'Verify OTP & Reset Password'}
                </button>
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={handleRequestResetOtp}
                    disabled={resetLoading}
                    className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Didn't get the code? Resend OTP
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Free Trial Modal */}
      {showFreeTrial && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setShowFreeTrial(false)}
          />
          <div className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto z-10">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <span className="mr-2">🚀</span> Start Free Trial
              </h2>
              <button
                type="button"
                onClick={() => setShowFreeTrial(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl p-1 rounded-lg hover:bg-gray-100 transition-colors"
              >
                ×
              </button>
            </div>

            {trialSuccess && (
              <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm">
                <p className="font-semibold">{trialSuccess}</p>
                <div className="mt-2 p-2 bg-white rounded-lg border border-emerald-200 text-xs text-gray-700 font-mono">
                  username: <strong>admin</strong> | password: <strong>admin123</strong>
                </div>
              </div>
            )}
            {trialError && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-center">
                <i className="fas fa-exclamation-circle mr-2 text-red-600"></i>
                <span>{trialError}</span>
              </div>
            )}

            <form onSubmit={handleFreeTrial} className="space-y-3.5">
              <div className="relative">
                <i className="fas fa-building absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                <input
                  type="text"
                  placeholder="Business Name *"
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                  value={trialForm.businessName}
                  onChange={(e) => setTrialForm({ ...trialForm, businessName: e.target.value })}
                  required
                />
              </div>
              <div className="relative">
                <i className="fas fa-user absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                <input
                  type="text"
                  placeholder="Owner Name *"
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                  value={trialForm.ownerName}
                  onChange={(e) => setTrialForm({ ...trialForm, ownerName: e.target.value })}
                  required
                />
              </div>
              <div className="relative">
                <i className="fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                <input
                  type="email"
                  placeholder="Business Email *"
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                  value={trialForm.email}
                  onChange={(e) => setTrialForm({ ...trialForm, email: e.target.value })}
                  required
                />
              </div>
              <div className="relative">
                <i className="fas fa-phone absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                <input
                  type="tel"
                  placeholder="Phone Number *"
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                  value={trialForm.phone}
                  onChange={(e) => setTrialForm({ ...trialForm, phone: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Business Type *
                </label>
                <select
                  className="w-full px-3.5 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                  value={trialForm.businessType}
                  onChange={(e) => setTrialForm({ ...trialForm, businessType: e.target.value })}
                  required
                >
                  <option value="">Select Business Type...</option>
                  <option value="retail">Retail Store</option>
                  <option value="restaurant">Restaurant / Cafe</option>
                  <option value="service">Services / Consulting</option>
                  <option value="manufacturing">Manufacturing / Production</option>
                  <option value="ecommerce">E-commerce / Online</option>
                  <option value="other">Other Business</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                  Employee Count *
                </label>
                <select
                  className="w-full px-3.5 py-2.5 bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 focus:border-indigo-600 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:outline-none text-sm text-gray-900"
                  value={trialForm.employeeCount}
                  onChange={(e) => setTrialForm({ ...trialForm, employeeCount: e.target.value })}
                  required
                >
                  <option value="">Select Team Size...</option>
                  <option value="1-5">1 - 5 Employees</option>
                  <option value="6-20">6 - 20 Employees</option>
                  <option value="21-50">21 - 50 Employees</option>
                  <option value="51-100">51 - 100 Employees</option>
                  <option value="100+">100+ Employees</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-bold shadow-md hover:shadow-lg transition-all mt-2 cursor-pointer"
                disabled={!!trialSuccess}
              >
                {trialSuccess ? 'Trial Started! 🎉' : 'Start My Free Trial'}
              </button>
              <p className="text-xs text-gray-500 text-center pt-3 border-t border-gray-100">
                30-day free trial • No credit card required • Cancel anytime
              </p>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default LoginPage;
