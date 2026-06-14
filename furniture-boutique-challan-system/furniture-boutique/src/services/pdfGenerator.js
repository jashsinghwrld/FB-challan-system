import jsPDF from 'jspdf';
import { format } from 'date-fns';

const GOLD = [212, 175, 55];
const BLACK = [13, 13, 13];
const WHITE = [255, 255, 255];
const LIGHT_GRAY = [240, 240, 240];
const DARK_GRAY = [80, 80, 80];

function formatCurrency(amount) {
  return 'Rs. ' + Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  try { return format(new Date(dateStr), 'dd MMM yyyy'); } catch { return dateStr; }
}

export function generateChallanPDF(challan, settings) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 15;
  const contentW = pageW - margin * 2;
  let y = 0;

  // ── Header Background ────────────────────────────────
  doc.setFillColor(...BLACK);
  doc.rect(0, 0, pageW, 42, 'F');

  // Gold accent line
  doc.setFillColor(...GOLD);
  doc.rect(0, 42, pageW, 1.5, 'F');

  // Company Name
  doc.setTextColor(...GOLD);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.brand_name || 'Furniture Boutique', margin, 16);

  // Tagline
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(180, 160, 80);
  doc.text(settings.tagline || 'Premium Furniture, Timeless Elegance', margin, 22);

  // Company info (right side of header)
  doc.setFontSize(7.5);
  doc.setTextColor(200, 200, 200);
  const rightX = pageW - margin;
  doc.text(`GST: ${settings.gst_number || ''}`, rightX, 10, { align: 'right' });
  
  const addrLines = (settings.business_address || '').split('\n');
  addrLines.forEach((line, i) => {
    doc.text(line, rightX, 16 + i * 5, { align: 'right' });
  });
  doc.text(`${settings.business_phone || ''}`, rightX, 28, { align: 'right' });
  doc.text(`${settings.business_email || ''}`, rightX, 33, { align: 'right' });

  // CHALLAN title
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...WHITE);
  doc.text('DELIVERY CHALLAN', margin, 37);

  y = 52;

  // ── Bill Info Bar ────────────────────────────────────
  doc.setFillColor(...LIGHT_GRAY);
  doc.rect(margin, y, contentW, 14, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BLACK);
  doc.text(`Bill No: ${challan.bill_number}`, margin + 4, y + 5.5);
  doc.text(`Date: ${formatDate(challan.challan_date)}`, margin + 4, y + 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...DARK_GRAY);

  y += 20;

  // ── Customer Section ──────────────────────────────────
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...GOLD);
  doc.text('BILL TO', margin, y);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.4);
  doc.line(margin, y + 1, margin + 20, y + 1);

  y += 5;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BLACK);
  doc.text(challan.customer_name || '', margin, y);

  y += 5;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK_GRAY);
  doc.text(`Phone: ${challan.phone_number || ''}`, margin, y);

  y += 4.5;
  const addrText = challan.customer_address || '';
  const addrWrapped = doc.splitTextToSize(addrText, 80);
  doc.text(addrWrapped, margin, y);
  y += addrWrapped.length * 4.5 + 6;

  // ── Products Table ────────────────────────────────────
  const tableTop = y;
  const colWidths = [8, 20, 45, 35, 17, 22, 23]; // S.No, Code, Product, Description, Qty, Unit Price, Total
  const colX = [margin];
  colWidths.forEach((w, i) => { if (i > 0) colX.push(colX[i - 1] + colWidths[i - 1]); });
  const headers = ['#', 'Code', 'Product', 'Description', 'Qty', 'Unit Price', 'Total'];

  // Table header
  doc.setFillColor(...BLACK);
  doc.rect(margin, y, contentW, 8, 'F');
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...GOLD);
  headers.forEach((h, i) => {
    doc.text(h, colX[i] + 2, y + 5.5, { align: i >= 4 ? 'right' : 'left', maxWidth: colWidths[i] - 2 });
  });
  y += 8;

  // Table rows
  const items = challan.items || [];
  items.forEach((item, idx) => {
    const rowHeight = 8;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 248);
    doc.rect(margin, y, contentW, rowHeight, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...BLACK);
    doc.text(String(idx + 1), colX[0] + 2, y + 5.5);
    doc.setTextColor(...DARK_GRAY);
    doc.text(doc.splitTextToSize(item.product_code || '', colWidths[1] - 4)[0], colX[1] + 2, y + 5.5);
    doc.setTextColor(...BLACK);
    doc.text(doc.splitTextToSize(item.product_name || '', colWidths[2] - 4)[0], colX[2] + 2, y + 5.5);
    doc.setTextColor(...DARK_GRAY);
    doc.text(doc.splitTextToSize(item.product_description || '', colWidths[3] - 4)[0], colX[3] + 2, y + 5.5);
    doc.text(String(item.quantity || ''), colX[4] + colWidths[4] - 2, y + 5.5, { align: 'right' });
    doc.text(formatCurrency(item.unit_price), colX[5] + colWidths[5] - 2, y + 5.5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...BLACK);
    doc.text(formatCurrency(item.item_total), colX[6] + colWidths[6] - 2, y + 5.5, { align: 'right' });
    y += rowHeight;
  });

  // Table bottom line
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(margin, y, margin + contentW, y);
  y += 6;

  // ── Pricing Summary ───────────────────────────────────
  const summaryX = margin + contentW / 2;
  const summaryW = contentW / 2;

  const addSummaryRow = (label, value, bold = false, color = BLACK, bgColor = null) => {
    if (bgColor) {
      doc.setFillColor(...bgColor);
      doc.rect(summaryX, y - 1, summaryW, 7, 'F');
    }
    doc.setFontSize(bold ? 9 : 8.5);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(...color);
    doc.text(label, summaryX + 3, y + 4);
    doc.text(value, summaryX + summaryW - 3, y + 4, { align: 'right' });
    y += 7;
  };

  addSummaryRow('Sub Total', formatCurrency(challan.total_cost));
  if (challan.discount > 0) addSummaryRow('Discount', `- ${formatCurrency(challan.discount)}`);
  if (challan.delivery_charge > 0) addSummaryRow('Delivery Charge', formatCurrency(challan.delivery_charge));
  
  doc.setDrawColor(...GOLD);
  doc.line(summaryX, y, summaryX + summaryW, y);
  y += 2;

  addSummaryRow('TOTAL AMOUNT', formatCurrency(challan.final_amount), true, BLACK, LIGHT_GRAY);
  addSummaryRow('Amount Paid', formatCurrency(challan.amount_paid));

  const isOutstanding = (challan.outstanding_balance || 0) > 0;
  doc.setFillColor(isOutstanding ? 220 : 220, isOutstanding ? 60 : 240, isOutstanding ? 60 : 220);
  doc.rect(summaryX, y - 1, summaryW, 8, 'F');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(isOutstanding ? 180 : 40, isOutstanding ? 20 : 140, isOutstanding ? 20 : 40);
  doc.text('Outstanding Balance', summaryX + 3, y + 5);
  doc.text(formatCurrency(challan.outstanding_balance), summaryX + summaryW - 3, y + 5, { align: 'right' });
  y += 10;

  // Payment Mode
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK_GRAY);
  doc.text(`Payment Mode: ${challan.payment_mode || 'N/A'}`, margin, y);
  y += 12;

  // ── Signature Area ────────────────────────────────────
  const sigY = Math.max(y, pageH - 45);
  doc.setDrawColor(...LIGHT_GRAY);
  doc.setLineWidth(0.3);
  doc.line(margin, sigY, margin + 60, sigY);
  doc.setFontSize(8);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Customer Signature', margin, sigY + 5);

  doc.line(pageW - margin - 60, sigY, pageW - margin, sigY);
  doc.text(settings.authorized_signature || 'Authorized Signatory', pageW - margin - 60, sigY + 5);

  // ── Footer ────────────────────────────────────────────
  doc.setFillColor(...BLACK);
  doc.rect(0, pageH - 16, pageW, 16, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, pageH - 17, pageW, 1, 'F');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(160, 140, 60);
  doc.text(settings.footer_text || 'Thank you for choosing Furniture Boutique.', pageW / 2, pageH - 10, { align: 'center' });
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`, pageW - margin, pageH - 5, { align: 'right' });

  return doc;
}

export function downloadChallanPDF(challan, settings) {
  const doc = generateChallanPDF(challan, settings);
  doc.save(`Challan_${challan.bill_number}.pdf`);
}

export function printChallan(challan, settings) {
  const doc = generateChallanPDF(challan, settings);
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const win = window.open(url);
  if (win) {
    win.onload = () => { win.print(); };
  }
}

export function generateReportPDF(title, data, columns, summary) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = 297;
  const margin = 12;
  let y = 0;

  // Header
  doc.setFillColor(...BLACK);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 28, pageW, 1, 'F');

  doc.setTextColor(...GOLD);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Furniture Boutique', margin, 12);
  doc.setFontSize(10);
  doc.setTextColor(180, 180, 180);
  doc.text(title, margin, 22);
  doc.setFontSize(8);
  doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`, pageW - margin, 12, { align: 'right' });

  y = 36;

  // Summary boxes if provided
  if (summary && summary.length > 0) {
    const boxW = (pageW - margin * 2) / summary.length;
    summary.forEach((item, i) => {
      const bx = margin + i * boxW;
      doc.setFillColor(30, 30, 30);
      doc.rect(bx, y, boxW - 4, 18, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...GOLD);
      doc.text(item.label, bx + 4, y + 7);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...WHITE);
      doc.text(item.value, bx + 4, y + 15);
    });
    y += 26;
  }

  // Table header
  const colW = (pageW - margin * 2) / columns.length;
  doc.setFillColor(...BLACK);
  doc.rect(margin, y, pageW - margin * 2, 8, 'F');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...GOLD);
  columns.forEach((col, i) => {
    doc.text(col.label, margin + i * colW + 2, y + 5.5);
  });
  y += 8;

  // Rows
  data.forEach((row, idx) => {
    if (y > 190) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 248);
    doc.rect(margin, y, pageW - margin * 2, 7, 'F');
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...BLACK);
    columns.forEach((col, i) => {
      const val = String(row[col.key] || '');
      doc.text(val.substring(0, 30), margin + i * colW + 2, y + 5);
    });
    y += 7;
  });

  return doc;
}
