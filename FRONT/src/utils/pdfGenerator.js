import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { generateOfflineQrDataUrl } from './qrCodeGenerator';

// ============================================================================
// PDF THEME PALETTE (Executive Indigo & Slate Design System)
// ============================================================================
export const PDF_THEME = {
  primary: [67, 56, 202],        // Indigo 700 (#4338CA)
  primaryDark: [49, 46, 129],    // Indigo 900 (#312E81)
  primaryLight: [238, 242, 255], // Indigo 50 (#EEF2FF)
  primaryBorder: [199, 210, 254],// Indigo 200 (#C7D2FE)
  
  slateDark: [15, 23, 42],       // Slate 900 (#0F172A)
  slateText: [51, 65, 85],       // Slate 700 (#334155)
  slateMuted: [100, 116, 139],   // Slate 500 (#64748B)
  slateBorder: [226, 232, 240],  // Slate 200 (#E2E8F0)
  slateLight: [248, 250, 252],   // Slate 50 (#F8FAFC)
  
  success: [16, 185, 129],       // Emerald 500 (#10B981)
  successBg: [209, 250, 229],    // Emerald 100 (#D1FAE5)
  successText: [6, 95, 70],      // Emerald 800 (#065F46)
  
  warning: [217, 119, 6],        // Amber 600 (#D97706)
  warningBg: [254, 243, 199],    // Amber 100 (#FEF3C7)
  warningText: [146, 64, 14],    // Amber 800 (#92400E)
  
  danger: [220, 38, 38],         // Red 600 (#DC2626)
  dangerBg: [254, 226, 226],     // Red 100 (#FEE2E2)
  dangerText: [153, 27, 27],     // Red 800 (#991B1B)
  
  white: [255, 255, 255]
};

// ============================================================================
// CURRENCY FORMATTER (Universal ASCII 'Rs.' - Zero font corruption)
// ============================================================================
export const formatCurrency = (amount) => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    amount = 0;
  }
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `Rs. ${formatted}`;
};

// ============================================================================
// STANDARD REPORT HEADER (Used by All Section Reports)
// ============================================================================
export const generatePdfHeader = (doc, titleOrConfig, subtitleParam, orgNameParam) => {
  let title = 'Report';
  let subtitle = '';
  let orgName = '';

  if (typeof titleOrConfig === 'object' && titleOrConfig !== null) {
    title = titleOrConfig.title || 'Report';
    subtitle = titleOrConfig.subtitle || '';
    orgName = titleOrConfig.organization || titleOrConfig.organizationName || '';
  } else {
    title = titleOrConfig || 'Report';
    subtitle = subtitleParam || '';
    orgName = orgNameParam || '';
  }

  const pageWidth = doc.internal.pageSize.getWidth();

  // Top primary accent bar
  doc.setFillColor(...PDF_THEME.primary);
  doc.rect(0, 0, pageWidth, 5, 'F');

  // Brand Name (Left)
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primaryDark);
  doc.text('VANIJYA SETU', 14, 15);

  // App Tagline / Organization Badge (Left)
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  const orgDisplay = orgName ? `Organization: ${orgName}` : 'Cloud Business & Billing Platform';
  doc.text(orgDisplay, 14, 20);

  // Document Title (Right)
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text(title.toUpperCase(), pageWidth - 14, 15, { align: 'right' });

  // Date and Subtitle (Right)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  const dateStr = `Generated: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`;
  const rightSub = subtitle ? `${subtitle} • ${dateStr}` : dateStr;
  doc.text(rightSub, pageWidth - 14, 20, { align: 'right' });

  // Elegant divider line
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.3);
  doc.line(14, 24, pageWidth - 14, 24);

  return 28;
};

// ============================================================================
// STANDARD REPORT FOOTER (With Dynamic Page Count)
// ============================================================================
export const generatePdfFooter = (doc, orgName) => {
  const pageCount = doc.internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    // Subtle divider
    doc.setDrawColor(...PDF_THEME.slateBorder);
    doc.setLineWidth(0.2);
    doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);

    // Footer text
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...PDF_THEME.slateMuted);

    const leftNote = orgName 
      ? `${orgName} • VanijyaSetu Platform` 
      : 'VanijyaSetu • Confidential & Business Proprietary';
    doc.text(leftNote, 14, pageHeight - 9);

    const centerPage = `Page ${i} of ${pageCount}`;
    doc.setFont('helvetica', 'bold');
    doc.text(centerPage, pageWidth / 2, pageHeight - 9, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.text('Computer Generated Report', pageWidth - 14, pageHeight - 9, { align: 'right' });
  }
};

// ============================================================================
// STANDARD TABLE STYLING FOR autoTable
// ============================================================================
export const getTableStyles = (startY = 45, customOptions = {}) => {
  return {
    startY: startY,
    margin: { left: 14, right: 14 },
    theme: 'plain',
    headStyles: {
      fillColor: PDF_THEME.primary,
      textColor: PDF_THEME.white,
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 3.5,
      halign: 'left',
      valign: 'middle'
    },
    bodyStyles: {
      textColor: PDF_THEME.slateDark,
      fontSize: 8,
      cellPadding: 3,
      lineColor: PDF_THEME.slateBorder,
      lineWidth: 0.1,
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: PDF_THEME.slateLight
    },
    ...customOptions
  };
};

// ============================================================================
// REPORT KPI SUMMARY CARDS GENERATOR
// ============================================================================
export const generateSummaryCards = (doc, startY, cards = []) => {
  if (!cards || cards.length === 0) return startY;
  
  const pageWidth = doc.internal.pageSize.getWidth();
  const availableWidth = pageWidth - 28; // 14mm margins on each side
  const count = cards.length;
  const gap = 3;
  const cardWidth = (availableWidth - (gap * (count - 1))) / count;
  const cardHeight = 15;

  cards.forEach((card, idx) => {
    const cardX = 14 + (idx * (cardWidth + gap));
    
    // Background card container
    doc.setFillColor(...PDF_THEME.slateLight);
    doc.setDrawColor(...PDF_THEME.slateBorder);
    doc.setLineWidth(0.2);
    doc.roundedRect(cardX, startY, cardWidth, cardHeight, 1.5, 1.5, 'FD');

    // Colored accent left border
    const accentColor = card.color === 'emerald' ? PDF_THEME.success :
                       card.color === 'amber' ? PDF_THEME.warning :
                       card.color === 'rose' ? PDF_THEME.danger :
                       PDF_THEME.primary;
    doc.setFillColor(...accentColor);
    doc.roundedRect(cardX, startY, 1.8, cardHeight, 1, 1, 'F');

    // Label
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_THEME.slateMuted);
    doc.text((card.label || '').toUpperCase(), cardX + 4.5, startY + 5);

    // Value (auto-scaled so long text never bleeds or gets cut off)
    const rawVal = String(card.value || '0');
    const maxValW = cardWidth - 6;
    let fontSize = 11;
    doc.setFontSize(fontSize);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_THEME.slateDark);

    while (doc.getTextWidth(rawVal) > maxValW && fontSize > 7) {
      fontSize -= 0.5;
      doc.setFontSize(fontSize);
    }

    let displayVal = rawVal;
    if (doc.getTextWidth(displayVal) > maxValW) {
      while (doc.getTextWidth(displayVal + '...') > maxValW && displayVal.length > 0) {
        displayVal = displayVal.slice(0, -1);
      }
      displayVal += '...';
    }
    doc.text(displayVal, cardX + 4.5, startY + 11.5);
  });

  return startY + cardHeight + 6;
};

// ============================================================================
// COMPREHENSIVE GST TAX INVOICE GENERATOR (High-End Professional Template)
// ============================================================================
export const generateInvoicePdf = (invoice, options = {}) => {
  const { user = null, customers = [], organization = null } = options;
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 14;

  // Resolve Customer Details
  const customerObj = customers.find(c => 
    c.name === invoice.customer || 
    c.id === invoice.customerId || 
    c.customer_id === invoice.customerId
  ) || {};

  const customerName = invoice.customer || customerObj.name || 'Valued Customer';
  const customerPhone = customerObj.phone || 'N/A';
  const customerEmail = customerObj.email || 'N/A';
  const customerAddress = customerObj.address || 'Commercial Market Area';

  // Resolve Organization / Seller Details
  const orgName = organization?.name || 
                  user?.organizationName || 
                  user?.businessName ||
                  'Demo Store (Your Shop Name)';
  const orgType = organization?.type || user?.organizationType || 'Retail & Distribution';
  const sellerPhone = user?.phone || '+91 98765 43210';
  const sellerEmail = user?.email || 'billing@vanijyasetu.com';

  // 1. Top Indigo Accent Strip
  doc.setFillColor(...PDF_THEME.primary);
  doc.rect(0, 0, pageWidth, 5, 'F');

  // 2. Header: Company Branding (Left) & Tax Invoice Title (Right)
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primaryDark);
  doc.text('VANIJYA SETU', margin, 15);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(orgName, margin, 21);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text(`Sector: ${orgType} • GST Registered Enterprise`, margin, 26);
  doc.text(`GSTIN: 27AABCI9021F1ZX • State: 27 (Maharashtra)`, margin, 30);

  // Right Side: Tax Invoice & Badge
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('TAX INVOICE', pageWidth - margin, 15, { align: 'right' });

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('ORIGINAL FOR RECIPIENT', pageWidth - margin, 20, { align: 'right' });

  // Styled Invoice ID Pill
  const pillW = 54;
  const pillH = 9;
  const pillX = pageWidth - margin - pillW;
  const pillY = 23;
  doc.setFillColor(...PDF_THEME.primaryLight);
  doc.setDrawColor(...PDF_THEME.primaryBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(pillX, pillY, pillW, pillH, 2, 2, 'FD');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text(`INVOICE: ${invoice.id || 'INV-001'}`, pillX + (pillW / 2), pillY + 6, { align: 'center' });

  // Divider Line
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.line(margin, 35, pageWidth - margin, 35);

  // 3. Side-by-Side Billed By / Billed To Cards
  const cardW = (pageWidth - (margin * 2) - 6) / 2; // 88mm each
  const cardH = 34;
  const cardY = 38;

  // BILLED BY (Supplier)
  doc.setFillColor(...PDF_THEME.slateLight);
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.roundedRect(margin, cardY, cardW, cardH, 2, 2, 'FD');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('BILLED BY (SUPPLIER)', margin + 4, cardY + 5);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(orgName, margin + 4, cardY + 11);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text(`Issuer: ${user?.name || 'Authorized Store Manager'}`, margin + 4, cardY + 16);
  doc.text(`Contact: ${sellerPhone}`, margin + 4, cardY + 21);
  doc.text(`Email: ${sellerEmail}`, margin + 4, cardY + 26);
  doc.text(`Place of Supply: Maharashtra (27)`, margin + 4, cardY + 31);

  // BILLED TO (Customer)
  const buyerX = margin + cardW + 6;
  doc.setFillColor(...PDF_THEME.slateLight);
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.roundedRect(buyerX, cardY, cardW, cardH, 2, 2, 'FD');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('BILLED TO (BUYER / CUSTOMER)', buyerX + 4, cardY + 5);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(customerName, buyerX + 4, cardY + 11);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text(`Phone: ${customerPhone}`, buyerX + 4, cardY + 16);
  doc.text(`Email: ${customerEmail}`, buyerX + 4, cardY + 21);
  doc.text(`Address: ${customerAddress.slice(0, 38)}`, buyerX + 4, cardY + 26);
  doc.text(`State / Code: Maharashtra (27)`, buyerX + 4, cardY + 31);

  // 4. Meta Details Strip (Date, Due Date, Mode, Status)
  const metaY = 75;
  const metaBoxW = (pageWidth - (margin * 2) - (3 * 3)) / 4;
  const metaBoxH = 14;

  const invDateStr = invoice.date ? new Date(invoice.date).toLocaleDateString('en-IN') : 'N/A';
  const dueDateStr = invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-IN') : 'N/A';
  const statusStr = (invoice.status || 'draft').toUpperCase();

  const metaItems = [
    { label: 'INVOICE DATE', value: invDateStr },
    { label: 'DUE DATE', value: dueDateStr },
    { label: 'PAYMENT METHOD', value: 'UPI / Bank Transfer' },
    { label: 'STATUS', value: statusStr, isStatus: true }
  ];

  metaItems.forEach((item, i) => {
    const boxX = margin + (i * (metaBoxW + 3));
    doc.setFillColor(...PDF_THEME.slateLight);
    doc.setDrawColor(...PDF_THEME.slateBorder);
    doc.setLineWidth(0.2);
    doc.roundedRect(boxX, metaY, metaBoxW, metaBoxH, 1.5, 1.5, 'FD');

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_THEME.slateMuted);
    doc.text(item.label, boxX + 3.5, metaY + 4.5);

    if (item.isStatus) {
      const isPaid = statusStr === 'PAID';
      const isOverdue = statusStr === 'OVERDUE';
      const pillBg = isPaid ? PDF_THEME.successBg : isOverdue ? PDF_THEME.dangerBg : PDF_THEME.warningBg;
      const pillTxt = isPaid ? PDF_THEME.successText : isOverdue ? PDF_THEME.dangerText : PDF_THEME.warningText;

      doc.setFillColor(...pillBg);
      doc.roundedRect(boxX + 3, metaY + 6.5, metaBoxW - 6, 5.5, 1, 1, 'F');

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...pillTxt);
      doc.text(item.value, boxX + (metaBoxW / 2), metaY + 10.3, { align: 'center' });
    } else {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...PDF_THEME.slateDark);
      doc.text(item.value, boxX + 3.5, metaY + 10.5);
    }
  });

  // 5. Line Items Table
  const tableHead = [['#', 'ITEM DESCRIPTION', 'QTY', 'UNIT PRICE (Rs.)', 'GST %', 'TOTAL AMOUNT (Rs.)']];
  const tableBody = (invoice.items || []).map((item, idx) => {
    const name = item.item_name || item.name || `Item ${idx + 1}`;
    const qty = Number(item.quantity) || 1;
    const price = Number(item.price) || 0;
    const tax = Number(item.tax) || 0;
    const total = qty * price;
    return [
      idx + 1,
      name,
      qty,
      formatCurrency(price).replace('Rs. ', ''),
      tax > 0 ? `${tax}%` : 'Included',
      formatCurrency(total).replace('Rs. ', '')
    ];
  });

  autoTable(doc, {
    head: tableHead,
    body: tableBody,
    startY: 93,
    margin: { left: margin, right: margin },
    theme: 'plain',
    headStyles: {
      fillColor: PDF_THEME.primary,
      textColor: PDF_THEME.white,
      fontStyle: 'bold',
      fontSize: 8,
      cellPadding: 3.5,
      halign: 'left'
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 78, halign: 'left' },
      2: { cellWidth: 18, halign: 'center' },
      3: { cellWidth: 26, halign: 'right' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 32, halign: 'right', fontStyle: 'bold' }
    },
    bodyStyles: {
      textColor: PDF_THEME.slateDark,
      fontSize: 8,
      cellPadding: 3,
      lineColor: PDF_THEME.slateBorder,
      lineWidth: 0.1
    },
    alternateRowStyles: {
      fillColor: PDF_THEME.slateLight
    }
  });

  const finalY = (doc.lastAutoTable?.finalY || 130) + 6;

  // 6. Post-Table Layout: Left (Bank & Terms) | Right (Totals & Signatory)
  const leftW = 100;
  const rightW = 76;
  const rightX = pageWidth - margin - rightW;

  // Left Box: Payment Details & Terms
  doc.setFillColor(...PDF_THEME.slateLight);
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.roundedRect(margin, finalY, leftW, 36, 2, 2, 'FD');

  const cleanUpiHandle = (orgName || 'demo.shop').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'demo.shop';
  const upiVpa = `${cleanUpiHandle}@invo.upi`;

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('PAYMENT INSTRUCTIONS & UPI', margin + 4, finalY + 5);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text('Bank: HDFC Bank Ltd • Current Account', margin + 4, finalY + 10);
  doc.text(`A/C: 50200084920192 • IFSC: HDFC0001042`, margin + 4, finalY + 14);
  doc.setFont('helvetica', 'bold');
  doc.text(`UPI VPA: ${upiVpa}`, margin + 4, finalY + 18.5);

  // Embed Real UPI QR Code
  const qrSize = 24; // mm
  const qrX = margin + leftW - qrSize - 4;
  const qrY = finalY + 4;
  try {
    const upiPayload = `upi://pay?pa=${upiVpa}&pn=${encodeURIComponent(orgName || 'Merchant')}&am=${Number(invoice.amount || 0).toFixed(2)}&tn=${encodeURIComponent(`Inv ${invoice.id || ''}`)}&cu=INR`;
    const qrDataUrl = generateOfflineQrDataUrl(upiPayload, 120);
    if (qrDataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.rect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2, 'F');
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      doc.setFontSize(5.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...PDF_THEME.primary);
      doc.text('SCAN TO PAY (UPI)', qrX + (qrSize / 2), qrY + qrSize + 2.5, { align: 'center' });
    }
  } catch (err) {
    console.error('Error drawing QR code on PDF:', err);
  }

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('TERMS & CONDITIONS', margin + 4, finalY + 24);

  doc.setFontSize(6.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('1. Goods once sold will not be accepted back without original invoice.', margin + 4, finalY + 28);
  doc.text('2. Please quote invoice ID for reconciliation upon UPI transfer.', margin + 4, finalY + 31.5);

  // Right Box: Totals Breakdown & Grand Total
  const subtotal = invoice.amount || 0;
  const estimatedTax = subtotal * 0.18 / 1.18; // approx 18% inclusive GST
  const netAmount = subtotal - estimatedTax;

  let totalsCursorY = finalY + 1;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('Taxable Amount:', rightX, totalsCursorY + 4);
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(formatCurrency(netAmount), pageWidth - margin, totalsCursorY + 4, { align: 'right' });

  totalsCursorY += 6;
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('CGST (9.0%):', rightX, totalsCursorY + 4);
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(formatCurrency(estimatedTax / 2), pageWidth - margin, totalsCursorY + 4, { align: 'right' });

  totalsCursorY += 6;
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('SGST (9.0%):', rightX, totalsCursorY + 4);
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(formatCurrency(estimatedTax / 2), pageWidth - margin, totalsCursorY + 4, { align: 'right' });

  totalsCursorY += 8;

  // Prominent Grand Total Block
  doc.setFillColor(...PDF_THEME.primary);
  doc.roundedRect(rightX, totalsCursorY, rightW, 11, 2, 2, 'F');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.white);
  doc.text('TOTAL AMOUNT:', rightX + 4, totalsCursorY + 7);
  doc.setFontSize(11);
  doc.text(formatCurrency(subtotal), pageWidth - margin - 4, totalsCursorY + 7.5, { align: 'right' });

  // Authorized Signatory
  const signY = finalY + 42;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(`For ${orgName}`, pageWidth - margin, signY, { align: 'right' });

  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.3);
  doc.line(pageWidth - margin - 50, signY + 9, pageWidth - margin, signY + 9);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('Authorized Signatory', pageWidth - margin - 25, signY + 12.5, { align: 'center' });

  // 7. Footer
  generatePdfFooter(doc, orgName);

  // 8. Trigger Download
  const filename = `${invoice.id || 'invoice'}.pdf`;
  doc.save(filename);
};

// ============================================================================
// ALL INVOICES SUMMARY REPORT GENERATOR (Section Level)
// ============================================================================
export const generateInvoicesListReport = (invoices = [], options = {}) => {
  const { user = null } = options;
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const orgName = user?.organizationName || 'VanijyaSetu';

  // 1. Header
  const headerY = generatePdfHeader(doc, {
    title: 'Invoices & Sales Report',
    subtitle: `Total Records: ${invoices.length}`,
    organization: orgName
  });

  // 2. Summary Cards
  const totalRevenue = invoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const paidInvoices = invoices.filter(inv => inv.status === 'paid');
  const paidRevenue = paidInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const pendingRevenue = totalRevenue - paidRevenue;

  const tableStartY = generateSummaryCards(doc, headerY + 2, [
    { label: 'Total Invoices', value: invoices.length, color: 'indigo' },
    { label: 'Total Sales', value: formatCurrency(totalRevenue), color: 'indigo' },
    { label: 'Collected', value: formatCurrency(paidRevenue), color: 'emerald' },
    { label: 'Outstanding', value: formatCurrency(pendingRevenue), color: 'amber' }
  ]);

  // 3. Table of Invoices
  const tableHead = [['INVOICE ID', 'CUSTOMER', 'DATE', 'DUE DATE', 'STATUS', 'AMOUNT (Rs.)']];
  const tableBody = invoices.map(inv => [
    inv.id,
    inv.customer || 'N/A',
    inv.date ? new Date(inv.date).toLocaleDateString('en-IN') : 'N/A',
    inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-IN') : 'N/A',
    (inv.status || 'draft').toUpperCase(),
    formatCurrency(inv.amount).replace('Rs. ', '')
  ]);

  autoTable(doc, {
    head: tableHead,
    body: tableBody,
    ...getTableStyles(tableStartY),
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 50 },
      2: { cellWidth: 26 },
      3: { cellWidth: 26 },
      4: { cellWidth: 24, fontStyle: 'bold' },
      5: { cellWidth: 30, halign: 'right', fontStyle: 'bold' }
    },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 4) {
        const val = data.cell.raw;
        if (val === 'PAID') {
          data.cell.styles.textColor = PDF_THEME.success;
        } else if (val === 'OVERDUE') {
          data.cell.styles.textColor = PDF_THEME.danger;
        } else {
          data.cell.styles.textColor = PDF_THEME.warning;
        }
      }
    }
  });

  generatePdfFooter(doc, orgName);
  doc.save('invoices-sales-report.pdf');
};

// ============================================================================
// SUPPLIERS DIRECTORY REPORT GENERATOR (Section Level)
// ============================================================================
export const generateSuppliersReport = (suppliers = [], options = {}) => {
  const { user = null, products = [] } = options;
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const orgName = user?.organizationName || 'VanijyaSetu';

  const headerY = generatePdfHeader(doc, {
    title: 'Supplier Directory Report',
    subtitle: `Total Vendors: ${suppliers.length}`,
    organization: orgName
  });

  const tableStartY = generateSummaryCards(doc, headerY + 2, [
    { label: 'Total Suppliers', value: suppliers.length, color: 'indigo' },
    { label: 'Active Vendors', value: suppliers.filter(s => s.status !== 'inactive').length, color: 'emerald' },
    { label: 'Products Linked', value: products.length, color: 'indigo' }
  ]);

  const tableHead = [['ID', 'SUPPLIER NAME', 'CONTACT PERSON', 'PHONE', 'EMAIL', 'CATEGORY / PRODUCTS']];
  const tableBody = suppliers.map((s, idx) => [
    s.id || idx + 1,
    s.name || 'N/A',
    s.contactPerson || s.contact_person || 'General Manager',
    s.phone || 'N/A',
    s.email || 'N/A',
    s.category || s.products || 'Wholesale Distribution'
  ]);

  autoTable(doc, {
    head: tableHead,
    body: tableBody,
    ...getTableStyles(tableStartY),
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 44, fontStyle: 'bold' },
      2: { cellWidth: 32 },
      3: { cellWidth: 26 },
      4: { cellWidth: 36 },
      5: { cellWidth: 30 }
    }
  });

  generatePdfFooter(doc, orgName);
  doc.save('suppliers-directory-report.pdf');
};

// ============================================================================
// THERMAL RECEIPT SLIP GENERATOR (Direct 80mm Slip Download to PC)
// ============================================================================
export const downloadThermalReceiptPdf = (receipt, orgName) => {
  if (!receipt) return;
  const items = receipt.cartItems || receipt.items || [];
  const calculatedHeight = Math.max(140, 110 + (items.length * 8));

  const doc = new jsPDF({
    unit: 'mm',
    format: [80, calculatedHeight]
  });

  const pageWidth = 80;
  let y = 10;

  // Header: Organization Name (bold, centered)
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 20, 20);
  doc.text(String(orgName || 'RETAIL POS').toUpperCase(), pageWidth / 2, y, { align: 'center' });
  y += 4.5;

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(80, 80, 80);
  doc.text('POS TAX INVOICE / SALES MEMO', pageWidth / 2, y, { align: 'center' });
  y += 3.5;

  // Dashed separator
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([1, 1], 0);
  doc.line(4, y, pageWidth - 4, y);
  y += 4;

  // Metadata
  doc.setFontSize(7.5);
  doc.setTextColor(30, 30, 30);
  doc.text(`Receipt #: ${receipt.id || 'POS-REC'}`, 4, y);
  y += 3.5;
  doc.text(`Date/Time: ${receipt.timestamp || new Date().toLocaleString('en-IN')}`, 4, y);
  y += 3.5;
  doc.text(`Cashier  : ${receipt.cashier || 'Billing Desk'}`, 4, y);
  y += 3.5;
  if (receipt.customer && receipt.customer !== 'Retail Walk-in Customer') {
    doc.text(`Customer : ${receipt.customer}`, 4, y);
    y += 3.5;
  }
  if (receipt.phone) {
    doc.text(`Phone    : ${receipt.phone}`, 4, y);
    y += 3.5;
  }

  // Dashed separator
  doc.line(4, y, pageWidth - 4, y);
  y += 4;

  // Table header
  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.text('ITEM', 4, y);
  doc.text('QTY', 42, y);
  doc.text('PRICE', 53, y);
  doc.text('TOTAL', pageWidth - 4, y, { align: 'right' });
  y += 2.5;
  doc.line(4, y, pageWidth - 4, y);
  y += 3.5;

  // Items
  doc.setFont('courier', 'normal');
  items.forEach(it => {
    const itemName = it.name || it.item_name || 'Item';
    const cleanName = itemName.length > 17 ? itemName.slice(0, 15) + '..' : itemName;
    const qty = it.cartQty || it.quantity || 1;
    const price = Number(it.price || 0).toFixed(2);
    const lineTotal = (qty * Number(it.price || 0)).toFixed(2);

    doc.text(cleanName, 4, y);
    doc.text(String(qty), 43, y);
    doc.text(price, 52, y);
    doc.text(lineTotal, pageWidth - 4, y, { align: 'right' });
    y += 3.8;
  });

  // Dashed separator
  doc.line(4, y, pageWidth - 4, y);
  y += 3.5;

  // Financial totals
  doc.setFontSize(7.5);
  doc.text('Subtotal:', 38, y);
  doc.text(`Rs. ${Number(receipt.subtotal || receipt.amount || receipt.totalAmount || 0).toFixed(2)}`, pageWidth - 4, y, { align: 'right' });
  y += 3.5;

  if (receipt.discountAmount || receipt.discount) {
    doc.text('Discount:', 38, y);
    doc.text(`-Rs. ${Number(receipt.discountAmount || receipt.discount || 0).toFixed(2)}`, pageWidth - 4, y, { align: 'right' });
    y += 3.5;
  }

  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.text('NET AMOUNT:', 28, y);
  doc.text(`Rs. ${Number(receipt.totalAmount || receipt.total || receipt.amount || 0).toFixed(2)}`, pageWidth - 4, y, { align: 'right' });
  y += 4;

  doc.line(4, y, pageWidth - 4, y);
  y += 3.5;

  // Tender breakdown
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  const tender = (receipt.paymentMethod || 'cash').toUpperCase();
  doc.text(`Payment Mode  : ${tender}`, 4, y);
  y += 3.5;

  if (tender === 'CASH') {
    doc.text(`Cash Tendered : Rs. ${Number(receipt.cashTendered || receipt.totalAmount || 0).toFixed(2)}`, 4, y);
    y += 3.5;
    doc.setFont('courier', 'bold');
    doc.text(`Change Return : Rs. ${Number(receipt.changeDue || 0).toFixed(2)}`, 4, y);
    doc.setFont('courier', 'normal');
    y += 3.5;
  }

  // Footer notes
  y += 2;
  doc.line(4, y, pageWidth - 4, y);
  y += 3.5;
  doc.setFontSize(6.5);
  doc.setTextColor(90, 90, 90);
  doc.text('Thank you for shopping with us!', pageWidth / 2, y, { align: 'center' });
  y += 2.8;
  doc.text('Goods once sold can be exchanged within 7 days.', pageWidth / 2, y, { align: 'center' });
  y += 2.8;
  doc.text('** Computer Generated Receipt **', pageWidth / 2, y, { align: 'center' });

  // Direct download to PC!
  const fileName = `Receipt_${receipt.id || Date.now()}.pdf`;
  doc.save(fileName);
};

// ============================================================================
// EXECUTIVE QUOTATION & COMMERCIAL ESTIMATE PDF GENERATOR
// ============================================================================
export const generateQuotationPdf = (quote, options = {}) => {
  const { user = null, customers = [], organization = null } = options;
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 14;

  // Resolve Customer Details
  const customerObj = customers.find(c => 
    c.name === quote.customer || 
    c.id === quote.customerId || 
    c.customer_id === quote.customerId
  ) || {};

  const customerName = quote.customer || customerObj.name || 'Valued Commercial Client';
  const customerPhone = customerObj.phone || 'N/A';
  const customerEmail = customerObj.email || 'N/A';
  const customerAddress = customerObj.address || 'Commercial Market Area';
  const customerGstin = customerObj.gstin || 'Unregistered / B2C';

  // Resolve Organization / Seller Details
  const orgName = organization?.name || 
                  user?.organizationName || 
                  user?.businessName ||
                  'INVO Commercial Enterprise';
  const orgType = organization?.type || user?.organizationType || 'Commercial Trade & Services';
  const sellerPhone = user?.phone || '+91 98765 43210';
  const sellerEmail = user?.email || 'sales@invo.store';

  // 1. Top Indigo Accent Strip
  doc.setFillColor(...PDF_THEME.primary);
  doc.rect(0, 0, pageWidth, 5, 'F');

  // 2. Header: Company Branding (Left) & Quotation Title (Right)
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primaryDark);
  doc.text('VANIJYA SETU', margin, 15);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(orgName, margin, 21);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text(`Sector: ${orgType} • Commercial Trade`, margin, 26);
  doc.text(`GSTIN: 27AABCI9021F1ZX • State: 27 (Maharashtra)`, margin, 30);

  // Right Side: Quotation Title & Reference Pill
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('COMMERCIAL ESTIMATE', pageWidth - margin, 15, { align: 'right' });

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('FORMAL PRICE QUOTATION (PRE-SALE)', pageWidth - margin, 20, { align: 'right' });

  const pillW = 56;
  const pillH = 9;
  const pillX = pageWidth - margin - pillW;
  const pillY = 23;
  doc.setFillColor(...PDF_THEME.primaryLight);
  doc.setDrawColor(...PDF_THEME.primaryBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(pillX, pillY, pillW, pillH, 2, 2, 'FD');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text(`QUOTE REF: ${quote.id || 'Q-001'}`, pillX + (pillW / 2), pillY + 6, { align: 'center' });

  // Divider Line
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.line(margin, 35, pageWidth - margin, 35);

  // 3. Side-by-Side Cards (Estimated By & Quotation Prepared For)
  const cardW = (pageWidth - (margin * 2) - 6) / 2; // 88mm each
  const cardH = 36;
  const cardY = 38;

  // ESTIMATED BY (Issuer)
  doc.setFillColor(...PDF_THEME.slateLight);
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.roundedRect(margin, cardY, cardW, cardH, 2, 2, 'FD');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('PREPARED BY (ISSUER)', margin + 4, cardY + 5);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(orgName, margin + 4, cardY + 11);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text(`Representative: ${user?.name || 'Authorized Commercial Agent'}`, margin + 4, cardY + 16);
  doc.text(`Contact: ${sellerPhone}`, margin + 4, cardY + 21);
  doc.text(`Email: ${sellerEmail}`, margin + 4, cardY + 26);
  doc.text(`Place of Supply: Maharashtra (27)`, margin + 4, cardY + 31);

  // QUOTATION FOR (Client) - Auto-wrapped text so name NEVER cuts off!
  const buyerX = margin + cardW + 6;
  doc.setFillColor(...PDF_THEME.slateLight);
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.roundedRect(buyerX, cardY, cardW, cardH, 2, 2, 'FD');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('QUOTATION PREPARED FOR (CLIENT)', buyerX + 4, cardY + 5);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  // Auto-wrapped across lines to guarantee client name is never clipped
  const clientNameLines = doc.splitTextToSize(customerName, cardW - 8);
  doc.text(clientNameLines, buyerX + 4, cardY + 11);

  const clientNameOffset = Math.min(8, (clientNameLines.length - 1) * 3.5);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text(`Phone: ${customerPhone}`, buyerX + 4, cardY + 16 + clientNameOffset);
  doc.text(`Email: ${customerEmail}`, buyerX + 4, cardY + 21 + clientNameOffset);
  doc.text(`Address: ${customerAddress.slice(0, 42)}`, buyerX + 4, cardY + 26 + clientNameOffset);
  doc.text(`GSTIN / Tax ID: ${customerGstin}`, buyerX + 4, cardY + 31 + clientNameOffset);

  // 4. Meta Details Strip (Quote Date, Valid Until, Status, Payment Terms)
  const metaY = 78;
  const metaBoxW = (pageWidth - (margin * 2) - (3 * 3)) / 4;
  const metaBoxH = 14;

  const quoteDateStr = quote.date ? new Date(quote.date).toLocaleDateString('en-IN') : 'N/A';
  const validUntilStr = quote.validUntil ? new Date(quote.validUntil).toLocaleDateString('en-IN') : 'N/A';
  const statusStr = (quote.status || 'pending').toUpperCase();

  const metaItems = [
    { label: 'QUOTE DATE', value: quoteDateStr },
    { label: 'VALID UNTIL', value: validUntilStr },
    { label: 'PROPOSAL STATUS', value: statusStr },
    { label: 'PAYMENT TERMS', value: 'Net 15 upon invoice' }
  ];

  metaItems.forEach((item, idx) => {
    const boxX = margin + (idx * (metaBoxW + 3));
    doc.setFillColor(...PDF_THEME.slateLight);
    doc.setDrawColor(...PDF_THEME.slateBorder);
    doc.setLineWidth(0.2);
    doc.roundedRect(boxX, metaY, metaBoxW, metaBoxH, 1.5, 1.5, 'FD');

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_THEME.slateMuted);
    doc.text(item.label, boxX + (metaBoxW / 2), metaY + 4.5, { align: 'center' });

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    const isPending = item.value === 'PENDING';
    const isConverted = item.value === 'CONVERTED';
    doc.setTextColor(...(isConverted ? PDF_THEME.success : isPending ? PDF_THEME.warning : PDF_THEME.slateDark));
    doc.text(item.value, boxX + (metaBoxW / 2), metaY + 10.5, { align: 'center' });
  });

  // 5. Line Items Table (autoTable)
  const tableHead = [['#', 'ESTIMATED ITEM / SERVICE DESCRIPTION', 'QTY', 'UNIT PRICE (Rs.)', 'LINE TOTAL (Rs.)']];
  const items = quote.items || [];
  const tableBody = items.map((it, idx) => {
    const lineTotal = (Number(it.quantity) || 1) * (Number(it.price) || 0);
    return [
      idx + 1,
      it.item_name || it.name || 'Commercial Item',
      Number(it.quantity) || 1,
      formatCurrency(it.price || 0).replace('Rs. ', ''),
      formatCurrency(lineTotal).replace('Rs. ', '')
    ];
  });

  autoTable(doc, {
    head: tableHead,
    body: tableBody,
    ...getTableStyles(metaY + metaBoxH + 4),
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 90 },
      2: { cellWidth: 20, halign: 'center' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 36, halign: 'right', fontStyle: 'bold' }
    }
  });

  const finalY = doc.lastAutoTable.finalY + 4;

  // 6. Summary Totals Box
  const summaryBoxW = 75;
  const summaryX = pageWidth - margin - summaryBoxW;
  const quoteTotal = Number(quote.amount) || items.reduce((s, it) => s + ((Number(it.quantity) || 1) * (Number(it.price) || 0)), 0);
  const grandTotal = quoteTotal;

  doc.setFillColor(...PDF_THEME.slateLight);
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.roundedRect(summaryX, finalY, summaryBoxW, 26, 2, 2, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('Subtotal (Net Estimate):', summaryX + 4, finalY + 6);
  doc.text(`Rs. ${(grandTotal / 1.18).toFixed(2)}`, summaryX + summaryBoxW - 4, finalY + 6, { align: 'right' });

  doc.text('Estimated GST (18%):', summaryX + 4, finalY + 12);
  doc.text(`Rs. ${(grandTotal - (grandTotal / 1.18)).toFixed(2)}`, summaryX + summaryBoxW - 4, finalY + 12, { align: 'right' });

  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.line(summaryX + 4, finalY + 16, summaryX + summaryBoxW - 4, finalY + 16);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('Total Estimate:', summaryX + 4, finalY + 22);
  doc.text(formatCurrency(grandTotal), summaryX + summaryBoxW - 4, finalY + 22, { align: 'right' });

  // 7. Terms & Commercial Notes Box
  const notesW = summaryX - margin - 6;
  doc.setFillColor(...PDF_THEME.slateLight);
  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.setLineWidth(0.2);
  doc.roundedRect(margin, finalY, notesW, 26, 2, 2, 'FD');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.primary);
  doc.text('TERMS & CONDITIONS OF QUOTATION', margin + 4, finalY + 6);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  const termsText = quote.notes || '1. This is a commercial quotation, not a tax demand.\n2. Prices are valid until the expiry date shown above.\n3. Goods will be dispatched upon official purchase confirmation.\n4. Standard GST Tax Invoice will be issued upon conversion.';
  const splitTerms = doc.splitTextToSize(termsText, notesW - 8);
  doc.text(splitTerms.slice(0, 4), margin + 4, finalY + 11);

  // 8. Signatory & Dynamic Footer
  const signY = finalY + 34;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...PDF_THEME.slateDark);
  doc.text(`For ${orgName}`, pageWidth - margin, signY, { align: 'right' });

  doc.setDrawColor(...PDF_THEME.slateBorder);
  doc.line(pageWidth - margin - 50, signY + 10, pageWidth - margin, signY + 10);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...PDF_THEME.slateMuted);
  doc.text('Authorized Commercial Signatory', pageWidth - margin, signY + 14, { align: 'right' });

  generatePdfFooter(doc, orgName);
  doc.save(`Quotation-${quote.id || 'Draft'}.pdf`);
};