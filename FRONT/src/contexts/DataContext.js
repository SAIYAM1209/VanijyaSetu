import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const DataContext = createContext();
const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
const API_URL = `${BASE_URL}/api`;

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const getDefaultSettings = (orgId) => {
  const intOrgId = parseInt(orgId, 10) || 1;
  let companyName = 'FreshMart Supermarket';
  let invoicePrefix = 'INV-FM-';
  let defaultUpi = 'freshmart@okaxis';
  let defaultGstin = '27AABCF1234F1Z1';
  let defaultAddress = 'Plot 42, APMC Market Yard, Vashi, Navi Mumbai, Maharashtra - 400703';
  let skuPrefix = 'GROC-';

  if (intOrgId === 2) {
    companyName = 'Voltix Electronics & Gadgets';
    invoicePrefix = 'INV-VX-';
    defaultUpi = 'voltixelectronics@hdfcbank';
    defaultGstin = '27AAACV9876E1Z4';
    defaultAddress = 'Shop 104, Lamington Road Tech Hub, Grant Road East, Mumbai, Maharashtra - 400007';
    skuPrefix = 'ELEC-';
  } else if (intOrgId === 3) {
    companyName = 'MediCare Pharmacy & Healthcare';
    invoicePrefix = 'INV-MC-';
    defaultUpi = 'medicarepharma@icici';
    defaultGstin = '27AAAPM4567M1Z2';
    defaultAddress = 'Unit 12, Health Point Arcade, SV Road, Andheri West, Mumbai, Maharashtra - 400058';
    skuPrefix = 'MED-';
  }

  return {
    organizationId: intOrgId,
    admin: {
      companyName,
      legalTradingName: `${companyName} Retail Pvt. Ltd.`,
      gstin: defaultGstin,
      panNumber: defaultGstin.slice(2, 12),
      contactEmail: `billing@${companyName.toLowerCase().replace(/[^a-z]/g, '')}.in`,
      contactPhone: '+91 98200 88990',
      billingAddress: defaultAddress,
      state: 'Maharashtra (27)',
      currencySymbol: '₹',
      invoicePrefix,
      defaultPaymentTerms: 'net15',
      defaultGstRate: 18,
      bankName: 'HDFC Bank Ltd',
      bankAccountNumber: '50200084920192',
      bankIfsc: 'HDFC0001234',
      upiId: defaultUpi,
      invoiceTermsAndConditions: '1. Goods once sold will be accepted back only within 7 days with original invoice.\n2. Warranty handled directly by manufacturer service centers.\n3. Payment due within specified net terms.',
      allowCashierManualDiscount: true,
      maxCashierDiscountPercent: 10,
      allowStockManagerNegativeStock: false,
      requireAuditNotesForAdjustments: true,
      sessionTimeoutMinutes: 60
    },
    cashier: {
      defaultPaymentMethod: 'cash',
      autoOpenUpiModal: true,
      autoRoundTotal: true,
      soundEffectsEnabled: true,
      fastBarcodeMode: true,
      compactGridView: false,
      receiptPaperWidth: '80mm',
      autoPrintReceiptOnCheckout: true,
      printGstinOnReceipt: true,
      printCashierNameOnReceipt: true,
      receiptHeaderTagline: 'Retail Tax Invoice • Cash Counter Slip',
      receiptFooterMessage: 'Thank you for shopping with us! Please visit again.',
      openingCashFloat: 2000,
      cashDrawerAlertThreshold: 25000
    },
    stockManager: {
      globalReorderThreshold: 10,
      criticalLowStockWarning: 5,
      preventNegativeInventory: true,
      highlightOutdatedBatches: true,
      autoMarkZeroStockAsDepleted: true,
      defaultPoLeadDays: 7,
      reorderQuantityMultiplier: 3,
      defaultPoNotes: 'Automated warehouse inventory replenishment batch',
      autoSelectPrimarySupplier: true,
      skuPrefix,
      barcodeStandard: 'EAN-13',
      autoGenerateBarcodeOnNewProduct: true,
      requireReasonForAdjustment: true,
      quickDeltaSteps: 5,
      stockAuditCycleDays: 30
    }
  };
};

export const DataProvider = ({ children }) => {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [settings, setSettings] = useState(() => getDefaultSettings(1));
  const [loading, setLoading] = useState(true);
  
  // Helper to get active organization ID
  const getActiveOrgId = () => {
    try {
      const stored = sessionStorage.getItem('vanijyasetuUser') || sessionStorage.getItem('invoicifyUser');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.organizationId || null;
      }
    } catch (e) {
      return null;
    }
    return null;
  };

  // Helper to get active user
  const getActiveUser = () => {
    try {
      const stored = sessionStorage.getItem('vanijyasetuUser') || sessionStorage.getItem('invoicifyUser');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      return null;
    }
    return null;
  };

  // Seed realistic organization-specific activities
  const getInitialActivities = (orgId) => {
    const formatDate = (dateObj, timeStr) => {
      const yyyy = dateObj.getFullYear();
      const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
      const dd = String(dateObj.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd} ${timeStr}`;
    };

    const dToday = new Date();
    const dYesterday = new Date();
    dYesterday.setDate(dToday.getDate() - 1);
    const d2DaysAgo = new Date();
    d2DaysAgo.setDate(dToday.getDate() - 2);
    const d3DaysAgo = new Date();
    d3DaysAgo.setDate(dToday.getDate() - 3);

    const intOrgId = parseInt(orgId, 10);

    if (intOrgId === 1) {
      // FreshMart Supermarket (Grocery)
      return [
        {
          id: 'act_fm_1',
          user: 'Sunil Verma',
          userId: 'EMP-002',
          role: 'cashier',
          action: 'CREATE',
          module: 'Invoice',
          details: 'Generated invoice #INV-FM-1042 for Customer Priya Sharma (Rs. 1,840.00)',
          timestamp: formatDate(dToday, '14:25:10'),
          ip: '192.168.1.102',
          organizationId: 1
        },
        {
          id: 'act_fm_2',
          user: 'Ramesh Sharma',
          userId: 'EMP-001',
          role: 'admin',
          action: 'UPDATE',
          module: 'Product',
          details: 'Updated stock for Aashirvaad Whole Wheat Atta 10kg (+25 bags)',
          timestamp: formatDate(dToday, '11:10:05'),
          ip: '192.168.1.100',
          organizationId: 1
        },
        {
          id: 'act_fm_3',
          user: 'Pooja Patel',
          userId: 'EMP-003',
          role: 'stock_manager',
          action: 'CREATE',
          module: 'Supplier',
          details: 'Received bulk supply consignment from Amul Dairy Distribution Ltd',
          timestamp: formatDate(dYesterday, '16:45:22'),
          ip: '192.168.1.104',
          organizationId: 1
        },
        {
          id: 'act_fm_4',
          user: 'Sunil Verma',
          userId: 'EMP-002',
          role: 'cashier',
          action: 'CREATE',
          module: 'Customer',
          details: 'Registered customer loyalty account: Suresh Nair (+91 98200 12345)',
          timestamp: formatDate(dYesterday, '10:15:30'),
          ip: '192.168.1.102',
          organizationId: 1
        },
        {
          id: 'act_fm_5',
          user: 'Ramesh Sharma',
          userId: 'EMP-001',
          role: 'admin',
          action: 'EXPORT',
          module: 'Reports',
          details: 'Exported Monthly GST Sales Tax Summary Report as PDF',
          timestamp: formatDate(d2DaysAgo, '18:00:15'),
          ip: '192.168.1.100',
          organizationId: 1
        },
        {
          id: 'act_fm_6',
          user: 'Ramesh Sharma',
          userId: 'EMP-001',
          role: 'admin',
          action: 'LOGIN',
          module: 'Auth',
          details: 'Administrator authenticated into FreshMart Management POS',
          timestamp: formatDate(d3DaysAgo, '09:00:00'),
          ip: '192.168.1.100',
          organizationId: 1
        }
      ];
    } else if (intOrgId === 2) {
      // Voltix Electronics & Gadgets
      return [
        {
          id: 'act_vx_1',
          user: 'Amit Shah',
          userId: 'EMP-002',
          role: 'cashier',
          action: 'CREATE',
          module: 'Invoice',
          details: 'Generated invoice #INV-VX-2088 for Apple iPad Air 64GB (Rs. 44,999.00)',
          timestamp: formatDate(dToday, '15:12:00'),
          ip: '192.168.2.102',
          organizationId: 2
        },
        {
          id: 'act_vx_2',
          user: 'Kunal Roy',
          userId: 'EMP-003',
          role: 'stock_manager',
          action: 'UPDATE',
          module: 'Product',
          details: 'Adjusted unit price for Sony Bravia 55 inch 4K Smart TV',
          timestamp: formatDate(dToday, '12:05:40'),
          ip: '192.168.2.103',
          organizationId: 2
        },
        {
          id: 'act_vx_3',
          user: 'Vikram Mehta',
          userId: 'EMP-001',
          role: 'admin',
          action: 'CREATE',
          module: 'Customer',
          details: 'Onboarded corporate client: Nexa Infotech Pvt Ltd (GSTIN: 27AABCN1234F1Z5)',
          timestamp: formatDate(dYesterday, '17:30:15'),
          ip: '192.168.2.100',
          organizationId: 2
        },
        {
          id: 'act_vx_4',
          user: 'Kunal Roy',
          userId: 'EMP-003',
          role: 'stock_manager',
          action: 'CREATE',
          module: 'Supplier',
          details: 'Received hardware shipment from HP India Sales Pvt Ltd',
          timestamp: formatDate(dYesterday, '11:20:00'),
          ip: '192.168.2.103',
          organizationId: 2
        },
        {
          id: 'act_vx_5',
          user: 'Vikram Mehta',
          userId: 'EMP-001',
          role: 'admin',
          action: 'EXPORT',
          module: 'Reports',
          details: 'Exported Electronics Hardware Inventory Audit Ledger PDF',
          timestamp: formatDate(d2DaysAgo, '19:15:00'),
          ip: '192.168.2.100',
          organizationId: 2
        },
        {
          id: 'act_vx_6',
          user: 'Vikram Mehta',
          userId: 'EMP-001',
          role: 'admin',
          action: 'LOGIN',
          module: 'Auth',
          details: 'Authorized secure login from Electronics Floor Terminal',
          timestamp: formatDate(d3DaysAgo, '09:15:00'),
          ip: '192.168.2.100',
          organizationId: 2
        }
      ];
    } else if (intOrgId === 3) {
      // MediCare Pharmacy & Healthcare
      return [
        {
          id: 'act_mc_1',
          user: 'Deepak Tiwari',
          userId: 'EMP-002',
          role: 'cashier',
          action: 'CREATE',
          module: 'Invoice',
          details: 'Dispensed prescription invoice #INV-MC-3045 for Patient Rohit Sen (Rs. 850.00)',
          timestamp: formatDate(dToday, '13:40:15'),
          ip: '192.168.3.102',
          organizationId: 3
        },
        {
          id: 'act_mc_2',
          user: 'Neha Gupta',
          userId: 'EMP-003',
          role: 'stock_manager',
          action: 'UPDATE',
          module: 'Product',
          details: 'Verified batch expiration date & restocked Amoxicillin 500mg capsules',
          timestamp: formatDate(dToday, '10:20:10'),
          ip: '192.168.3.103',
          organizationId: 3
        },
        {
          id: 'act_mc_3',
          user: 'Dr. Arvind Joshi',
          userId: 'EMP-001',
          role: 'admin',
          action: 'CREATE',
          module: 'Supplier',
          details: 'Registered licensed pharmaceutical distributor: Sun Pharma Healthcare',
          timestamp: formatDate(dYesterday, '15:10:45'),
          ip: '192.168.3.100',
          organizationId: 3
        },
        {
          id: 'act_mc_4',
          user: 'Deepak Tiwari',
          userId: 'EMP-002',
          role: 'cashier',
          action: 'CREATE',
          module: 'Customer',
          details: 'Created healthcare patient profile: Ananya Das (+91 97110 55432)',
          timestamp: formatDate(dYesterday, '09:45:00'),
          ip: '192.168.3.102',
          organizationId: 3
        },
        {
          id: 'act_mc_5',
          user: 'Dr. Arvind Joshi',
          userId: 'EMP-001',
          role: 'admin',
          action: 'EXPORT',
          module: 'Reports',
          details: 'Exported Drug Regulatory & Narcotics Compliance Audit PDF',
          timestamp: formatDate(d2DaysAgo, '17:50:30'),
          ip: '192.168.3.100',
          organizationId: 3
        },
        {
          id: 'act_mc_6',
          user: 'Dr. Arvind Joshi',
          userId: 'EMP-001',
          role: 'admin',
          action: 'LOGIN',
          module: 'Auth',
          details: 'Chief Pharmacist logged in to MediCare Central Dispensary',
          timestamp: formatDate(d3DaysAgo, '08:45:00'),
          ip: '192.168.3.100',
          organizationId: 3
        }
      ];
    } else {
      return [
        {
          id: 'act_def_1',
          user: 'System Admin',
          userId: 'EMP-001',
          role: 'admin',
          action: 'CREATE',
          module: 'System',
          details: 'Business organization workspace initialized successfully',
          timestamp: formatDate(dToday, '09:00:00'),
          ip: '127.0.0.1',
          organizationId: intOrgId || 1
        }
      ];
    }
  };

  // Load activities from localStorage or seed initial
  const loadActivitiesForOrg = useCallback((orgId) => {
    try {
      const storageKey = `invoicify_activities_org_${orgId || 1}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setActivities(parsed);
          return;
        }
      }
      const initial = getInitialActivities(orgId || 1);
      setActivities(initial);
      localStorage.setItem(storageKey, JSON.stringify(initial));
    } catch (e) {
      console.error('Error loading activities:', e);
      setActivities([]);
    }
  }, []);

  // Seed realistic organization-specific quotations
  const getInitialQuotations = (orgId) => {
    const intOrgId = parseInt(orgId, 10);
    const today = new Date().toISOString().split('T')[0];
    const in15Days = new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0];

    if (intOrgId === 1) {
      return [
        {
          id: 'QT-FM-501',
          customer: 'Apex Gourmet Cafe & Bakers',
          customerId: 2,
          date: today,
          validUntil: in15Days,
          status: 'pending',
          notes: 'Bulk bakery supply requirement for festival season',
          amount: 8850,
          organizationId: 1,
          items: [
            { item_name: 'Aashirvaad Shudh Chakki Whole Wheat Atta (10kg)', quantity: 15, price: 420, tax: 0 },
            { item_name: 'Fortune Sunlite Sunflower Oil (1L)', quantity: 20, price: 145, tax: 14.5 }
          ]
        }
      ];
    } else if (intOrgId === 2) {
      return [
        {
          id: 'QT-VX-502',
          customer: 'Nexa Infotech Pvt Ltd',
          customerId: 2,
          date: today,
          validUntil: in15Days,
          status: 'pending',
          notes: 'Office workstation and tablet equipment tender quotation',
          amount: 89998,
          organizationId: 2,
          items: [
            { item_name: 'Apple iPad Air 64GB WiFi Space Grey', quantity: 2, price: 44999, tax: 18 }
          ]
        }
      ];
    } else {
      return [
        {
          id: 'QT-MC-503',
          customer: 'Apollo Health Clinic & Diagnostic',
          customerId: 2,
          date: today,
          validUntil: in15Days,
          status: 'pending',
          notes: 'Monthly clinic pharmacy restock quotation',
          amount: 6400,
          organizationId: 3,
          items: [
            { item_name: 'Amoxicillin 500mg Antibiotic Capsules (Strip of 10)', quantity: 80, price: 80, tax: 12 }
          ]
        }
      ];
    }
  };

  // Seed realistic organization-specific Purchase Orders (PO)
  const getInitialPurchaseOrders = (orgId) => {
    const intOrgId = parseInt(orgId, 10);
    const today = new Date().toISOString().split('T')[0];
    const in7Days = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

    if (intOrgId === 1) {
      return [
        {
          id: 'PO-FM-101',
          supplier: 'Adani Wilmar & Fortune Agro Wholesale',
          supplierId: 2,
          orderDate: today,
          expectedDate: in7Days,
          status: 'ordered',
          amount: 13000,
          organizationId: 1,
          notes: 'Standard replenishment for Sunflower Cooking Oil stock',
          items: [
            { name: 'Fortune Sunlite Sunflower Oil (1L)', quantity: 100, costPrice: 130 }
          ]
        }
      ];
    } else if (intOrgId === 2) {
      return [
        {
          id: 'PO-VX-102',
          supplier: 'Redington & Apple Distribution Hub',
          supplierId: 4,
          orderDate: today,
          expectedDate: in7Days,
          status: 'ordered',
          amount: 156000,
          organizationId: 2,
          notes: 'Warehouse batch shipment for Apple iPads',
          items: [
            { name: 'Apple iPad Air 64GB WiFi Space Grey', quantity: 4, costPrice: 39000 }
          ]
        }
      ];
    } else {
      return [
        {
          id: 'PO-MC-103',
          supplier: 'Sun Pharma Distribution Logistics',
          supplierId: 6,
          orderDate: today,
          expectedDate: in7Days,
          status: 'ordered',
          amount: 4800,
          organizationId: 3,
          notes: 'Batch verified generic antibiotic supply',
          items: [
            { name: 'Amoxicillin 500mg Antibiotic Capsules (Strip of 10)', quantity: 80, costPrice: 60 }
          ]
        }
      ];
    }
  };

  const loadQuotationsForOrg = useCallback((orgId) => {
    try {
      const storageKey = `invoicify_quotations_org_${orgId || 1}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setQuotations(parsed);
          return;
        }
      }
      const initial = getInitialQuotations(orgId || 1);
      setQuotations(initial);
      localStorage.setItem(storageKey, JSON.stringify(initial));
    } catch (e) {
      console.error('Error loading quotations:', e);
      setQuotations([]);
    }
  }, []);

  const loadPurchaseOrdersForOrg = useCallback((orgId) => {
    try {
      const storageKey = `invoicify_po_org_${orgId || 1}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const synced = parsed.map(po => {
            if (po.id === 'PO-FM-101' && (po.supplier === 'Adani Wilmar Distribution Hub' || po.supplier === 'Adani')) {
              return { ...po, supplier: 'Adani Wilmar & Fortune Agro Wholesale', supplierId: 2 };
            }
            if (po.id === 'PO-VX-102' && po.supplier === 'Apple India Sales & Distribution') {
              return { ...po, supplier: 'Redington & Apple Distribution Hub', supplierId: 4 };
            }
            if (po.id === 'PO-MC-103' && po.supplier === 'Sun Pharma Distribution Hub') {
              return { ...po, supplier: 'Sun Pharma Distribution Logistics', supplierId: 6 };
            }
            return po;
          });
          setPurchaseOrders(synced);
          localStorage.setItem(storageKey, JSON.stringify(synced));
          return;
        }
      }
      const initial = getInitialPurchaseOrders(orgId || 1);
      setPurchaseOrders(initial);
      localStorage.setItem(storageKey, JSON.stringify(initial));
    } catch (e) {
      console.error('Error loading POs:', e);
      setPurchaseOrders([]);
    }
  }, []);

  const getInitialReceipts = (orgId) => {
    const intOrgId = parseInt(orgId, 10);
    const dNow = new Date();
    const today = dNow.toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (intOrgId === 1) {
      return [
        {
          id: 'REC-10021',
          date: today,
          timestamp: `${today} 14:22:10`,
          customer: 'Anil Verma',
          phone: '+91 98200 44321',
          cashier: 'Sunil Verma',
          paymentMethod: 'cash',
          items: [
            { id: 1, name: 'Daawat Rozana Basmati Rice (5kg)', cartQty: 1, price: 450, total: 450 },
            { id: 3, name: 'Amul Pasteurised Salted Butter (500g)', cartQty: 2, price: 275, total: 550 }
          ],
          subtotal: 1000,
          discount: 50,
          discountPercent: 5,
          total: 950,
          cashTendered: 1000,
          changeDue: 50,
          notes: 'Customer used loyalty discount code',
          status: 'completed',
          organizationId: 1
        },
        {
          id: 'REC-10022',
          date: today,
          timestamp: `${today} 11:45:00`,
          customer: 'Kavita Joshi',
          phone: '+91 98110 98765',
          cashier: 'Sunil Verma',
          paymentMethod: 'upi',
          items: [
            { id: 2, name: 'Fortune Sunlite Sunflower Oil (1L)', cartQty: 3, price: 145, total: 435 }
          ],
          subtotal: 435,
          discount: 0,
          discountPercent: 0,
          total: 435,
          cashTendered: 435,
          changeDue: 0,
          notes: 'Google Pay confirmation ref: 40291882',
          status: 'completed',
          organizationId: 1
        },
        {
          id: 'REC-10023',
          date: yesterday,
          timestamp: `${yesterday} 17:30:15`,
          customer: 'Walk-in Retail Client',
          phone: '',
          cashier: 'Sunil Verma',
          paymentMethod: 'cash',
          items: [
            { id: 4, name: 'Aashirvaad Shudh Chakki Whole Wheat Atta (10kg)', cartQty: 1, price: 420, total: 420 }
          ],
          subtotal: 420,
          discount: 0,
          discountPercent: 0,
          total: 420,
          cashTendered: 500,
          changeDue: 80,
          notes: 'Standard cash register billing',
          status: 'completed',
          organizationId: 1
        }
      ];
    } else if (intOrgId === 2) {
      return [
        {
          id: 'REC-20011',
          date: today,
          timestamp: `${today} 15:10:00`,
          customer: 'Rajiv Malhotra',
          phone: '+91 98450 11223',
          cashier: 'Amit Shah',
          paymentMethod: 'card',
          items: [
            { id: 7, name: 'Sony WH-1000XM5 Wireless Headphones', cartQty: 1, price: 26990, total: 26990 }
          ],
          subtotal: 26990,
          discount: 1000,
          discountPercent: 0,
          total: 25990,
          cashTendered: 25990,
          changeDue: 0,
          notes: 'HDFC Bank Credit Card terminal swipe',
          status: 'completed',
          organizationId: 2
        }
      ];
    } else {
      return [
        {
          id: 'REC-30011',
          date: today,
          timestamp: `${today} 13:15:40`,
          customer: 'Prakash Pillai',
          phone: '+91 97230 66543',
          cashier: 'Deepak Tiwari',
          paymentMethod: 'cash',
          items: [
            { id: 9, name: 'Dolo 650mg Paracetamol Tablets (Strip of 15)', cartQty: 3, price: 34, total: 102 },
            { id: 11, name: 'Benadryl Cough Syrup Formula (100ml)', cartQty: 1, price: 130, total: 130 }
          ],
          subtotal: 232,
          discount: 12,
          discountPercent: 5,
          total: 220,
          cashTendered: 500,
          changeDue: 280,
          notes: 'OTC medication cash dispense',
          status: 'completed',
          organizationId: 3
        }
      ];
    }
  };

  const loadReceiptsForOrg = useCallback((orgId) => {
    try {
      const storageKey = `invoicify_receipts_org_${orgId || 1}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setReceipts(parsed);
          return;
        }
      }
      const initial = getInitialReceipts(orgId || 1);
      setReceipts(initial);
      localStorage.setItem(storageKey, JSON.stringify(initial));
    } catch (e) {
      console.error('Error loading receipts:', e);
      setReceipts([]);
    }
  }, []);

  const loadSettingsForOrg = useCallback((orgId) => {
    try {
      const storageKey = `invoicify_settings_org_${orgId || 1}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const defaults = getDefaultSettings(orgId || 1);
          const merged = {
            ...defaults,
            ...parsed,
            admin: { ...defaults.admin, ...(parsed.admin || {}) },
            cashier: { ...defaults.cashier, ...(parsed.cashier || {}) },
            stockManager: { ...defaults.stockManager, ...(parsed.stockManager || {}) }
          };
          setSettings(merged);
          return;
        }
      }
      const initial = getDefaultSettings(orgId || 1);
      setSettings(initial);
      localStorage.setItem(storageKey, JSON.stringify(initial));
    } catch (e) {
      console.error('Error loading settings:', e);
      setSettings(getDefaultSettings(orgId || 1));
    }
  }, []);

  // Fetch data from the API on load (scoped to organization)
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const orgId = getActiveOrgId();
      const queryParam = orgId ? `?organizationId=${orgId}` : '';

      // Use Promise.all to fetch all data in parallel
      const [customersRes, productsRes, suppliersRes, invoicesRes] = await Promise.all([
        fetch(`${API_URL}/customers${queryParam}`, { cache: 'no-store' }),
        fetch(`${API_URL}/products${queryParam}`, { cache: 'no-store' }),
        fetch(`${API_URL}/suppliers${queryParam}`, { cache: 'no-store' }),
        fetch(`${API_URL}/invoices${queryParam}`, { cache: 'no-store' })
      ]);

      const customersData = await customersRes.json();
      setCustomers(Array.isArray(customersData) ? customersData : []);

      const productsData = await productsRes.json();
      setProducts(Array.isArray(productsData) ? productsData : []);

      const suppliersData = await suppliersRes.json();
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);
      
      const invoicesData = await invoicesRes.json();
      setInvoices(Array.isArray(invoicesData) ? invoicesData : []);

      // Load organization activities, quotations, purchase orders, receipts, and settings
      loadActivitiesForOrg(orgId || 1);
      loadQuotationsForOrg(orgId || 1);
      loadPurchaseOrdersForOrg(orgId || 1);
      loadReceiptsForOrg(orgId || 1);
      loadSettingsForOrg(orgId || 1);

    } catch (error) {
      console.error("Failed to fetch data:", error);
      setCustomers([]);
      setProducts([]);
      setSuppliers([]);
      setInvoices([]);
      loadActivitiesForOrg(getActiveOrgId() || 1);
      loadQuotationsForOrg(getActiveOrgId() || 1);
      loadPurchaseOrdersForOrg(getActiveOrgId() || 1);
      loadReceiptsForOrg(getActiveOrgId() || 1);
      loadSettingsForOrg(getActiveOrgId() || 1);
    } finally {
      setLoading(false);
    }
  }, [loadActivitiesForOrg, loadQuotationsForOrg, loadPurchaseOrdersForOrg, loadReceiptsForOrg, loadSettingsForOrg]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- Helper for API requests ---
  const apiRequest = async (endpoint, method, body) => {
    try {
      const orgId = getActiveOrgId();
      let payload = body;
      if (body && typeof body === 'object' && orgId && !body.organizationId) {
        payload = { ...body, organizationId: orgId };
      }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: payload ? JSON.stringify(payload) : null,
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || `API request failed: ${method} ${endpoint}`);
      }
      if (method === 'DELETE') {
        return true;
      }
      return await response.json();
    } catch (error) {
      console.error(error);
      return null;
    }
  };

  // --- Activity Logging Methods ---
  const addActivity = useCallback((activityData) => {
    const user = getActiveUser();
    const orgId = getActiveOrgId() || 1;
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const formattedTimestamp = `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;

    const newActivity = {
      id: activityData.id || `act_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      user: activityData.user || user?.name || user?.username || 'System User',
      userId: activityData.userId || (user?.id ? `EMP-00${user.id}` : 'EMP-001'),
      role: activityData.role || user?.role || 'admin',
      action: (activityData.action || 'EVENT').toUpperCase(),
      module: activityData.module || 'System',
      details: activityData.details || 'System operation executed',
      timestamp: activityData.timestamp || formattedTimestamp,
      ip: activityData.ip || '192.168.1.100',
      organizationId: parseInt(orgId, 10)
    };

    setActivities(prev => {
      const updated = [newActivity, ...prev].slice(0, 300);
      try {
        localStorage.setItem(`invoicify_activities_org_${orgId}`, JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to save activity to localStorage:', err);
      }
      return updated;
    });
  }, []);

  const clearActivities = useCallback(() => {
    const orgId = getActiveOrgId() || 1;
    setActivities([]);
    try {
      localStorage.setItem(`invoicify_activities_org_${orgId}`, JSON.stringify([]));
    } catch (err) {
      console.error('Failed to clear activities:', err);
    }
  }, []);

  const resetActivitiesToDefault = useCallback(() => {
    const orgId = getActiveOrgId() || 1;
    const initial = getInitialActivities(orgId);
    setActivities(initial);
    try {
      localStorage.setItem(`invoicify_activities_org_${orgId}`, JSON.stringify(initial));
    } catch (err) {
      console.error('Failed to reset activities:', err);
    }
  }, []);

  const updateSettings = useCallback((newSettings) => {
    const orgId = getActiveOrgId() || 1;
    const storageKey = `invoicify_settings_org_${orgId}`;
    setSettings(prev => {
      const updated = {
        ...prev,
        ...newSettings,
        admin: { ...(prev?.admin || {}), ...(newSettings.admin || {}) },
        cashier: { ...(prev?.cashier || {}), ...(newSettings.cashier || {}) },
        stockManager: { ...(prev?.stockManager || {}), ...(newSettings.stockManager || {}) }
      };
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to save settings:', err);
      }
      return updated;
    });

    addActivity({
      action: 'UPDATE',
      module: 'Settings',
      details: `Saved system settings configuration for Organization #${orgId}`
    });
  }, [addActivity]);

  const resetSettings = useCallback(() => {
    const orgId = getActiveOrgId() || 1;
    const storageKey = `invoicify_settings_org_${orgId}`;
    const defaults = getDefaultSettings(orgId);
    setSettings(defaults);
    try {
      localStorage.setItem(storageKey, JSON.stringify(defaults));
    } catch (err) {
      console.error('Failed to reset settings:', err);
    }

    addActivity({
      action: 'UPDATE',
      module: 'Settings',
      details: `Restored factory defaults for Organization #${orgId}`
    });
  }, [addActivity]);

  // --- CRUD Operations with Auto-Activity Logging ---
  
  const addInvoice = useCallback(async (invoice) => {
    const orgId = getActiveOrgId();
    let newInvoice = await apiRequest('/invoices', 'POST', invoice);
    if (!newInvoice) {
      const fallbackId = invoice.invoice_id || invoice.id || `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
      const customerObj = customers.find(c => c.id === invoice.customerId || c.customer_id === invoice.customerId || c.name === invoice.customer);
      newInvoice = {
        id: fallbackId,
        invoice_id: fallbackId,
        customer: customerObj?.name || invoice.customer || 'Customer',
        customerId: invoice.customerId || customerObj?.id || null,
        date: invoice.invoice_date || invoice.date || new Date().toISOString().split('T')[0],
        dueDate: invoice.due_date || invoice.dueDate || new Date().toISOString().split('T')[0],
        status: invoice.status || 'draft',
        amount: invoice.amount || (invoice.items || []).reduce((sum, it) => sum + (Number(it.price || 0) * Number(it.quantity || 1)), 0),
        items: invoice.items || [],
        organizationId: parseInt(orgId || 1, 10),
        notes: invoice.notes,
        discount: invoice.discount || 0,
        tax: invoice.tax || 0,
        subTotal: invoice.subTotal || 0,
        paymentTerms: invoice.paymentTerms || 'Net 30',
        paymentMethod: invoice.paymentMethod || 'bank_transfer'
      };
    }
    setInvoices(prev => [newInvoice, ...prev]);
    addActivity({
      action: 'CREATE',
      module: 'Invoice',
      details: `Generated invoice #${newInvoice.id || newInvoice.invoice_id || 'NEW'} for ${newInvoice.customer || 'Customer'} (Rs. ${newInvoice.amount || 0})`
    });
    return newInvoice;
  }, [customers, addActivity]);

  const updateInvoice = useCallback(async (id, updatedInvoice) => {
    let returnedInvoice = await apiRequest(`/invoices/${id}`, 'PUT', updatedInvoice);
    if (!returnedInvoice) {
      const customerObj = customers.find(c => c.id === updatedInvoice.customerId || c.customer_id === updatedInvoice.customerId || c.name === updatedInvoice.customer);
      returnedInvoice = {
        ...updatedInvoice,
        id,
        customer: customerObj?.name || updatedInvoice.customer || 'Customer'
      };
    }
    setInvoices(prev => prev.map(inv => (inv.id === id || inv.invoice_id === id) ? { ...inv, ...returnedInvoice } : inv));
    addActivity({
      action: 'UPDATE',
      module: 'Invoice',
      details: `Updated invoice #${id} details (Status: ${returnedInvoice.status || 'Updated'})`
    });
    return returnedInvoice;
  }, [customers, addActivity]);

  const deleteInvoice = useCallback(async (id) => {
    if (await apiRequest(`/invoices/${id}`, 'DELETE')) {
      setInvoices(prev => prev.filter(inv => inv.id !== id));
      addActivity({
        action: 'DELETE',
        module: 'Invoice',
        details: `Deleted invoice record #${id}`
      });
    }
  }, [addActivity]);

  const deleteAllInvoices = useCallback(async () => {
    const orgId = getActiveOrgId();
    const query = orgId ? `?organizationId=${orgId}` : '';
    if (await apiRequest(`/invoices${query}`, 'DELETE')) {
      setInvoices([]);
      addActivity({
        action: 'DELETE',
        module: 'Invoice',
        details: 'Cleared all invoice records from system'
      });
    }
  }, [addActivity]);

  const addCustomer = useCallback(async (customer) => {
    let newCustomer = await apiRequest('/customers', 'POST', customer);
    if (!newCustomer) {
      newCustomer = {
        ...customer,
        id: customer.id || Date.now(),
        customer_id: customer.id || Date.now(),
        status: customer.status || 'active'
      };
    }
    setCustomers(prev => [...prev, newCustomer]);
    addActivity({
      action: 'CREATE',
      module: 'Customer',
      details: `Registered new client: ${newCustomer.name || customer.name}`
    });
    return newCustomer;
  }, [addActivity]);

  const updateCustomer = useCallback(async (id, updatedCustomer) => {
    const returnedCustomer = await apiRequest(`/customers/${id}`, 'PUT', updatedCustomer);
    const resolved = returnedCustomer || { ...updatedCustomer, id };
    setCustomers(prev => prev.map(cust => cust.id === id ? resolved : cust));
    addActivity({
      action: 'UPDATE',
      module: 'Customer',
      details: `Updated client account: ${resolved.name || updatedCustomer.name}`
    });
    return resolved;
  }, [addActivity]);

  const deleteCustomer = useCallback(async (id) => {
    if (await apiRequest(`/customers/${id}`, 'DELETE')) {
      setCustomers(prev => prev.filter(cust => cust.id !== id));
      addActivity({
        action: 'DELETE',
        module: 'Customer',
        details: `Removed client record #${id}`
      });
    }
  }, [addActivity]);
  
  const addProduct = useCallback(async (product) => {
    const newProduct = await apiRequest('/products', 'POST', product);
    if (newProduct) {
      setProducts(prev => [...prev, newProduct]);
      addActivity({
        action: 'CREATE',
        module: 'Product',
        details: `Added inventory product: ${newProduct.name || product.name} (Stock: ${newProduct.stock ?? product.stock})`
      });
    }
  }, [addActivity]);

  const updateProduct = useCallback(async (id, updatedProduct) => {
    const returnedProduct = await apiRequest(`/products/${id}`, 'PUT', updatedProduct);
    if (returnedProduct) {
      setProducts(prev => prev.map(p => p.id === id ? returnedProduct : p));
      addActivity({
        action: 'UPDATE',
        module: 'Product',
        details: `Updated stock/price for: ${returnedProduct.name || updatedProduct.name}`
      });
    }
  }, [addActivity]);

  const deleteProduct = useCallback(async (id) => {
    if (await apiRequest(`/products/${id}`, 'DELETE')) {
      setProducts(prev => prev.filter(p => p.id !== id));
      addActivity({
        action: 'DELETE',
        module: 'Product',
        details: `Deleted product #${id} from inventory catalog`
      });
    }
  }, [addActivity]);
  
  const addSupplier = useCallback(async (supplier) => {
    const newSupplier = await apiRequest('/suppliers', 'POST', supplier);
    if (newSupplier) {
      setSuppliers(prev => [...prev, newSupplier]);
      addActivity({
        action: 'CREATE',
        module: 'Supplier',
        details: `Enrolled supplier partner: ${newSupplier.name || supplier.name}`
      });
    }
  }, [addActivity]);

  const updateSupplier = useCallback(async (id, updatedSupplier) => {
    const returnedSupplier = await apiRequest(`/suppliers/${id}`, 'PUT', updatedSupplier);
    if (returnedSupplier) {
      setSuppliers(prev => prev.map(s => s.id === id ? returnedSupplier : s));
      addActivity({
        action: 'UPDATE',
        module: 'Supplier',
        details: `Updated vendor details: ${returnedSupplier.name || updatedSupplier.name}`
      });
    }
  }, [addActivity]);

  const deleteSupplier = useCallback(async (id) => {
    if (await apiRequest(`/suppliers/${id}`, 'DELETE')) {
      setSuppliers(prev => prev.filter(s => s.id !== id));
      addActivity({
        action: 'DELETE',
        module: 'Supplier',
        details: `Removed supplier record #${id}`
      });
    }
  }, [addActivity]);

  // --- Quotations Operations ---
  const addQuotation = useCallback((quotation) => {
    const orgId = getActiveOrgId() || 1;
    const newQuote = {
      ...quotation,
      id: quotation.id || `QT-${Date.now().toString().slice(-5)}`,
      status: quotation.status || 'pending',
      date: quotation.date || new Date().toISOString().split('T')[0],
      organizationId: parseInt(orgId, 10)
    };
    setQuotations(prev => {
      const updated = [newQuote, ...prev];
      try {
        localStorage.setItem(`invoicify_quotations_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    addActivity({
      action: 'CREATE',
      module: 'Quotation',
      details: `Created quotation #${newQuote.id} for ${newQuote.customer || 'Client'} (Rs. ${newQuote.amount || 0})`
    });
    return newQuote;
  }, [addActivity]);

  const updateQuotation = useCallback((id, updatedData) => {
    const orgId = getActiveOrgId() || 1;
    setQuotations(prev => {
      const updated = prev.map(q => q.id === id ? { ...q, ...updatedData } : q);
      try {
        localStorage.setItem(`invoicify_quotations_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    addActivity({
      action: 'UPDATE',
      module: 'Quotation',
      details: `Updated quotation #${id}`
    });
  }, [addActivity]);

  const deleteQuotation = useCallback((id) => {
    const orgId = getActiveOrgId() || 1;
    setQuotations(prev => {
      const updated = prev.filter(q => q.id !== id);
      try {
        localStorage.setItem(`invoicify_quotations_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    addActivity({
      action: 'DELETE',
      module: 'Quotation',
      details: `Removed quotation record #${id}`
    });
  }, [addActivity]);

  const convertQuotationToInvoice = useCallback(async (quotationId) => {
    const quote = quotations.find(q => q.id === quotationId);
    if (!quote) return null;

    const newInvoice = {
      customer: quote.customer,
      customerId: quote.customerId,
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      status: 'pending',
      items: (quote.items || []).map(it => ({
        item_name: it.item_name || it.name,
        quantity: Number(it.quantity) || 1,
        price: Number(it.price) || 0,
        tax: it.tax || 0
      })),
      amount: quote.amount
    };

    await addInvoice(newInvoice);

    // Update quote status
    updateQuotation(quotationId, { status: 'converted', convertedAt: new Date().toISOString() });

    // Deduct stock for inventory items
    if (quote.items && quote.items.length > 0) {
      quote.items.forEach(it => {
        const prod = products.find(p => p.name.toLowerCase() === (it.item_name || it.name || '').toLowerCase());
        if (prod) {
          updateProduct(prod.id, {
            ...prod,
            quantity: Math.max(0, (prod.quantity || 0) - (Number(it.quantity) || 1))
          });
        }
      });
    }

    addActivity({
      action: 'CREATE',
      module: 'Invoice',
      details: `Converted Quotation #${quotationId} to live Tax Invoice (Rs. ${quote.amount || 0})`
    });

    return true;
  }, [quotations, addInvoice, updateQuotation, products, updateProduct, addActivity]);

  // --- Purchase Orders Operations ---
  const addPurchaseOrder = useCallback((po) => {
    const orgId = getActiveOrgId() || 1;
    const newPo = {
      ...po,
      id: po.id || `PO-${Date.now().toString().slice(-5)}`,
      status: po.status || 'ordered',
      orderDate: po.orderDate || new Date().toISOString().split('T')[0],
      organizationId: parseInt(orgId, 10)
    };
    setPurchaseOrders(prev => {
      const updated = [newPo, ...prev];
      try {
        localStorage.setItem(`invoicify_po_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    addActivity({
      action: 'CREATE',
      module: 'Supplier',
      details: `Issued Purchase Order #${newPo.id} to ${newPo.supplier || 'Vendor'} (Rs. ${newPo.amount || 0})`
    });
    return newPo;
  }, [addActivity]);

  const updatePurchaseOrder = useCallback((id, updatedData) => {
    const orgId = getActiveOrgId() || 1;
    setPurchaseOrders(prev => {
      const updated = prev.map(p => p.id === id ? { ...p, ...updatedData } : p);
      try {
        localStorage.setItem(`invoicify_po_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  }, []);

  const deletePurchaseOrder = useCallback((id) => {
    const orgId = getActiveOrgId() || 1;
    setPurchaseOrders(prev => {
      const updated = prev.filter(p => p.id !== id);
      try {
        localStorage.setItem(`invoicify_po_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  }, []);

  const receivePurchaseOrder = useCallback((poId) => {
    const po = purchaseOrders.find(p => p.id === poId);
    if (!po) return;

    // Mark as received
    updatePurchaseOrder(poId, { status: 'received', receivedDate: new Date().toISOString().split('T')[0] });

    // Restock products in inventory
    if (po.items && po.items.length > 0) {
      po.items.forEach(it => {
        const prod = products.find(p => p.name.toLowerCase() === (it.name || it.item_name || '').toLowerCase() || p.id === it.productId);
        if (prod) {
          updateProduct(prod.id, {
            ...prod,
            quantity: (prod.quantity || 0) + (Number(it.quantity) || 0)
          });
        }
      });
    }

    addActivity({
      action: 'UPDATE',
      module: 'Inventory',
      details: `Received shipment for PO #${poId} from ${po.supplier}. Catalog stock replenished.`
    });
  }, [purchaseOrders, updatePurchaseOrder, products, updateProduct, addActivity]);

  // --- POS Receipts Operations ---
  const addReceipt = useCallback((newRec) => {
    const orgId = getActiveOrgId() || 1;
    const itemWithId = {
      ...newRec,
      id: newRec.id || `REC-${Date.now().toString().slice(-5)}`,
      timestamp: newRec.timestamp || new Date().toLocaleString('en-IN'),
      organizationId: parseInt(orgId, 10)
    };
    setReceipts(prev => {
      const updated = [itemWithId, ...prev];
      try {
        localStorage.setItem(`invoicify_receipts_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    return itemWithId;
  }, []);

  const updateReceipt = useCallback((id, updatedData) => {
    const orgId = getActiveOrgId() || 1;
    setReceipts(prev => {
      const updated = prev.map(r => r.id === id ? { ...r, ...updatedData, modifiedAt: new Date().toISOString() } : r);
      try {
        localStorage.setItem(`invoicify_receipts_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    addActivity({
      action: 'UPDATE',
      module: 'Invoice',
      details: `Updated details for POS Receipt #${id}`
    });
  }, [addActivity]);

  const deleteReceipt = useCallback((id) => {
    const orgId = getActiveOrgId() || 1;
    setReceipts(prev => {
      const updated = prev.filter(r => r.id !== id);
      try {
        localStorage.setItem(`invoicify_receipts_org_${orgId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    addActivity({
      action: 'DELETE',
      module: 'Invoice',
      details: `Deleted POS Receipt #${id}`
    });
  }, [addActivity]);

  // --- POS Terminal Fast Checkout ---
  const checkoutPosSale = useCallback(async ({ customer, phone, paymentMethod, items, subtotal, discount, tax, total, cashTendered, changeDue }) => {
    const orgId = getActiveOrgId() || 1;
    const invoiceId = `POS-${Date.now().toString().slice(-6)}`;
    const invoiceData = {
      id: invoiceId,
      customer: customer || 'Retail Walk-in Customer',
      phone: phone || '',
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date().toISOString().split('T')[0],
      status: 'paid',
      paymentMethod: paymentMethod || 'cash',
      items: items.map(item => ({
        item_name: item.name,
        quantity: item.cartQty,
        price: item.price,
        tax: item.taxRate || 0
      })),
      amount: total,
      cashTendered: cashTendered ? Number(cashTendered) : total,
      changeDue: changeDue ? Number(changeDue) : 0
    };

    await addInvoice(invoiceData);

    // Save into dedicated POS receipts history
    const receiptData = {
      id: invoiceId,
      date: new Date().toISOString().split('T')[0],
      timestamp: new Date().toLocaleString('en-IN'),
      customer: customer || 'Retail Walk-in Customer',
      phone: phone || '',
      cashier: getActiveUser()?.name || 'Cashier',
      paymentMethod: paymentMethod || 'cash',
      items: items.map(item => ({
        id: item.id,
        name: item.name,
        cartQty: item.cartQty,
        price: item.price,
        total: item.price * item.cartQty
      })),
      subtotal: subtotal || total,
      discount: discount || 0,
      total: total,
      cashTendered: cashTendered ? Number(cashTendered) : total,
      changeDue: changeDue ? Number(changeDue) : 0,
      notes: 'Counter POS checkout sale',
      status: 'completed',
      organizationId: parseInt(orgId, 10)
    };
    addReceipt(receiptData);

    // Deduct stock immediately
    items.forEach(item => {
      const prod = products.find(p => p.id === item.id);
      if (prod) {
        updateProduct(prod.id, {
          ...prod,
          quantity: Math.max(0, (prod.quantity || 0) - item.cartQty)
        });
      }
    });

    addActivity({
      action: 'CREATE',
      module: 'Invoice',
      details: `POS Terminal: Completed sale #${invoiceId} via ${(paymentMethod || 'Cash').toUpperCase()} (Rs. ${Number(total || 0).toFixed(2)})`
    });

    return { ...invoiceData, ...receiptData };
  }, [addInvoice, addReceipt, products, updateProduct, addActivity]);

  const value = {
    invoices,
    customers,
    products,
    suppliers,
    activities,
    quotations,
    purchaseOrders,
    receipts,
    loading,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    deleteAllInvoices,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addProduct,
    updateProduct,
    deleteProduct,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addQuotation,
    updateQuotation,
    deleteQuotation,
    convertQuotationToInvoice,
    addPurchaseOrder,
    updatePurchaseOrder,
    deletePurchaseOrder,
    receivePurchaseOrder,
    checkoutPosSale,
    addReceipt,
    updateReceipt,
    deleteReceipt,
    settings,
    updateSettings,
    resetSettings,
    addActivity,
    clearActivities,
    resetActivitiesToDefault,
    refetchData: fetchData
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};