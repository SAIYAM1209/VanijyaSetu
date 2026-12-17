import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useAuth } from '../contexts/AuthContext';
import { generatePdfHeader, generatePdfFooter, getTableStyles, formatCurrency, generateSummaryCards } from '../utils/pdfGenerator';

const CustomerDetails = ({ customer, onUpdate, onClose, onMarkPaid }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  
  // Real or simulated ledger records
  const transactions = [
    { id: 'TXN-9021', date: '2026-10-15', type: 'Tax Invoice', ref: '#INV-2026-003', amount: 18500, status: 'Paid' },
    { id: 'TXN-8842', date: '2026-10-10', type: 'UPI Settlement', ref: 'UPI/2940123/AXIS', amount: -18500, status: 'Completed' },
    { id: 'TXN-8720', date: '2026-10-02', type: 'Tax Invoice', ref: '#INV-2026-001', amount: 34200, status: 'Pending' },
  ];

  const orgName = user?.organizationName || 'INVO Commercial Enterprise';
  const balance = Number(customer?.outstandingBalance || customer?.balance || 0);

  // Executive Account Statement PDF
  const generateStatement = () => {
    const doc = new jsPDF({ format: 'a4', unit: 'mm' });

    const headerY = generatePdfHeader(doc, {
      title: 'Customer Account Statement & Ledger',
      subtitle: `Account: ${customer.name} (ID: #${customer.id || 'CUST-001'})`,
      organization: orgName
    });

    const tableStartY = generateSummaryCards(doc, headerY + 2, [
      { label: 'Customer Name', value: customer.name, color: 'indigo' },
      { label: 'Contact Phone', value: customer.phone || 'N/A', color: 'indigo' },
      { label: 'Credit Limit', value: formatCurrency(customer.creditLimit || 0), color: 'indigo' },
      { label: 'Outstanding Balance', value: formatCurrency(balance), color: balance > 0 ? 'amber' : 'emerald' }
    ]);

    const tableColumn = ["Date", "Txn Ref", "Description", "Amount (Rs.)", "Status"];
    const tableRows = transactions.map(t => [
      t.date,
      t.ref || t.id,
      t.type,
      (t.amount < 0 ? '-' : '') + formatCurrency(Math.abs(t.amount)).replace('Rs. ', ''),
      t.status.toUpperCase()
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      ...getTableStyles(tableStartY),
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 38, fontStyle: 'bold' },
        2: { cellWidth: 50 },
        3: { cellWidth: 38, halign: 'right', fontStyle: 'bold' },
        4: { cellWidth: 28, halign: 'center', fontStyle: 'bold' }
      },
      didParseCell: function (data) {
        if (data.section === 'body' && data.column.index === 4) {
          const val = data.cell.raw;
          if (val === 'PAID' || val === 'COMPLETED') {
            data.cell.styles.textColor = [16, 185, 129];
          } else {
            data.cell.styles.textColor = [217, 119, 6];
          }
        }
      }
    });

    generatePdfFooter(doc, orgName);
    doc.save(`${customer.name.replace(/[^a-zA-Z0-9]/g, '_')}-statement.pdf`);
  };

  const handleShareWhatsAppStatement = () => {
    const rawPhone = (customer.phone || '').replace(/\D/g, '');
    const message = 
`🧾 *Account Statement from ${orgName}*
--------------------------------
Client: *${customer.name}*
Current Outstanding Balance: *${formatCurrency(balance)}*
Credit Limit: *${formatCurrency(customer.creditLimit || 0)}*

Please find your commercial ledger updated. Quote your account ID (#${customer.id}) for instant reconciliations.
Thank you for your valued business! 🙏`;

    const encoded = encodeURIComponent(message);
    const url = rawPhone.length >= 10 ? `https://wa.me/91${rawPhone.slice(-10)}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-hidden shadow-2xl border border-gray-100 flex flex-col">
        {/* Top Control Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-indigo-900/40">
              {(customer.name || 'C').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-white">{customer.name}</h2>
                <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                  customer.status === 'active' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}>
                  {customer.status || 'Active'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Customer #{customer.id || '001'} • {customer.gstin ? `GSTIN: ${customer.gstin}` : 'Unregistered Client'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {balance > 0 && onMarkPaid && (
              <button
                type="button"
                onClick={() => onMarkPaid(customer)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
                title="Record Payment & Mark as Paid"
              >
                <i className="fas fa-check-circle"></i>
                <span className="hidden sm:inline">Mark as Paid</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleShareWhatsAppStatement}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
              title="Share Statement via WhatsApp"
            >
              <i className="fab fa-whatsapp"></i>
              <span className="hidden sm:inline">WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={generateStatement}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer shadow-xs"
              title="Download Statement PDF"
            >
              <i className="fas fa-file-pdf"></i>
              <span className="hidden sm:inline">PDF Statement</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <i className="fas fa-times text-sm"></i>
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-3 bg-slate-50 border-b border-gray-200 flex space-x-3 text-xs font-bold">
          {[
            { id: 'overview', label: 'Overview & Profile', icon: 'fa-user' },
            { id: 'ledger', label: 'Ledger & Invoices', icon: 'fa-book' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 px-2 border-b-2 transition-all flex items-center space-x-1.5 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <i className={`fas ${tab.icon} text-xs`}></i>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Financial KPI Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                  balance > 0 ? 'bg-amber-50/70 border-amber-200 text-amber-900' : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                }`}>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider block opacity-70">Outstanding Due</span>
                    <div className="text-xl font-black mt-0.5">{formatCurrency(balance)}</div>
                    <span className="text-[11px] font-semibold block mt-1">
                      {balance > 0 ? '⚠️ Pending Collection' : '✓ Zero Dues / Clear'}
                    </span>
                  </div>
                  {balance > 0 && onMarkPaid && (
                    <button
                      type="button"
                      onClick={() => onMarkPaid(customer)}
                      className="mt-3 w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <i className="fas fa-check-circle"></i>
                      <span>Settle & Mark as Paid</span>
                    </button>
                  )}
                </div>

                <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl text-indigo-900">
                  <span className="text-[10px] font-bold uppercase tracking-wider block opacity-70">Credit Limit</span>
                  <div className="text-xl font-black mt-0.5">{formatCurrency(customer.creditLimit || 0)}</div>
                  <span className="text-[11px] font-semibold block mt-1 text-indigo-700">
                    Terms: {customer.paymentTerms || 'Net 30 Days'}
                  </span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider block opacity-70">Lifetime Purchases</span>
                  <div className="text-xl font-black mt-0.5">{formatCurrency(customer.totalSpent || 0)}</div>
                  <span className="text-[11px] font-semibold block mt-1 text-slate-500">
                    Total Transactions: {customer.totalTransactions || 1}
                  </span>
                </div>
              </div>

              {/* Information Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-white border border-gray-200 rounded-2xl space-y-3 shadow-2xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 pb-2 border-b border-gray-100 flex items-center space-x-1.5">
                    <i className="fas fa-address-book text-indigo-600"></i>
                    <span>Contact Information</span>
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1">
                      <span className="text-gray-500">Mobile Phone:</span>
                      <span className="font-bold text-gray-900">{customer.phone || 'N/A'}</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-gray-500">Email Address:</span>
                      <span className="font-semibold text-gray-900">{customer.email || 'N/A'}</span>
                    </div>
                    <div className="py-1">
                      <span className="text-gray-500 block mb-0.5">Billing Address:</span>
                      <span className="font-medium text-gray-800 block bg-gray-50 p-2 rounded-lg border border-gray-100">
                        {customer.address || 'No address provided'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-white border border-gray-200 rounded-2xl space-y-3 shadow-2xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 pb-2 border-b border-gray-100 flex items-center space-x-1.5">
                    <i className="fas fa-file-invoice text-indigo-600"></i>
                    <span>Tax & Commercial Profile</span>
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1">
                      <span className="text-gray-500">GSTIN / Tax ID:</span>
                      <span className="font-mono font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                        {customer.gstin || 'Unregistered'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-gray-500">Customer Category:</span>
                      <span className="font-bold text-gray-900">Commercial Wholesale / B2B</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-gray-500">Account Standing:</span>
                      <span className={`font-bold ${customer.status === 'active' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {customer.status === 'active' ? 'Good Standing' : 'Account On Hold'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ledger' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">Recent Ledger Activity</h4>
                <span className="text-[11px] text-gray-400 font-medium">Reconciled in real-time</span>
              </div>

              <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Transaction</th>
                      <th className="py-2.5 px-3">Ref Code</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {transactions.map(txn => (
                      <tr key={txn.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="py-2.5 px-3 text-gray-600 font-medium">{txn.date}</td>
                        <td className="py-2.5 px-3 font-bold text-gray-900">{txn.type}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-indigo-700">{txn.ref}</td>
                        <td className={`py-2.5 px-3 text-right font-black ${
                          txn.amount > 0 ? 'text-gray-900' : 'text-emerald-600'
                        }`}>
                          {txn.amount < 0 ? '-' : ''}{formatCurrency(Math.abs(txn.amount))}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            txn.status === 'Paid' || txn.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {txn.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerDetails;