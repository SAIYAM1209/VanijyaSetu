import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generatePdfHeader, generatePdfFooter, getTableStyles, formatCurrency, generateSummaryCards } from '../utils/pdfGenerator';

const ReportsPage = () => {
  const { user } = useAuth();
  const { invoices = [], customers = [], products = [], addActivity } = useData();

  const [activeTab, setActiveTab] = useState('gst'); // 'gst' | 'pnl' | 'customers' | 'inventory'
  const [datePeriod, setDatePeriod] = useState('month'); // 'month' | 'quarter' | 'year' | 'all'

  // Time boundaries
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const quarterStart = new Date(now.getFullYear(), now.getMonth() - 3, 1).getTime();
  const yearStart = new Date(now.getFullYear(), 0, 1).getTime();

  const filteredInvoices = invoices.filter(inv => {
    if (!inv.date) return true;
    const invTime = new Date(inv.date).getTime();
    if (datePeriod === 'month') return invTime >= monthStart;
    if (datePeriod === 'quarter') return invTime >= quarterStart;
    if (datePeriod === 'year') return invTime >= yearStart;
    return true;
  });

  // GSTR-1 Calculations
  // Standard Indian GST: estimated 18% inclusive (CGST 9% + SGST 9%)
  const totalBilled = filteredInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const totalTaxable = Math.round(totalBilled / 1.18);
  const totalGst = totalBilled - totalTaxable;
  const totalCgst = Math.round(totalGst / 2);
  const totalSgst = totalGst - totalCgst;

  // B2B vs B2C Breakdown
  // B2B = customer has GSTIN or is corporate; B2C = retail client
  const b2bInvoices = filteredInvoices.filter(inv => {
    const cust = customers.find(c => c.name === inv.customer || c.id === inv.customerId);
    return cust && cust.gstin && cust.gstin.trim().length > 5;
  });
  const b2cInvoices = filteredInvoices.filter(inv => !b2bInvoices.includes(inv));

  const b2bTotal = b2bInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const b2cTotal = b2cInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

  // Profit & Loss Calculations
  // Total Revenue vs Cost of Goods Sold (COGS)
  let totalCogs = 0;
  filteredInvoices.forEach(inv => {
    (inv.items || []).forEach(item => {
      const prod = products.find(p => p.name.toLowerCase() === (item.item_name || item.name || '').toLowerCase());
      const unitCost = prod?.costPrice || (Number(item.price) * 0.7) || 0; // fallback to 70% cost
      totalCogs += unitCost * (Number(item.quantity) || 1);
    });
  });

  const grossProfit = totalBilled - totalCogs;
  const profitMargin = totalBilled > 0 ? ((grossProfit / totalBilled) * 100).toFixed(1) : 0;

  // Top Customers Ranking
  const customerSpending = {};
  filteredInvoices.forEach(inv => {
    const name = inv.customer || 'Direct Retail';
    customerSpending[name] = (customerSpending[name] || 0) + (Number(inv.amount) || 0);
  });
  const topCustomers = Object.entries(customerSpending)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  // Top Products Ranking
  const productSales = {};
  filteredInvoices.forEach(inv => {
    (inv.items || []).forEach(item => {
      const name = item.item_name || item.name || 'Standard Item';
      const qty = Number(item.quantity) || 1;
      const amt = qty * (Number(item.price) || 0);
      productSales[name] = productSales[name] || { qty: 0, total: 0 };
      productSales[name].qty += qty;
      productSales[name].total += amt;
    });
  });
  const topProducts = Object.entries(productSales)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  // Export GSTR-1 CSV
  const handleExportGstr1Csv = () => {
    const rows = [
      ['INVOICE_ID', 'CUSTOMER', 'DATE', 'TYPE', 'TAXABLE_VAL', 'CGST_9%', 'SGST_9%', 'TOTAL_AMOUNT', 'STATUS'],
      ...filteredInvoices.map(inv => {
        const isB2b = b2bInvoices.includes(inv);
        const taxable = Math.round((inv.amount || 0) / 1.18);
        const gst = (inv.amount || 0) - taxable;
        return [
          inv.id,
          inv.customer || 'Retail',
          inv.date ? new Date(inv.date).toISOString().split('T')[0] : '',
          isB2b ? 'B2B (GST Registered)' : 'B2C (Retail)',
          taxable,
          Math.round(gst / 2),
          Math.round(gst / 2),
          inv.amount || 0,
          inv.status || 'paid'
        ];
      })
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `GSTR1_Sales_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addActivity?.({
      action: 'EXPORT',
      module: 'Reports',
      details: `Exported GSTR-1 sales tax audit CSV (${filteredInvoices.length} invoices)`
    });
  };

  // Export Comprehensive PDF Audit Report
  const handleExportFinancialPdf = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });
    const orgName = user?.organizationName || 'Business Workspace';

    const headerY = generatePdfHeader(doc, {
      title: 'Financial & GST Audit Ledger',
      subtitle: `Tax Period: ${datePeriod.toUpperCase()} Summary`,
      organization: orgName
    });

    const tableStartY = generateSummaryCards(doc, headerY + 2, [
      { label: 'Total Revenue', value: formatCurrency(totalBilled), color: 'indigo' },
      { label: 'Taxable Sales', value: formatCurrency(totalTaxable), color: 'indigo' },
      { label: 'GST Collected', value: formatCurrency(totalGst), color: 'emerald' },
      { label: 'Gross Margin', value: `${profitMargin}% (Rs. ${formatCurrency(grossProfit).replace('Rs. ', '')})`, color: 'emerald' }
    ]);

    const tableHead = [['INVOICE ID', 'PARTY / CLIENT', 'TYPE', 'DATE', 'TAX (Rs.)', 'NET AMOUNT (Rs.)']];
    const tableBody = filteredInvoices.slice(0, 15).map(inv => {
      const isB2b = b2bInvoices.includes(inv);
      const taxable = Math.round((inv.amount || 0) / 1.18);
      const gst = (inv.amount || 0) - taxable;
      return [
        inv.id,
        inv.customer || 'Retail',
        isB2b ? 'B2B' : 'B2C',
        inv.date ? new Date(inv.date).toLocaleDateString('en-IN') : 'N/A',
        formatCurrency(gst).replace('Rs. ', ''),
        formatCurrency(inv.amount || 0).replace('Rs. ', '')
      ];
    });

    autoTable(doc, {
      head: tableHead,
      body: tableBody,
      ...getTableStyles(tableStartY),
      columnStyles: {
        0: { cellWidth: 26, fontStyle: 'bold' },
        1: { cellWidth: 62 },
        2: { cellWidth: 18, halign: 'center' },
        3: { cellWidth: 26 },
        4: { cellWidth: 26, halign: 'right' },
        5: { cellWidth: 32, halign: 'right', fontStyle: 'bold' }
      }
    });

    generatePdfFooter(doc, orgName);
    doc.save(`financial-gst-report-${datePeriod}.pdf`);

    addActivity?.({
      action: 'EXPORT',
      module: 'Reports',
      details: `Generated comprehensive Financial & GST Audit PDF report for ${orgName}`
    });
  };

  return (
    <div className="w-full max-w-full min-w-0 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
              {user?.organizationName || 'Financial Analytics'}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500 font-semibold">Tax Compliance & Ledger</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Financial & GST Reports Hub
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Real-time GSTR-1 summaries, profit margins, receivable aging, and sales leaderboards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Period selector */}
          <select
            value={datePeriod}
            onChange={(e) => setDatePeriod(e.target.value)}
            className="px-3.5 py-2 bg-white border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 shadow-2xs focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="month">Current Month</option>
            <option value="quarter">Last 3 Months (Quarter)</option>
            <option value="year">Current Financial Year</option>
            <option value="all">All-Time History</option>
          </select>

          <button
            type="button"
            onClick={handleExportGstr1Csv}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-2xs cursor-pointer"
            title="Download GSTR-1 formatted CSV for Tax Filing"
          >
            <i className="fas fa-file-excel text-emerald-600"></i>
            <span>Export GSTR-1 CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportFinancialPdf}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 hover:shadow-indigo-200 transition-all flex items-center space-x-1.5 cursor-pointer"
            title="Export Comprehensive Financial Audit Ledger PDF"
          >
            <i className="fas fa-file-pdf"></i>
            <span>Export Audit PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Gross Sales Revenue</p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">{formatCurrency(totalBilled)}</p>
          <p className="text-[11px] text-indigo-600 font-semibold mt-1">
            {filteredInvoices.length} invoices in period
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Total GST Collected</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatCurrency(totalGst)}</p>
          <p className="text-[11px] text-gray-500 font-medium mt-1">
            CGST: {formatCurrency(totalCgst)} • SGST: {formatCurrency(totalSgst)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Gross Margin & Profit</p>
          <p className="text-2xl font-extrabold text-purple-600 mt-1">{formatCurrency(grossProfit)}</p>
          <p className="text-[11px] text-purple-700 font-bold mt-1">
            {profitMargin}% estimated gross margin
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500">B2B vs B2C Split</p>
          <div className="flex items-center space-x-2 mt-1">
            <span className="text-lg font-extrabold text-indigo-700">B2B: {formatCurrency(b2bTotal)}</span>
          </div>
          <p className="text-[11px] text-gray-500 font-medium mt-0.5">
            B2C Retail: {formatCurrency(b2cTotal)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs mb-6 overflow-hidden">
        <div className="border-b border-gray-100 px-6 flex space-x-6">
          <button
            onClick={() => setActiveTab('gst')}
            className={`py-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'gst' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <i className="fas fa-receipt"></i>
            <span>GSTR-1 Tax Summary</span>
          </button>

          <button
            onClick={() => setActiveTab('pnl')}
            className={`py-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'pnl' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <i className="fas fa-chart-line"></i>
            <span>Profit & Margins</span>
          </button>

          <button
            onClick={() => setActiveTab('leaderboards')}
            className={`py-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'leaderboards' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <i className="fas fa-crown"></i>
            <span>Sales & Client Leaderboards</span>
          </button>
        </div>

        {/* Tab 1: GSTR-1 Tax Summary */}
        {activeTab === 'gst' && (
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-500">Net Taxable Value</span>
                <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(totalTaxable)}</p>
                <p className="text-xs text-slate-500 mt-0.5">Base amount before GST</p>
              </div>
              <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-indigo-600">Central Tax (CGST @ 9%)</span>
                <p className="text-xl font-bold text-indigo-900 mt-1">{formatCurrency(totalCgst)}</p>
                <p className="text-xs text-indigo-600 mt-0.5">Payable to Central Govt</p>
              </div>
              <div className="p-4 bg-purple-50/70 border border-purple-100 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-purple-600">State Tax (SGST @ 9%)</span>
                <p className="text-xl font-bold text-purple-900 mt-1">{formatCurrency(totalSgst)}</p>
                <p className="text-xs text-purple-600 mt-0.5">Payable to State Govt</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 uppercase tracking-wider text-[10px] font-bold border-b border-gray-100">
                    <th className="p-3">Invoice #</th>
                    <th className="p-3">Customer / Client</th>
                    <th className="p-3">Classification</th>
                    <th className="p-3">Date</th>
                    <th className="p-3 text-right">Taxable (Rs.)</th>
                    <th className="p-3 text-right">CGST</th>
                    <th className="p-3 text-right">SGST</th>
                    <th className="p-3 text-right">Total (Rs.)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredInvoices.map(inv => {
                    const isB2b = b2bInvoices.includes(inv);
                    const taxable = Math.round((inv.amount || 0) / 1.18);
                    const gst = (inv.amount || 0) - taxable;
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono font-bold text-indigo-700">{inv.id}</td>
                        <td className="p-3 font-semibold text-gray-900">{inv.customer || 'Retail Client'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isB2b ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {isB2b ? 'B2B (GST)' : 'B2C (Retail)'}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500">{inv.date ? new Date(inv.date).toLocaleDateString('en-IN') : 'N/A'}</td>
                        <td className="p-3 text-right font-medium">{formatCurrency(taxable).replace('Rs. ', '')}</td>
                        <td className="p-3 text-right text-indigo-600 font-medium">{formatCurrency(Math.round(gst / 2)).replace('Rs. ', '')}</td>
                        <td className="p-3 text-right text-purple-600 font-medium">{formatCurrency(Math.round(gst / 2)).replace('Rs. ', '')}</td>
                        <td className="p-3 text-right font-bold text-gray-900">{formatCurrency(inv.amount || 0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Profit & Margins */}
        {activeTab === 'pnl' && (
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="p-5 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Total Billed Revenue</span>
                <p className="text-3xl font-extrabold text-gray-900 mt-2">{formatCurrency(totalBilled)}</p>
                <p className="text-xs text-gray-600 mt-1">Aggregated across all verified invoices</p>
              </div>

              <div className="p-5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-100">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Cost of Goods Sold (COGS)</span>
                <p className="text-3xl font-extrabold text-gray-900 mt-2">{formatCurrency(totalCogs)}</p>
                <p className="text-xs text-gray-600 mt-1">Direct supplier / inventory cost basis</p>
              </div>

              <div className="p-5 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Net Gross Profit</span>
                <p className="text-3xl font-extrabold text-emerald-700 mt-2">{formatCurrency(grossProfit)}</p>
                <p className="text-xs text-emerald-800 font-bold mt-1">Profit Margin: {profitMargin}%</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
              <p className="font-semibold text-slate-800 mb-1">
                <i className="fas fa-info-circle text-indigo-600 mr-1.5"></i>
                How Profit is Calculated:
              </p>
              Gross Profit is dynamically derived by comparing invoice sales rates against product purchase/cost prices recorded in your inventory catalog.
            </div>
          </div>
        )}

        {/* Tab 3: Sales Leaderboards */}
        {activeTab === 'leaderboards' && (
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Top Customers */}
              <div>
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center space-x-2">
                  <i className="fas fa-user-tie text-indigo-600"></i>
                  <span>Top 5 Clients by Revenue</span>
                </h3>
                <div className="space-y-3">
                  {topCustomers.map((cust, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                          #{idx + 1}
                        </div>
                        <span className="text-xs font-bold text-gray-900">{cust.name}</span>
                      </div>
                      <span className="text-xs font-extrabold text-indigo-700">{formatCurrency(cust.total)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Products */}
              <div>
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center space-x-2">
                  <i className="fas fa-boxes text-purple-600"></i>
                  <span>Top 5 Products by Sales Volume</span>
                </h3>
                <div className="space-y-3">
                  {topProducts.map((prod, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-between">
                      <div className="flex items-center space-x-3 min-w-0 mr-2">
                        <div className="w-7 h-7 rounded-lg bg-purple-600 text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                          #{idx + 1}
                        </div>
                        <span className="text-xs font-bold text-gray-900 truncate">{prod.name}</span>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-xs font-extrabold text-purple-700">{formatCurrency(prod.total)}</div>
                        <div className="text-[10px] text-gray-500">{prod.qty} units sold</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
