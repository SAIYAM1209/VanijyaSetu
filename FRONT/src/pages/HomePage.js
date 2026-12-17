import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Footer from '../components/Footer';

const HomePage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [activeDemo, setActiveDemo] = useState('invoices');
  const [activeFeature, setActiveFeature] = useState(null);
  const [featureModalTab, setFeatureModalTab] = useState('overview'); // 'overview' | 'learn_more' | 'try_free'

  useEffect(() => {
    // Scroll to hash section if present in URL (e.g. from footer on another page)
    if (window.location.hash) {
      const sectionId = window.location.hash.replace('#', '');
      const timer = setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          const navOffset = 80;
          const elementPosition = element.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - navOffset;
          window.scrollTo({
            top: Math.max(0, offsetPosition),
            behavior: 'smooth'
          });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleNavClick = (e, sectionId) => {
    e.preventDefault();
    const element = document.getElementById(sectionId);
    if (element) {
      const navOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;
      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth'
      });
      window.history.pushState(null, '', `/#${sectionId}`);
    }
  };

  // Free Trial Modal State
  const [trialModalPlan, setTrialModalPlan] = useState(null);
  const [trialFormData, setTrialFormData] = useState({
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    businessType: 'Retail & Store'
  });
  const [trialError, setTrialError] = useState('');
  const [trialLoading, setTrialLoading] = useState(false);
  const [trialSuccess, setTrialSuccess] = useState(false);

  // Enterprise Sales Modal State
  const [showEnterpriseModal, setShowEnterpriseModal] = useState(false);
  const [enterpriseFormData, setEnterpriseFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    outlets: '2-5 Branches',
    notes: ''
  });
  const [enterpriseError, setEnterpriseError] = useState('');
  const [enterpriseLoading, setEnterpriseLoading] = useState(false);
  const [enterpriseSuccess, setEnterpriseSuccess] = useState(false);

  const planDetailsConfig = {
    'Starter': {
      name: 'Starter',
      trialDays: 14,
      price: '₹199 /month',
      badgeColor: 'blue',
      features: [
        'Up to 100 GST Invoices & Bills /mo',
        '250 Customers & Vendors directory',
        '500 Stock items with Low-Stock alerts',
        'Instant WhatsApp PDF invoice sharing',
        '2 Staff logins with standard roles'
      ]
    },
    'Pro Business': {
      name: 'Pro Business',
      trialDays: 30,
      price: '₹499 /month',
      badgeColor: 'indigo',
      features: [
        'Unlimited GST Invoices & Quotations',
        'Complete Real-time Inventory tracking',
        'Automated WhatsApp payment reminders',
        'Up to 5 Staff accounts with permissions',
        'GSTR-1 & Sales tax summary reports'
      ]
    }
  };

  const handleStartTrialClick = (planName, trialDays, price) => {
    if (user) {
      navigate('/dashboard');
      return;
    }
    const config = planDetailsConfig[planName] || {
      name: planName,
      trialDays: trialDays || 14,
      price: price || '₹199 /month',
      badgeColor: 'indigo',
      features: [
        'Full GST Invoicing & Billing',
        'Customer & Vendor Management',
        'Real-time Inventory Tracking',
        'Financial Analytics & Reports'
      ]
    };
    setTrialError('');
    setTrialSuccess(false);
    setTrialModalPlan(config);
  };

  const handleQuickSandboxTrial = (planName, trialDays) => {
    const selectedPlan = planName || 'Pro Business';
    const days = trialDays || 30;
    login({
      id: 1,
      username: 'demo_trial_user',
      name: 'Demo Store Owner',
      businessName: 'Demo Store (Your Shop Name)',
      email: 'demo@vanijyasetu.com',
      role: 'admin',
      organizationId: 1,
      organizationName: 'Demo Store (Your Shop Name)',
      organizationCode: 'demo',
      organizationType: 'Retail & Store Demo',
      plan: selectedPlan,
      trialDays: days,
      isDemoSandbox: true,
      trialStartedAt: new Date().toISOString()
    });
    setTrialModalPlan(null);
    navigate('/dashboard');
  };

  const handleLaunchFeatureSandbox = (targetPath = '/dashboard', featureLabel = 'Feature Demo') => {
    login({
      id: 1,
      username: 'demo_trial_user',
      name: 'Demo Store Owner',
      businessName: 'Demo Store (Your Shop Name)',
      email: 'demo@vanijyasetu.com',
      role: 'admin',
      organizationId: 1,
      organizationName: 'Demo Store (Your Shop Name)',
      organizationCode: 'demo',
      organizationType: 'Retail & Store Demo',
      plan: 'Pro Business',
      trialDays: 30,
      isDemoSandbox: true,
      trialStartedAt: new Date().toISOString()
    });
    setActiveFeature(null);
    navigate(targetPath);
  };

  const handleScrollToDemo = (demoTabId) => {
    setActiveFeature(null);
    if (demoTabId) {
      setActiveDemo(demoTabId);
    }
    setTimeout(() => {
      const demoElement = document.getElementById('demo');
      if (demoElement) {
        demoElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
  };

  const handleTryFeatureClick = (featureKey) => {
    const feature = featureContent[featureKey];
    if (!feature) return;
    if (user) {
      setActiveFeature(null);
      navigate(feature.ctaPath);
    } else {
      setFeatureModalTab('try_free');
    }
  };

  const handleLearnMoreClick = (featureKey) => {
    setFeatureModalTab('learn_more');
  };

  const handleTrialSubmit = (e) => {
    e.preventDefault();
    const { businessName, ownerName, email, phone } = trialFormData;
    if (!businessName || !ownerName || !email || !phone) {
      setTrialError('Please fill in all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setTrialError('Please enter a valid business email.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setTrialError('Please enter a valid 10-digit phone number.');
      return;
    }

    setTrialLoading(true);
    setTrialError('');
    setTimeout(() => {
      login({
        id: 1,
        username: email.split('@')[0],
        name: ownerName,
        businessName: businessName,
        organizationName: businessName,
        organizationId: 1,
        organizationCode: 'demo',
        organizationType: trialFormData.businessType || 'Retail & Store Demo',
        email: email,
        phone: cleanPhone,
        role: 'admin',
        plan: trialModalPlan?.name || 'Pro Business',
        trialDays: trialModalPlan?.trialDays || 30,
        isDemoSandbox: true,
        trialStartedAt: new Date().toISOString()
      });
      setTrialLoading(false);
      setTrialSuccess(true);
      setTimeout(() => {
        setTrialModalPlan(null);
        navigate('/dashboard');
      }, 1500);
    }, 700);
  };

  const handleContactEnterpriseClick = () => {
    setEnterpriseError('');
    setEnterpriseSuccess(false);
    setShowEnterpriseModal(true);
  };

  const handleEnterpriseSubmit = (e) => {
    e.preventDefault();
    const { companyName, contactPerson, email, phone } = enterpriseFormData;
    if (!companyName || !contactPerson || !email || !phone) {
      setEnterpriseError('Please fill in all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEnterpriseError('Please enter a valid corporate email.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setEnterpriseError('Please enter a valid 10-digit contact number.');
      return;
    }

    setEnterpriseLoading(true);
    setEnterpriseError('');
    setTimeout(() => {
      setEnterpriseLoading(false);
      setEnterpriseSuccess(true);
    }, 700);
  };

  const handleLaunchEnterpriseDemo = () => {
    const entName = enterpriseFormData.companyName || 'Demo Enterprise Store (Your Shop Name)';
    login({
      id: 1,
      username: 'enterprise_vip',
      name: enterpriseFormData.contactPerson || 'Enterprise Director',
      businessName: entName,
      organizationName: entName,
      organizationId: 1,
      organizationCode: 'demo',
      organizationType: 'Enterprise Retail',
      email: enterpriseFormData.email || 'enterprise@vanijyasetu.com',
      role: 'admin',
      plan: 'Enterprise Multi-Branch',
      isEnterpriseDemo: true,
      isDemoSandbox: true,
      trialDays: 30,
      trialStartedAt: new Date().toISOString()
    });
    setShowEnterpriseModal(false);
    navigate('/dashboard');
  };

  useEffect(() => {
    // Initialize Vanta.js background
    if (window.VANTA && window.THREE) {
      window.VANTA.BIRDS({
        el: "#vanta-bg",
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200.00,
        minWidth: 200.00,
        scale: 1.00,
        scaleMobile: 1.00,
        backgroundColor: 0xf8fafc,
        color1: 0x6366f1,
        color2: 0x8b5cf6,
        birdSize: 1.20,
        wingSpan: 25.00,
        speedLimit: 5.00,
        separation: 20.00,
        alignment: 20.00,
        cohesion: 20.00,
        quantity: 3.00
      });
    }

    // Animate counters
    animateCounters();
  }, []);

  const animateCounters = () => {
    const counters = document.querySelectorAll('.stats-counter');
    counters.forEach(counter => {
      const target = parseInt(counter.dataset.target);
      const duration = 2000;
      const start = performance.now();
      
      const update = (currentTime) => {
        const elapsed = currentTime - start;
        const progress = Math.min(elapsed / duration, 1);
        const current = Math.floor(progress * target);
        counter.textContent = current;
        
        if (progress < 1) {
          requestAnimationFrame(update);
        }
      };
      
      requestAnimationFrame(update);
    });
  };

  const featureContent = {
    invoicing: {
      id: 'invoicing',
      title: 'Effortless Invoicing 🧾',
      badge: 'Smart Billing & GST',
      description: 'Create professional GST-compliant invoices in seconds. Track payments, send automatic reminders, and get paid faster.',
      features: [
        'Drag & drop invoice builder with customizable business logo',
        'Automatic GST/HST, CGST, SGST & HSN code calculations',
        'Multi-currency support with multiple payment methods',
        'One-click PDF download & instant WhatsApp/Email dispatch',
        'Real-time payment milestone tracking (Paid, Due, Overdue)'
      ],
      howItWorks: [
        { step: '1', title: 'Pick Customer & Add Products', desc: 'Select from your saved customer book or type fresh details. Pick items with pre-calculated rates and tax.' },
        { step: '2', title: 'Automated Tax Calculation', desc: 'VanijyaSetu automatically applies CGST/SGST/IGST rules and discounts without spreadsheet formulas.' },
        { step: '3', title: 'Send & Get Paid Faster', desc: 'Share instant payment links, generate clean PDFs, and let automated reminders collect dues.' }
      ],
      capabilities: ['GST & HSN Ready', 'WhatsApp Delivery', 'Overdue Alerts', 'Auto Tax Breakdown', 'PDF Invoicing'],
      benefits: [
        { icon: 'fa-bolt', text: 'Issue bills in under 60 seconds' },
        { icon: 'fa-shield-alt', text: '100% Tax compliance guarantee' },
        { icon: 'fa-bell', text: 'Automated payment alerts' }
      ],
      faqs: [
        { q: 'Can I add my business logo and terms?', a: 'Yes, invoices are fully customizable with your company logo, payment terms, UPI QR code, and bank details.' },
        { q: 'Does it support interstate GST (IGST)?', a: 'Yes, VanijyaSetu automatically applies CGST+SGST for local sales and IGST for interstate transactions.' }
      ],
      image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&h=400&fit=crop',
      color: 'indigo',
      ctaPath: '/invoices',
      ctaText: 'Create Invoices',
      demoTabId: 'invoices'
    },
    customers: {
      id: 'customers',
      title: 'Smarter Customer Management 👥',
      badge: 'Customer CRM & Ledgers',
      description: 'Complete 360° customer profiles with purchase history, payment tracking, and communication logs in one place.',
      features: [
        'Unlimited customer profiles with GSTIN, phone & address',
        'Real-time purchase history and invoice ledger timeline',
        'Credit limit management & outstanding balance alerts',
        'Automated payment reminders via WhatsApp & Email',
        'Quick search, customer grouping & CSV export'
      ],
      howItWorks: [
        { step: '1', title: 'Add or Import Customer Records', desc: 'Quickly save customer contact info, GSTIN, shipping addresses, and assign credit limits.' },
        { step: '2', title: 'Real-Time Ledger & Balances', desc: 'Every invoice, payment, and adjustment is automatically recorded in the customer ledger timeline.' },
        { step: '3', title: 'Automated Payment Follow-ups', desc: 'Send polite reminders over WhatsApp or Email to shorten payment cycles and improve cash flow.' }
      ],
      capabilities: ['GSTIN Validation', 'Credit Limits', 'Ledger Timeline', 'WhatsApp Alerts', 'Bulk Import/Export'],
      benefits: [
        { icon: 'fa-user-check', text: '360° View of every client' },
        { icon: 'fa-exclamation-triangle', text: 'Prevent bad debts with credit caps' },
        { icon: 'fa-paper-plane', text: 'One-click payment follow-ups' }
      ],
      faqs: [
        { q: 'Can I track outstanding payments per customer?', a: 'Yes, each customer has a live statement showing total billed, total received, and current balance.' },
        { q: 'Can I import customers from Excel or Tally?', a: 'Yes, you can import and export your customer book anytime in standard CSV/Excel format.' }
      ],
      image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&h=400&fit=crop',
      color: 'purple',
      ctaPath: '/customers',
      ctaText: 'Manage Customers',
      demoTabId: 'customers'
    },
    inventory: {
      id: 'inventory',
      title: 'Automated Inventory 📦',
      badge: 'Stock & Warehouse Control',
      description: 'Real-time stock tracking, low-stock alerts, supplier management, and barcode scanning for complete inventory control.',
      features: [
        'Real-time stock levels with automatic deduction on sale',
        'Configurable low stock & out-of-stock alert indicators',
        'Barcode/QR SKU lookup and fast product search',
        'Supplier purchase cost linkage and profit margin tracking',
        'Batch tracking & category organization'
      ],
      howItWorks: [
        { step: '1', title: 'Catalog Products & SKUs', desc: 'Enter products with category, buying cost, selling price, and minimum stock threshold.' },
        { step: '2', title: 'Auto-Deduct Upon Sale', desc: 'Whenever an invoice is saved, inventory levels automatically update without manual spreadsheets.' },
        { step: '3', title: 'Restock Warnings', desc: 'Get clear low-stock badges so you can reorder from suppliers before running out of stock.' }
      ],
      capabilities: ['Auto Stock Sync', 'Low Stock Badges', 'Supplier Linked', 'Barcode / SKU', 'Profit Margins'],
      benefits: [
        { icon: 'fa-sync-alt', text: 'Zero manual stock count errors' },
        { icon: 'fa-bell', text: 'Never run out of bestsellers' },
        { icon: 'fa-tag', text: 'Track profit margins per item' }
      ],
      faqs: [
        { q: 'How does stock update when selling?', a: 'When an invoice is issued, the sold quantities are instantly deducted from available inventory.' },
        { q: 'Can I set different low-stock alerts per product?', a: 'Yes, every product can have its own minimum stock threshold tailored to its sales velocity.' }
      ],
      image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&h=400&fit=crop',
      color: 'green',
      ctaPath: '/inventory',
      ctaText: 'View Inventory',
      demoTabId: 'inventory'
    },
    insights: {
      id: 'insights',
      title: 'Instant Business Insights 📈',
      badge: 'Analytics & Reports',
      description: 'Real-time dashboards with revenue trends, customer analytics, and actionable business intelligence.',
      features: [
        'Interactive monthly revenue charts & growth comparisons',
        'Top customers by revenue & high-performing product ranks',
        'Real-time cash flow & invoice payment status breakdown',
        'Instant KPI summary widgets (Receivables, Sales, Gross)',
        'Exportable accounting summaries and tax preparation tables'
      ],
      howItWorks: [
        { step: '1', title: 'Automatic Data Aggregation', desc: 'Every transaction across invoices, inventory, and payments streams into live dashboard cards.' },
        { step: '2', title: 'Spot Growth Opportunities', desc: 'See visual trends for your peak sales days, most profitable items, and repeat customers.' },
        { step: '3', title: 'Export Ready-to-Use Reports', desc: 'Generate executive summaries and tax-ready figures with a single click for your accountant.' }
      ],
      capabilities: ['Revenue Trends', 'Top Customers', 'Cash Flow Health', 'KPI Widgets', '1-Click Reports'],
      benefits: [
        { icon: 'fa-chart-pie', text: 'Live revenue & sales analytics' },
        { icon: 'fa-award', text: 'Identify VIP high-spending buyers' },
        { icon: 'fa-file-excel', text: 'Instant tax & accounting reports' }
      ],
      faqs: [
        { q: 'Are dashboard metrics updated in real-time?', a: 'Yes, the moment an invoice is created or paid, all revenue figures and metrics update immediately.' },
        { q: 'Can I filter analytics by time period?', a: 'Yes, view metrics by current month, last 30 days, quarterly, or lifetime performance.' }
      ],
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop',
      color: 'orange',
      ctaPath: '/dashboard',
      ctaText: 'View Dashboard',
      demoTabId: 'analytics'
    }
  };

  const demoTabs = [
    {
      id: 'invoices',
      title: 'Create Professional Invoices',
      subtitle: "Our intuitive invoice creator makes billing a breeze. Add your logo, calculate GST automatically, and send directly to your customer's email.",
      icon: 'fas fa-file-invoice-dollar'
    },
    {
      id: 'customers',
      title: 'Manage Customers with a Click',
      subtitle: 'Get a complete 360° view of every customer. See their entire sales history, outstanding payments, and communication logs.',
      icon: 'fas fa-users'
    },
    {
      id: 'inventory',
      title: 'Automated Inventory & Stock Tracking',
      subtitle: 'Never run out of high-demand items. Real-time stock counts, low stock alerts, supplier coordination, and barcode search.',
      icon: 'fas fa-boxes'
    },
    {
      id: 'analytics',
      title: 'Track Your Business Health',
      subtitle: 'Make smarter decisions with data. Your dashboard visualizes key metrics like monthly revenue and payment statuses in real-time.',
      icon: 'fas fa-chart-line'
    }
  ];

  const demoContent = {
    invoices: {
      title: 'Professional Invoice Creation',
      description: 'Our intuitive invoice creator makes billing a breeze. Add your logo, calculate GST automatically, and send directly to your customer\'s email.',
      image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&h=400&fit=crop',
      features: [
        'Automatic GST calculations',
        'Customizable templates with your branding',
        'Email integration with delivery tracking'
      ],
      linkText: 'Create Invoice',
      linkPath: '/invoices'
    },
    customers: {
      title: 'Complete Customer Management',
      description: 'Get a complete 360° view of every customer. See their entire sales history, outstanding payments, and communication logs in a beautiful, easy-to-read profile.',
      image: 'https://images.unsplash.com/photo-1556155092-490a1ba16284?w=800&h=400&fit=crop',
      features: [
        '360° customer view with purchase history',
        'Credit limit management and tracking',
        'Automated payment reminders'
      ],
      linkText: 'Manage Customers',
      linkPath: '/customers'
    },
    inventory: {
      title: 'Real-time Inventory & Stock Tracking',
      description: 'Keep track of every product with automatic quantity adjustments upon sale, reorder point alerts, and supplier purchase price logs.',
      image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&h=400&fit=crop',
      features: [
        'Real-time quantity sync with auto stock deduction',
        'Configurable low stock & out-of-stock badges',
        'Supplier linkage with purchase pricing history'
      ],
      linkText: 'View Inventory',
      linkPath: '/inventory'
    },
    analytics: {
      title: 'Real-time Business Analytics',
      description: 'Make smarter decisions with comprehensive analytics. Track revenue trends, identify your best customers, and monitor business health at a glance.',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop',
      features: [
        'Interactive dashboards with key metrics',
        'Revenue and expense trend analysis',
        'Customer lifetime value tracking'
      ],
      linkText: 'View Dashboard',
      linkPath: '/dashboard'
    }
  };

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="bg-white/90 backdrop-blur-sm fixed w-full top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform duration-200">
                <i className="fas fa-layer-group text-sm"></i>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-gray-900 group-hover:text-indigo-600 transition-colors leading-none">
                  Vanijya<span className="text-indigo-600">Setu</span>
                </span>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-indigo-500/80 mt-1 hidden sm:block">
                  Cloud Retail &amp; ERP
                </span>
              </div>
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" onClick={(e) => handleNavClick(e, 'features')} className="nav-link text-gray-700 hover:text-indigo-600 font-medium cursor-pointer">Features</a>
              <a href="#pricing" onClick={(e) => handleNavClick(e, 'pricing')} className="nav-link text-gray-700 hover:text-indigo-600 font-medium cursor-pointer">Pricing</a>
              <a href="#demo" onClick={(e) => handleNavClick(e, 'demo')} className="nav-link text-gray-700 hover:text-indigo-600 font-medium cursor-pointer">Demo</a>
              {user ? (
                <Link to="/dashboard" className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium flex items-center space-x-2">
                  <span>Dashboard ({user.name || 'User'})</span>
                  <i className="fas fa-arrow-right text-xs"></i>
                </Link>
              ) : (
                <>
                  <Link to="/login" className="text-gray-700 hover:text-indigo-600 font-medium">Login</Link>
                  <button 
                    type="button" 
                    onClick={() => handleStartTrialClick('Pro Business', 30, '₹499')}
                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium cursor-pointer"
                  >
                    Try for Free
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center hero-gradient pt-16">
        <div id="vanta-bg" className="absolute inset-0"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
            Stop Juggling Apps.<br/>
            <span className="text-indigo-600">Start Growing Your Business.</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
            VanijyaSetu brings your invoicing, customers, inventory, and analytics into one smart, simple platform. Ditch the spreadsheets and chaos for good.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <button 
              type="button" 
              onClick={() => handleStartTrialClick('Pro Business', 30, '₹499')}
              className="bg-indigo-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-indigo-700 transition-colors shadow-lg cursor-pointer"
            >
              Start Your Free 30-Day Trial
            </button>
            <a href="#demo" onClick={(e) => handleNavClick(e, 'demo')} className="border-2 border-indigo-600 text-indigo-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-indigo-600 hover:text-white transition-colors cursor-pointer">
              View Demo
            </a>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 text-sm text-gray-500 mb-8">
            <div className="flex items-center">
              <i className="fas fa-check-circle text-green-500 mr-2"></i>
              No credit card required
            </div>
            <div className="flex items-center">
              <i className="fas fa-check-circle text-green-500 mr-2"></i>
              Cancel anytime
            </div>
          </div>
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 max-w-2xl mx-auto shadow-xl">
            <p className="text-lg font-semibold text-gray-800">
              Trusted by over <span className="stats-counter" data-target="500">0</span>+ businesses to manage ₹<span className="stats-counter" data-target="50">0</span>Cr+ in revenue.
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Everything You Need, All in One Place</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Streamline your business operations with our comprehensive suite of tools designed for Indian businesses.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="feature-card bg-white rounded-2xl p-8 shadow-lg border border-gray-100 cursor-pointer hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 group" onClick={() => { setActiveFeature('invoicing'); setFeatureModalTab('overview'); }}>
              <div className="w-16 h-16 bg-indigo-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-indigo-200 transition-colors">
                <i className="fas fa-receipt text-2xl text-indigo-600 transition-transform group-hover:scale-110"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4 group-hover:text-indigo-600 transition-colors">Effortless Invoicing 🧾</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">Create and send professional, GST-compliant invoices in seconds. Track payments and send automatic reminders so you get paid faster.</p>
              <div className="flex items-center space-x-2 text-indigo-600 font-semibold hover:text-indigo-700 transition-colors">
                <span>Explore Features</span>
                <i className="fas fa-arrow-right text-sm group-hover:translate-x-1 transition-transform"></i>
              </div>
            </div>
            <div className="feature-card bg-white rounded-2xl p-8 shadow-lg border border-gray-100 cursor-pointer hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 group" onClick={() => { setActiveFeature('customers'); setFeatureModalTab('overview'); }}>
              <div className="w-16 h-16 bg-purple-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-purple-200 transition-colors">
                <i className="fas fa-users text-2xl text-purple-600 transition-transform group-hover:scale-110"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4 group-hover:text-purple-600 transition-colors">Smarter Customer Management 👥</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">Track purchase history, manage credit, and see all communication in one place to build lasting relationships.</p>
              <div className="flex items-center space-x-2 text-purple-600 font-semibold hover:text-purple-700 transition-colors">
                <span>Explore Features</span>
                <i className="fas fa-arrow-right text-sm group-hover:translate-x-1 transition-transform"></i>
              </div>
            </div>
            <div className="feature-card bg-white rounded-2xl p-8 shadow-lg border border-gray-100 cursor-pointer hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 group" onClick={() => { setActiveFeature('inventory'); setFeatureModalTab('overview'); }}>
              <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-green-200 transition-colors">
                <i className="fas fa-boxes text-2xl text-green-600 transition-transform group-hover:scale-110"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4 group-hover:text-green-600 transition-colors">Automated Inventory 📦</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">Get real-time stock levels, automated low-stock alerts, and manage suppliers with ease.</p>
              <div className="flex items-center space-x-2 text-green-600 font-semibold hover:text-green-700 transition-colors">
                <span>Explore Features</span>
                <i className="fas fa-arrow-right text-sm group-hover:translate-x-1 transition-transform"></i>
              </div>
            </div>
            <div className="feature-card bg-white rounded-2xl p-8 shadow-lg border border-gray-100 cursor-pointer hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 group" onClick={() => { setActiveFeature('insights'); setFeatureModalTab('overview'); }}>
              <div className="w-16 h-16 bg-orange-100 rounded-xl flex items-center justify-center mb-6 group-hover:bg-orange-200 transition-colors">
                <i className="fas fa-chart-line text-2xl text-orange-600 transition-transform group-hover:scale-110"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4 group-hover:text-orange-600 transition-colors">Instant Business Insights 📈</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">Make smarter decisions with real-time dashboard showing revenue trends and business performance.</p>
              <div className="flex items-center space-x-2 text-orange-600 font-semibold hover:text-orange-700 transition-colors">
                <span>Explore Features</span>
                <i className="fas fa-arrow-right text-sm group-hover:translate-x-1 transition-transform"></i>
              </div>
            </div>
          </div>

          {/* Feature Modal Overlay */}
          {activeFeature && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in zoom-in duration-200" onClick={() => setActiveFeature(null)}>
              <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in slide-in-from-bottom-4 duration-200" onClick={e => e.stopPropagation()}>
                {/* Modal Top Header */}
                <div className="flex justify-between items-start mb-5 pb-4 border-b border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                      <i className={`fas fa-${activeFeature === 'invoicing' ? 'receipt text-indigo-600' : activeFeature === 'customers' ? 'users text-purple-600' : activeFeature === 'inventory' ? 'boxes text-emerald-600' : 'chart-line text-amber-600'} text-xl`}></i>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
                        {featureContent[activeFeature].badge}
                      </span>
                      <h2 className="text-2xl font-bold text-gray-900 mt-1">{featureContent[activeFeature].title}</h2>
                    </div>
                  </div>
                  <button 
                    onClick={() => setActiveFeature(null)} 
                    className="text-gray-400 hover:text-gray-700 text-xl p-2 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
                    aria-label="Close feature details"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                </div>

                {/* Internal Navigation Tabs */}
                <div className="flex border-b border-gray-200 mb-6 bg-slate-50/80 p-1 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setFeatureModalTab('overview')}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                      featureModalTab === 'overview'
                        ? 'bg-white text-indigo-600 shadow-xs font-bold'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <i className="fas fa-info-circle text-xs"></i>
                    <span>Overview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeatureModalTab('learn_more')}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                      featureModalTab === 'learn_more'
                        ? 'bg-white text-indigo-600 shadow-xs font-bold'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    <i className="fas fa-book-open text-xs"></i>
                    <span>How It Works & Guide</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeatureModalTab('try_free')}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                      featureModalTab === 'try_free'
                        ? 'bg-white text-emerald-700 shadow-xs font-bold'
                        : 'text-gray-500 hover:text-emerald-600'
                    }`}
                  >
                    <i className="fas fa-bolt text-xs text-amber-500"></i>
                    <span>Try Free (Sandbox)</span>
                  </button>
                </div>

                {/* TAB 1: OVERVIEW */}
                {featureModalTab === 'overview' && (
                  <div>
                    <div className="overflow-hidden rounded-2xl shadow-md mb-6 relative group">
                      <img 
                        src={featureContent[activeFeature].image} 
                        alt={featureContent[activeFeature].title} 
                        className="w-full h-56 sm:h-64 object-cover rounded-2xl transform transition-transform duration-500 group-hover:scale-105" 
                      />
                      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-slate-800 shadow-xs flex items-center space-x-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>Included in all VanijyaSetu plans</span>
                      </div>
                    </div>

                    <p className="text-base text-gray-600 mb-5 leading-relaxed">{featureContent[activeFeature].description}</p>

                    {/* Capabilities Badges */}
                    <div className="flex flex-wrap gap-2 mb-6">
                      {featureContent[activeFeature].capabilities.map((cap, idx) => (
                        <span key={idx} className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 flex items-center space-x-1.5">
                          <i className="fas fa-check text-emerald-500 text-[10px]"></i>
                          <span>{cap}</span>
                        </span>
                      ))}
                    </div>

                    {/* Bullet Highlights */}
                    <div className="space-y-2.5 mb-8">
                      {featureContent[activeFeature].features.map((feature, index) => (
                        <div key={index} className="flex items-start space-x-3 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                          <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                            <i className="fas fa-check text-white text-[10px]"></i>
                          </div>
                          <span className="text-sm font-medium text-gray-800 leading-relaxed">{feature}</span>
                        </div>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-100">
                      <button 
                        type="button"
                        onClick={() => handleTryFeatureClick(activeFeature)} 
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 px-6 rounded-xl font-bold text-center transition-all shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <i className="fas fa-bolt text-amber-300"></i>
                        <span>Try {featureContent[activeFeature].ctaText} Free</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleLearnMoreClick(activeFeature)} 
                        className="flex-1 border-2 border-slate-300 hover:border-indigo-400 text-slate-700 hover:text-indigo-600 py-3.5 px-6 rounded-xl font-bold text-center hover:bg-indigo-50/30 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <i className="fas fa-book-open text-slate-400"></i>
                        <span>Learn More & Guide</span>
                      </button>
                    </div>

                    <div className="mt-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleScrollToDemo(featureContent[activeFeature].demoTabId)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center space-x-1.5 hover:underline cursor-pointer"
                      >
                        <i className="fas fa-play-circle text-xs"></i>
                        <span>Or see live interactive demo on this page</span>
                        <i className="fas fa-arrow-down text-[10px]"></i>
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 2: HOW IT WORKS & GUIDE (LEARN MORE) */}
                {featureModalTab === 'learn_more' && (
                  <div>
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-slate-900 mb-1">How {featureContent[activeFeature].title} Works</h3>
                      <p className="text-sm text-slate-500">Fast, 3-step workflow designed specifically for Indian small & medium businesses.</p>
                    </div>

                    {/* 3 Step Workflow */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      {featureContent[activeFeature].howItWorks.map((item, idx) => (
                        <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
                          <div>
                            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center mb-3 shadow-xs">
                              {item.step}
                            </div>
                            <h4 className="font-bold text-slate-900 text-sm mb-1.5">{item.title}</h4>
                            <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Key Business Advantages */}
                    <div className="mb-6">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Key Business Advantages</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {featureContent[activeFeature].benefits.map((b, idx) => (
                          <div key={idx} className="flex items-center space-x-2.5 p-3 rounded-xl bg-indigo-50/60 border border-indigo-100">
                            <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 text-xs">
                              <i className={`fas ${b.icon}`}></i>
                            </div>
                            <span className="text-xs font-semibold text-slate-800">{b.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* FAQ Accordion / Cards */}
                    <div className="mb-6">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Common Questions</h4>
                      <div className="space-y-2.5">
                        {featureContent[activeFeature].faqs.map((f, idx) => (
                          <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                            <div className="text-xs font-bold text-slate-900 mb-1 flex items-center space-x-1.5">
                              <i className="fas fa-question-circle text-indigo-600 text-xs flex-shrink-0"></i>
                              <span>{f.q}</span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed pl-4">{f.a}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => handleScrollToDemo(featureContent[activeFeature].demoTabId)}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 px-6 rounded-xl font-bold transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <i className="fas fa-desktop text-indigo-200"></i>
                        <span>See Live Demo on Page</span>
                        <i className="fas fa-arrow-down text-xs ml-1"></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeatureModalTab('try_free')}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 px-6 rounded-xl font-bold transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <i className="fas fa-bolt text-amber-300"></i>
                        <span>Try {featureContent[activeFeature].ctaText} Free</span>
                      </button>
                    </div>

                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={() => setFeatureModalTab('overview')}
                        className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center space-x-1.5 cursor-pointer font-medium"
                      >
                        <i className="fas fa-arrow-left text-[10px]"></i>
                        <span>Back to Feature Overview</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 3: TRY FREE (INSTANT SANDBOX / 30-DAY TRIAL) */}
                {featureModalTab === 'try_free' && (
                  <div>
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-slate-900 mb-1">Try {featureContent[activeFeature].title} Free</h3>
                      <p className="text-sm text-slate-500">Test this feature immediately without getting blocked by a login screen.</p>
                    </div>

                    {/* Option 1: Instant Interactive Sandbox (Recommended) */}
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/70 border-2 border-indigo-300 shadow-sm mb-4 relative">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
                            <i className="fas fa-bolt text-amber-300"></i>
                          </span>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-bold text-slate-900 text-base">Instant Live Interactive Sandbox</h4>
                              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full uppercase">Instant 1-Click</span>
                            </div>
                            <span className="text-xs text-slate-500 font-medium">No login required • Real pre-loaded data</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 my-3 leading-relaxed">
                        Instantly open the live <strong>{featureContent[activeFeature].ctaText}</strong> workspace with realistic sample products, customer ledgers, and invoice records pre-loaded. Perfect for testing before creating an account.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleLaunchFeatureSandbox(featureContent[activeFeature].ctaPath, featureContent[activeFeature].title)}
                        className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <span>🚀 Launch Live {featureContent[activeFeature].ctaText} Sandbox</span>
                        <i className="fas fa-arrow-right text-xs"></i>
                      </button>
                    </div>

                    {/* Option 2: Full 30-Day Business Trial */}
                    <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs mb-6">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <span className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-base">
                            <i className="fas fa-building text-indigo-600"></i>
                          </span>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-bold text-slate-900 text-base">Start 30-Day Free Business Trial</h4>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full uppercase">₹0 Today</span>
                            </div>
                            <span className="text-xs text-slate-500 font-medium">For your own dedicated business workspace</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 my-3 leading-relaxed">
                        Create your own permanent account with your store name, GSTIN number, custom invoice branding, and invite up to 5 staff members.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveFeature(null);
                          handleStartTrialClick('Pro Business', 30, '₹499');
                        }}
                        className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <span>✨ Start 30-Day Free Business Trial</span>
                        <i className="fas fa-gift text-amber-300 text-xs"></i>
                      </button>
                    </div>

                    <div className="text-center pt-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => setFeatureModalTab('overview')}
                        className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center space-x-1.5 cursor-pointer font-medium"
                      >
                        <i className="fas fa-arrow-left text-[10px]"></i>
                        <span>Back to Feature Overview</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section id="demo" className="py-20 bg-gray-50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">See It In Action</h2>
            <p className="text-xl text-gray-600">Experience how VanijyaSetu transforms your business operations</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="space-y-4">
                {demoTabs.map((tab) => {
                  const isActive = activeDemo === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveDemo(tab.id)}
                      className={`demo-btn group w-full text-left p-5 rounded-2xl transition-all duration-300 transform cursor-pointer border ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-xl shadow-indigo-200 border-indigo-600 scale-[1.02] ring-2 ring-indigo-400 ring-offset-2'
                          : 'bg-white text-gray-700 border-gray-200/80 shadow-md hover:shadow-xl hover:-translate-y-1.5 hover:border-indigo-400 hover:ring-2 hover:ring-indigo-100 hover:bg-indigo-50/50'
                      }`}
                    >
                      <div className="flex items-start space-x-4">
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-300 group-hover:scale-110 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white'
                          }`}
                        >
                          <i className={`${tab.icon} text-xl`}></i>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1.5">
                            <h3
                              className={`text-lg font-bold transition-colors ${
                                isActive
                                  ? 'text-white'
                                  : 'text-gray-900 group-hover:text-indigo-600'
                              }`}
                            >
                              {tab.title}
                            </h3>
                            <i
                              className={`fas fa-chevron-right text-xs transition-transform duration-300 ${
                                isActive
                                  ? 'text-white translate-x-1'
                                  : 'text-gray-300 group-hover:text-indigo-600 group-hover:translate-x-1.5'
                              }`}
                            ></i>
                          </div>
                          <p
                            className={`text-sm leading-relaxed ${
                              isActive ? 'text-indigo-100' : 'text-gray-500'
                            }`}
                          >
                            {tab.subtitle}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="lg:col-span-2">
              <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8 h-full flex flex-col justify-between">
                <div key={activeDemo} className="demo-content active fade-in">
                  <div className="overflow-hidden rounded-2xl shadow-md mb-6 relative group">
                    <img
                      src={demoContent[activeDemo].image}
                      alt={demoContent[activeDemo].title}
                      className="w-full h-72 md:h-80 object-cover rounded-2xl transform transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-semibold text-indigo-700 shadow-sm flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>Live Interactive Demo</span>
                    </div>
                  </div>
                  <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{demoContent[activeDemo].title}</h3>
                  <p className="text-gray-600 text-base mb-6 leading-relaxed">{demoContent[activeDemo].description}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                    {demoContent[activeDemo].features.map((feature, index) => (
                      <div key={index} className="flex items-center space-x-3 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50">
                        <div className="w-6 h-6 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          <i className="fas fa-check text-white text-xs"></i>
                        </div>
                        <span className="text-sm font-medium text-gray-800">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center text-sm text-gray-500">
                    <i className="fas fa-check-circle text-indigo-500 mr-2"></i>
                    <span>Included in all plans • No credit card required</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (user) {
                        navigate(demoContent[activeDemo].linkPath || '/dashboard');
                      } else {
                        handleLaunchFeatureSandbox(demoContent[activeDemo].linkPath || '/dashboard', demoContent[activeDemo].title);
                      }
                    }}
                    className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <span>{demoContent[activeDemo].linkText || 'Explore Demo'}</span>
                    <i className="fas fa-arrow-right text-xs"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Why Business Owners Love VanijyaSetu</h2>
            <p className="text-xl text-gray-600">Join hundreds of satisfied business owners who've transformed their operations</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Rohan Patel Review */}
            <div className="group relative bg-gradient-to-br from-slate-50 to-gray-100 hover:from-white hover:to-indigo-50/50 p-8 rounded-3xl shadow-lg hover:shadow-2xl border border-gray-200/60 hover:border-indigo-300 transition-all duration-300 transform hover:-translate-y-2 cursor-pointer">
              <i className="fas fa-quote-right absolute top-6 right-6 text-3xl text-gray-200 group-hover:text-indigo-200 transition-colors duration-300"></i>
              <div className="flex text-yellow-400 mb-4 space-x-1 group-hover:scale-105 transition-transform duration-300">
                {[...Array(5)].map((_, i) => <i key={i} className="fas fa-star"></i>)}
              </div>
              <p className="text-gray-700 mb-6 italic leading-relaxed relative z-10">"VanijyaSetu replaced three different apps for us. Our invoicing and inventory are finally in sync, and it has saved us at least 10 hours a week. A total game-changer!"</p>
              <div className="flex items-center relative z-10">
                <div className="w-12 h-12 bg-indigo-100 group-hover:bg-indigo-600 rounded-full flex items-center justify-center mr-4 transition-all duration-300 group-hover:scale-110 shadow-sm">
                  <span className="font-bold text-indigo-600 group-hover:text-white transition-colors duration-300">RP</span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors duration-300">Rohan Patel</h4>
                  <p className="text-gray-500 text-sm">Owner of PrintWorks Co.</p>
                </div>
              </div>
            </div>

            {/* Priya Singh Review */}
            <div className="group relative bg-gradient-to-br from-slate-50 to-gray-100 hover:from-white hover:to-purple-50/50 p-8 rounded-3xl shadow-lg hover:shadow-2xl border border-gray-200/60 hover:border-purple-300 transition-all duration-300 transform hover:-translate-y-2 cursor-pointer">
              <i className="fas fa-quote-right absolute top-6 right-6 text-3xl text-gray-200 group-hover:text-purple-200 transition-colors duration-300"></i>
              <div className="flex text-yellow-400 mb-4 space-x-1 group-hover:scale-105 transition-transform duration-300">
                {[...Array(5)].map((_, i) => <i key={i} className="fas fa-star"></i>)}
              </div>
              <p className="text-gray-700 mb-6 italic leading-relaxed relative z-10">"As a retailer, managing GST and stock levels was a nightmare. This platform automated everything. The reporting is fantastic and helps me understand what's actually selling."</p>
              <div className="flex items-center relative z-10">
                <div className="w-12 h-12 bg-purple-100 group-hover:bg-purple-600 rounded-full flex items-center justify-center mr-4 transition-all duration-300 group-hover:scale-110 shadow-sm">
                  <span className="font-bold text-purple-600 group-hover:text-white transition-colors duration-300">PS</span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 group-hover:text-purple-600 transition-colors duration-300">Priya Singh</h4>
                  <p className="text-gray-500 text-sm">Founder of The Urban Store</p>
                </div>
              </div>
            </div>

            {/* Arjun Kumar Review */}
            <div className="group relative bg-gradient-to-br from-slate-50 to-gray-100 hover:from-white hover:to-green-50/50 p-8 rounded-3xl shadow-lg hover:shadow-2xl border border-gray-200/60 hover:border-green-300 transition-all duration-300 transform hover:-translate-y-2 cursor-pointer">
              <i className="fas fa-quote-right absolute top-6 right-6 text-3xl text-gray-200 group-hover:text-green-200 transition-colors duration-300"></i>
              <div className="flex text-yellow-400 mb-4 space-x-1 group-hover:scale-105 transition-transform duration-300">
                {[...Array(5)].map((_, i) => <i key={i} className="fas fa-star"></i>)}
              </div>
              <p className="text-gray-700 mb-6 italic leading-relaxed relative z-10">"The attendance system is brilliant! Our staff can clock in with QR codes, and the automatic late tracking has improved punctuality significantly. Highly recommended!"</p>
              <div className="flex items-center relative z-10">
                <div className="w-12 h-12 bg-green-100 group-hover:bg-green-600 rounded-full flex items-center justify-center mr-4 transition-all duration-300 group-hover:scale-110 shadow-sm">
                  <span className="font-bold text-green-600 group-hover:text-white transition-colors duration-300">AK</span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 group-hover:text-green-600 transition-colors duration-300">Arjun Kumar</h4>
                  <p className="text-gray-500 text-sm">Manager at TechSolutions Pvt Ltd</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 bg-gradient-to-b from-gray-50 to-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Simple, Transparent Pricing</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-12">Choose the plan that works for your business. Cancel anytime. No hidden fees.</p>
            <div className="inline-flex bg-indigo-100 text-indigo-800 px-4 py-2 rounded-full text-sm font-semibold mb-8">
              30-day free trial on all paid plans
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
            {/* Starter Plan - ₹199 */}
            <div className="pricing-card bg-white rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border-2 border-gray-100 flex flex-col justify-between group relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full opacity-50 group-hover:opacity-75 transition-opacity"></div>
              <div>
                <div className="inline-block bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full mb-4">
                  Starter Plan
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Starter</h3>
                <p className="text-gray-500 text-sm mb-6">Essential billing & stock management for freelancers, solo professionals, and micro businesses.</p>
                <div className="mb-8 pb-6 border-b border-gray-100">
                  <div className="flex items-baseline">
                    <span className="text-4xl md:text-5xl font-extrabold text-gray-900">₹199</span>
                    <span className="text-base text-gray-500 font-medium ml-1"> /month</span>
                  </div>
                  <p className="text-xs text-blue-600 font-semibold mt-1">₹1,999 billed annually (Save 16%)</p>
                </div>
                <ul className="space-y-3.5 mb-8 text-left">
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Up to <strong>100 Invoices & Bills</strong> / month</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Manage up to <strong>250 Customers & Vendors</strong></span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Automatic <strong>GST & Tax Calculations</strong></span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">PDF Invoice Download & <strong>WhatsApp Share</strong></span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Stock & Inventory Tracking (Up to <strong>500 Items</strong>)</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Low-Stock Alerts & Product Catalog</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm"><strong>2 User Accounts</strong> (Owner + 1 Staff)</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-blue-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Standard Email & Live Chat Support</span>
                  </li>
                </ul>
              </div>
              <button 
                type="button"
                onClick={() => handleStartTrialClick('Starter', 14, '₹199')}
                className="w-full bg-gray-900 text-white py-3.5 px-6 rounded-xl font-semibold hover:bg-gray-800 transition-all transform hover:scale-[1.02] shadow-md block text-center cursor-pointer"
              >
                Start 14-Day Free Trial
              </button>
            </div>

            {/* Pro Plan - ₹499 (Most Popular) */}
            <div className="pricing-card bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/50 rounded-3xl p-8 shadow-2xl hover:shadow-3xl transition-all duration-300 hover:-translate-y-3 border-2 border-indigo-500 flex flex-col justify-between relative overflow-hidden ring-4 ring-indigo-100">
              <div className="absolute top-5 -right-10 bg-indigo-600 text-white px-10 py-1 text-xs font-bold uppercase tracking-wider transform rotate-45 shadow-md">
                Popular
              </div>
              <div>
                <div className="inline-block bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full mb-4">
                  Most Popular • 30-Day Free Trial
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Pro Business</h3>
                <p className="text-gray-600 text-sm mb-6">Designed for retailers, wholesalers, and growing SMBs.</p>
                <div className="mb-8 pb-6 border-b border-indigo-100">
                  <div className="flex items-baseline">
                    <span className="text-4xl md:text-5xl font-extrabold text-indigo-600">₹499</span>
                    <span className="text-base text-gray-500 font-medium ml-1"> /month</span>
                  </div>
                  <p className="text-xs text-indigo-600 font-semibold mt-1">₹4,999 billed annually (Save 17%)</p>
                </div>
                <ul className="space-y-3.5 mb-8 text-left">
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-900 font-semibold text-sm">Everything in Starter, plus:</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm"><strong>Unlimited</strong> GST Invoices & Quotations</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Full <strong>Inventory Control</strong> & Low-Stock Alerts</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Customer Credit Ledger & Payment History</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm"><strong>Automated WhatsApp & SMS</strong> Reminders</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Up to <strong>5 Staff Logins</strong> with Permissions</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Custom Logo &amp; <strong>White-label Receipts &amp; Invoices</strong></span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm"><strong>GSTR-1 & Sales Tax</strong> Summary Reports</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Priority Live Chat & Phone Support</span>
                  </li>
                </ul>
              </div>
              <button 
                type="button"
                onClick={() => handleStartTrialClick('Pro Business', 30, '₹499')}
                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white py-4 px-6 rounded-xl font-bold text-base transition-all transform hover:scale-[1.02] shadow-lg shadow-indigo-200 block text-center cursor-pointer"
              >
                Start 30-Day Free Trial →
              </button>
            </div>

            {/* Enterprise Plan - ₹1,499 */}
            <div className="pricing-card bg-white rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border-2 border-gray-100 flex flex-col justify-between group relative overflow-hidden">
              <div className="absolute -bottom-12 left-4 w-24 h-24 bg-gradient-to-r from-emerald-100 to-emerald-200 rounded-full opacity-50 group-hover:opacity-75 transition-opacity"></div>
              <div>
                <div className="inline-block bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full mb-4">
                  For Scaling Businesses
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Enterprise</h3>
                <p className="text-gray-500 text-sm mb-6">For multi-branch stores, distributors, and high-volume firms.</p>
                <div className="mb-8 pb-6 border-b border-gray-100">
                  <div className="flex items-baseline">
                    <span className="text-4xl md:text-5xl font-extrabold text-gray-900">₹1,499</span>
                    <span className="text-base text-gray-500 font-medium ml-1"> /month</span>
                  </div>
                  <p className="text-xs text-emerald-600 font-semibold mt-1">Dedicated onboarding assistance</p>
                </div>
                <ul className="space-y-3.5 mb-8 text-left">
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-900 font-semibold text-sm">Everything in Pro, plus:</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm"><strong>Multi-Branch & Multi-Warehouse</strong> Management</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm"><strong>Unlimited Staff Seats</strong> with Role Permissions</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Barcode Scanning & Thermal POS Bill Printing</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Advanced Profit/Loss & Cashflow Analytics</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Automated Daily Cloud Backups & Audit Logs</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">Custom API Access & Webhook Integrations</span>
                  </li>
                  <li className="flex items-start space-x-3">
                    <div className="w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="fas fa-check text-white text-xs"></i>
                    </div>
                    <span className="text-gray-700 text-sm">24/7 Dedicated Account Manager & Hotline</span>
                  </li>
                </ul>
              </div>
              <button 
                type="button"
                onClick={handleContactEnterpriseClick}
                className="w-full border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white py-3.5 px-6 rounded-xl font-semibold transition-all transform hover:scale-[1.02] shadow-md block text-center cursor-pointer"
              >
                Contact Enterprise Sales
              </button>
            </div>
          </div>
          <div className="text-center mt-20">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Not sure which plan is right for you?</h3>
            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">Try any plan risk-free with our free trial, or contact our sales team for a personalized demo.</p>
            <button 
              type="button"
              onClick={() => handleStartTrialClick('Pro Business', 30, '₹499')}
              className="bg-indigo-600 text-white px-10 py-4 rounded-xl font-semibold text-lg hover:bg-indigo-700 transition-all shadow-lg inline-block mr-4 cursor-pointer"
            >
              Start Free Trial
            </button>
            <a href="#demo" onClick={(e) => handleNavClick(e, 'demo')} className="border-2 border-indigo-600 text-indigo-600 px-10 py-4 rounded-xl font-semibold text-lg hover:bg-indigo-600 hover:text-white transition-all inline-block cursor-pointer">
              Book Demo
            </a>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}

      <section className="py-20 bg-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Ready to Transform Your Business?</h2>
          <p className="text-xl text-indigo-100 mb-8">Join hundreds of businesses streamlining their operations. Your 30-day free trial is just a click away.</p>
          <button 
            type="button"
            onClick={() => handleStartTrialClick('Pro Business', 30, '₹499')}
            className="bg-white text-indigo-600 px-12 py-4 rounded-lg text-xl font-bold hover:bg-gray-100 transition-colors shadow-lg inline-block cursor-pointer"
          >
            Start My Free Trial Now
          </button>
          <p className="text-indigo-100 mt-4 text-sm">No credit card required. Full access to all features. Cancel anytime.</p>
        </div>
      </section>

      {/* Footer */}
      <Footer />

      {/* =========================================================================
          PLAN FREE TRIAL ACTIVATION MODAL (14-Day Starter / 30-Day Pro Business)
          ========================================================================= */}
      {trialModalPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            {/* Header */}
            <div className={`p-6 ${trialModalPlan.name === 'Starter' ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : 'bg-gradient-to-r from-indigo-600 to-purple-600'} text-white relative`}>
              <button
                type="button"
                onClick={() => { setTrialModalPlan(null); setTrialError(''); setTrialSuccess(false); }}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/15 hover:bg-black/30 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer"
                aria-label="Close modal"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
              <div className="inline-flex items-center space-x-1.5 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
                <i className="fas fa-gift text-amber-300"></i>
                <span>{trialModalPlan.trialDays}-Day Risk-Free Trial</span>
              </div>
              <h3 className="text-2xl font-bold">Activate {trialModalPlan.name} Trial</h3>
              <p className="text-sm text-white/90 mt-1">
                Zero commitment • No credit card required • Instant dashboard access
              </p>
            </div>

            {trialSuccess ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-3xl">
                  <i className="fas fa-check"></i>
                </div>
                <h4 className="text-2xl font-bold text-slate-900">Trial Activated! 🎉</h4>
                <p className="text-slate-600 text-sm max-w-md mx-auto">
                  Welcome to VanijyaSetu! Your <strong>{trialModalPlan.trialDays}-day {trialModalPlan.name} trial</strong> is active. Preparing your workspace...
                </p>
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mt-4"></div>
              </div>
            ) : (
              <div className="p-6">
                {/* Plan Highlights */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Plan Selected</span>
                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">{trialModalPlan.price} after trial</span>
                  </div>
                  <div className="text-base font-bold text-slate-900 mb-2 flex items-center">
                    <span>{trialModalPlan.name} Plan</span>
                    <span className="ml-2 text-xs bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full">₹0 Today</span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    {trialModalPlan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-center space-x-1.5">
                        <i className="fas fa-check-circle text-emerald-500 text-xs flex-shrink-0"></i>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {trialError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
                    <i className="fas fa-exclamation-circle text-red-500 flex-shrink-0"></i>
                    <span>{trialError}</span>
                  </div>
                )}

                <form onSubmit={handleTrialSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Business / Store Name *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <i className="fas fa-store text-sm"></i>
                      </div>
                      <input
                        type="text"
                        required
                        value={trialFormData.businessName}
                        onChange={(e) => setTrialFormData({ ...trialFormData, businessName: e.target.value })}
                        placeholder="e.g. Apex Traders & Electronics"
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Your Full Name *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <i className="fas fa-user text-sm"></i>
                        </div>
                        <input
                          type="text"
                          required
                          value={trialFormData.ownerName}
                          onChange={(e) => setTrialFormData({ ...trialFormData, ownerName: e.target.value })}
                          placeholder="e.g. Rajesh Kumar"
                          className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Business Type
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <i className="fas fa-tag text-sm"></i>
                        </div>
                        <select
                          value={trialFormData.businessType}
                          onChange={(e) => setTrialFormData({ ...trialFormData, businessType: e.target.value })}
                          className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all text-slate-800"
                        >
                          <option value="Retail & Store">Retail & Store</option>
                          <option value="Wholesale & Distribution">Wholesale & Distribution</option>
                          <option value="Services & Agency">Services & Agency</option>
                          <option value="Manufacturing">Manufacturing</option>
                          <option value="Freelancer / Solo">Freelancer / Solo</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Work Email *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <i className="fas fa-envelope text-sm"></i>
                        </div>
                        <input
                          type="email"
                          required
                          value={trialFormData.email}
                          onChange={(e) => setTrialFormData({ ...trialFormData, email: e.target.value })}
                          placeholder="name@business.com"
                          className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Phone (10 digits) *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <i className="fas fa-phone text-sm"></i>
                        </div>
                        <input
                          type="tel"
                          required
                          value={trialFormData.phone}
                          onChange={(e) => setTrialFormData({ ...trialFormData, phone: e.target.value })}
                          placeholder="9876543210"
                          maxLength="10"
                          className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={trialLoading}
                    className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 hover:shadow-indigo-200 transition-all flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {trialLoading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Setting Up Your Workspace...</span>
                      </>
                    ) : (
                      <>
                        <span>🚀 Activate {trialModalPlan.trialDays}-Day Free Trial & Enter</span>
                        <i className="fas fa-arrow-right text-xs"></i>
                      </>
                    )}
                  </button>
                </form>

                {/* Instant 1-click alternative */}
                <div className="mt-4 pt-3.5 border-t border-slate-200 text-center">
                  <button
                    type="button"
                    onClick={() => handleQuickSandboxTrial(trialModalPlan.name, trialModalPlan.trialDays)}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center space-x-1.5 py-1 px-3 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    <i className="fas fa-bolt text-amber-500"></i>
                    <span>Or click here to Launch Instant 1-Click Sandbox (Skip Form)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          ENTERPRISE SALES & VIP CONSULTATION MODAL
          ========================================================================= */}
      {showEnterpriseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8">
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white relative">
              <button
                type="button"
                onClick={() => { setShowEnterpriseModal(false); setEnterpriseError(''); setEnterpriseSuccess(false); }}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/15 hover:bg-black/30 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer"
                aria-label="Close modal"
              >
                <i className="fas fa-times text-sm"></i>
              </button>
              <div className="inline-flex items-center space-x-1.5 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
                <i className="fas fa-building text-amber-300"></i>
                <span>Enterprise & Multi-Branch Solutions</span>
              </div>
              <h3 className="text-2xl font-bold">Enterprise Sales & Consultation</h3>
              <p className="text-sm text-emerald-100 mt-1">
                Custom SLA • Multi-Warehouse Sync • Unlimited Staff • Dedicated Account Director
              </p>
            </div>

            {enterpriseSuccess ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-3xl">
                  <i className="fas fa-check-circle"></i>
                </div>
                <h4 className="text-2xl font-bold text-slate-900">Inquiry Received! 🤝</h4>
                <p className="text-slate-600 text-sm max-w-md mx-auto">
                  Thank you, <strong>{enterpriseFormData.contactPerson || 'Valued Client'}</strong>! Our Senior Enterprise Specialist will connect with you at <strong>{enterpriseFormData.email || 'your email'}</strong> within 2 business hours with custom pricing and technical architecture details.
                </p>

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <p className="text-xs text-slate-500 font-medium">Want to explore Enterprise capabilities immediately?</p>
                  <button
                    type="button"
                    onClick={handleLaunchEnterpriseDemo}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <span>🚀 Launch Live Enterprise Demo Dashboard</span>
                    <i className="fas fa-arrow-right text-xs"></i>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-5">
                  <div className="flex items-center space-x-2 text-emerald-900 font-bold text-sm mb-1">
                    <i className="fas fa-gem text-emerald-600"></i>
                    <span>Included in Enterprise Plan (₹1,499/mo):</span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-emerald-900 mt-2">
                    <li className="flex items-center space-x-1.5">
                      <i className="fas fa-check text-emerald-600 text-xs flex-shrink-0"></i>
                      <span>Multi-Store / Multi-Warehouse</span>
                    </li>
                    <li className="flex items-center space-x-1.5">
                      <i className="fas fa-check text-emerald-600 text-xs flex-shrink-0"></i>
                      <span>Unlimited Staff & Role Matrix</span>
                    </li>
                    <li className="flex items-center space-x-1.5">
                      <i className="fas fa-check text-emerald-600 text-xs flex-shrink-0"></i>
                      <span>POS & Barcode Scanner Sync</span>
                    </li>
                    <li className="flex items-center space-x-1.5">
                      <i className="fas fa-check text-emerald-600 text-xs flex-shrink-0"></i>
                      <span>Dedicated 24/7 Priority Manager</span>
                    </li>
                  </ul>
                </div>

                {enterpriseError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2">
                    <i className="fas fa-exclamation-circle text-red-500 flex-shrink-0"></i>
                    <span>{enterpriseError}</span>
                  </div>
                )}

                <form onSubmit={handleEnterpriseSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Company / Organization Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={enterpriseFormData.companyName}
                      onChange={(e) => setEnterpriseFormData({ ...enterpriseFormData, companyName: e.target.value })}
                      placeholder="e.g. Reliance Retail / SuperMart Chain"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Contact Person *
                      </label>
                      <input
                        type="text"
                        required
                        value={enterpriseFormData.contactPerson}
                        onChange={(e) => setEnterpriseFormData({ ...enterpriseFormData, contactPerson: e.target.value })}
                        placeholder="e.g. Vikram Singhania"
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Branches / Outlets
                      </label>
                      <select
                        value={enterpriseFormData.outlets}
                        onChange={(e) => setEnterpriseFormData({ ...enterpriseFormData, outlets: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all text-slate-800"
                      >
                        <option value="1-3 Outlets">1 - 3 Outlets</option>
                        <option value="4-10 Outlets">4 - 10 Outlets</option>
                        <option value="11-50 Outlets">11 - 50 Outlets</option>
                        <option value="50+ Outlets / Pan-India">50+ Outlets / Pan-India</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={enterpriseFormData.email}
                        onChange={(e) => setEnterpriseFormData({ ...enterpriseFormData, email: e.target.value })}
                        placeholder="vikram@company.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Phone (10 digits) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={enterpriseFormData.phone}
                        onChange={(e) => setEnterpriseFormData({ ...enterpriseFormData, phone: e.target.value })}
                        placeholder="9876543210"
                        maxLength="10"
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Specific Requirements (Optional)
                    </label>
                    <textarea
                      rows="2"
                      value={enterpriseFormData.notes}
                      onChange={(e) => setEnterpriseFormData({ ...enterpriseFormData, notes: e.target.value })}
                      placeholder="e.g. ERP integration, barcode POS printer support, custom roles..."
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={enterpriseLoading}
                    className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {enterpriseLoading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Transmitting Request...</span>
                      </>
                    ) : (
                      <>
                        <i className="fas fa-paper-plane text-xs"></i>
                        <span>Submit Enterprise Consultation Request</span>
                      </>
                    )}
                  </button>
                </form>

                {/* Quick 1-Click Live Demo option */}
                <div className="mt-4 pt-3.5 border-t border-slate-200 text-center">
                  <button
                    type="button"
                    onClick={handleLaunchEnterpriseDemo}
                    className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold inline-flex items-center space-x-1.5 py-1 px-3 rounded-lg hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    <i className="fas fa-play-circle text-emerald-600"></i>
                    <span>Or click here to Test Drive Live Enterprise Sandbox immediately</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;