import { useState, useEffect } from 'react';
import { BarChart3, Download, TrendingUp, Calendar, AlertCircle, User } from 'lucide-react';
import { getDailySalesReport, getSalesReport, getOutstandingPayments, getCustomerChallans, getSettings } from '../services/database';
import { generateReportPDF } from '../services/pdfGenerator';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

function formatCurrency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}
function formatDate(d) {
  if (!d) return '—';
  try { return format(new Date(d), 'dd MMM yyyy'); } catch { return d; }
}

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Sales', icon: Calendar },
  { id: 'weekly', label: 'Weekly Sales', icon: TrendingUp },
  { id: 'monthly', label: 'Monthly Sales', icon: BarChart3 },
  { id: 'outstanding', label: 'Outstanding Payments', icon: AlertCircle },
];

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState('daily');
  const [reportData, setReportData] = useState(null);
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [loading, setLoading] = useState(false);

  useEffect(() => { generateReport(); }, [activeReport, date, month]);

  const generateReport = () => {
    setLoading(true);
    try {
      let data;
      if (activeReport === 'daily') {
        data = getDailySalesReport(date);
      } else if (activeReport === 'weekly') {
        const d = new Date(date);
        const start = format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        const end = format(endOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd');
        data = getSalesReport(start, end);
        data.period = `${formatDate(start)} — ${formatDate(end)}`;
      } else if (activeReport === 'monthly') {
        const [year, mon] = month.split('-');
        const start = `${year}-${mon}-01`;
        const end = format(endOfMonth(new Date(year, parseInt(mon) - 1)), 'yyyy-MM-dd');
        data = getSalesReport(start, end);
        data.period = format(new Date(year, parseInt(mon) - 1), 'MMMM yyyy');
      } else if (activeReport === 'outstanding') {
        const rows = getOutstandingPayments();
        const total = rows.reduce((s, r) => s + (r.outstanding_balance || 0), 0);
        data = { rows, total, count: rows.length };
      }
      setReportData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    const settings = getSettings();
    let doc;
    if (activeReport === 'outstanding') {
      const columns = [
        { key: 'bill_number', label: 'Bill No.' },
        { key: 'customer_name', label: 'Customer' },
        { key: 'phone_number', label: 'Phone' },
        { key: 'challan_date', label: 'Date' },
        { key: 'final_amount', label: 'Total Amount' },
        { key: 'amount_paid', label: 'Paid' },
        { key: 'outstanding_balance', label: 'Outstanding' },
      ];
      const rows = (reportData?.rows || []).map(r => ({
        ...r,
        challan_date: formatDate(r.challan_date),
        final_amount: formatCurrency(r.final_amount),
        amount_paid: formatCurrency(r.amount_paid),
        outstanding_balance: formatCurrency(r.outstanding_balance),
      }));
      const summary = [
        { label: 'Total Pending', value: formatCurrency(reportData?.total) },
        { label: 'No. of Challans', value: String(reportData?.count) },
      ];
      doc = generateReportPDF('Outstanding Payments Report', rows, columns, summary);
    } else {
      const columns = [
        { key: 'bill_number', label: 'Bill No.' },
        { key: 'customer_name', label: 'Customer' },
        { key: 'challan_date', label: 'Date' },
        { key: 'final_amount', label: 'Amount' },
        { key: 'amount_paid', label: 'Paid' },
        { key: 'outstanding_balance', label: 'Outstanding' },
        { key: 'payment_mode', label: 'Mode' },
      ];
      const rows = (reportData?.challans || []).map(r => ({
        ...r,
        challan_date: formatDate(r.challan_date),
        final_amount: formatCurrency(r.final_amount),
        amount_paid: formatCurrency(r.amount_paid),
        outstanding_balance: formatCurrency(r.outstanding_balance),
      }));
      const s = reportData?.summary;
      const summary = [
        { label: 'Total Sales', value: formatCurrency(s?.total_sales) },
        { label: 'Collected', value: formatCurrency(s?.total_collected) },
        { label: 'Outstanding', value: formatCurrency(s?.total_outstanding) },
        { label: 'Challans', value: String(s?.total_challans || 0) },
      ];
      const title = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' }[activeReport] + ' Sales Report';
      doc = generateReportPDF(title, rows, columns, summary);
    }
    doc.save(`${activeReport}_report_${format(new Date(), 'yyyyMMdd')}.pdf`);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white font-playfair">Reports</h1>
          <p className="text-zinc-400 text-sm mt-1">Business analytics and insights</p>
        </div>
        <button onClick={handleExportPDF} className="btn-secondary flex items-center gap-2">
          <Download className="w-4 h-4" /> Export PDF
        </button>
      </div>

      {/* Report Type Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {REPORT_TYPES.map(r => (
          <button key={r.id} onClick={() => setActiveReport(r.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeReport === r.id
                ? 'bg-gold text-black'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
            }`}>
            <r.icon className="w-4 h-4" />
            {r.label}
          </button>
        ))}
      </div>

      {/* Date Selectors */}
      <div className="card p-4 mb-5 flex items-center gap-4">
        {(activeReport === 'daily' || activeReport === 'weekly') && (
          <div className="flex items-center gap-3">
            <label className="text-zinc-400 text-sm">Date:</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="input-field py-1.5 w-44 text-sm" />
          </div>
        )}
        {activeReport === 'monthly' && (
          <div className="flex items-center gap-3">
            <label className="text-zinc-400 text-sm">Month:</label>
            <input type="month" value={month} onChange={e => setMonth(e.target.value)} className="input-field py-1.5 w-44 text-sm" />
          </div>
        )}
        {reportData?.period && (
          <span className="text-gold text-sm font-medium">Period: {reportData.period}</span>
        )}
        {activeReport === 'outstanding' && (
          <span className="text-zinc-400 text-sm">All pending payments as of today</span>
        )}
      </div>

      {loading ? (
        <div className="text-center py-16">
          <div className="w-8 h-8 border-2 border-gold/30 border-t-gold rounded-full animate-spin mx-auto mb-3" />
          <p className="text-zinc-400">Generating report...</p>
        </div>
      ) : (
        <>
          {/* Sales Reports */}
          {['daily', 'weekly', 'monthly'].includes(activeReport) && reportData && (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-4 gap-4 mb-5">
                {[
                  { label: 'Total Sales', value: formatCurrency(reportData.summary?.total_sales), color: 'text-gold' },
                  { label: 'Amount Collected', value: formatCurrency(reportData.summary?.total_collected), color: 'text-green-400' },
                  { label: 'Outstanding', value: formatCurrency(reportData.summary?.total_outstanding), color: 'text-red-400' },
                  { label: 'Total Challans', value: String(reportData.summary?.total_challans || 0), color: 'text-blue-400' },
                ].map(card => (
                  <div key={card.label} className="card p-4">
                    <p className="text-zinc-400 text-xs mb-1">{card.label}</p>
                    <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
                  </div>
                ))}
              </div>

              {/* Discounts */}
              {reportData.summary?.total_discounts > 0 && (
                <div className="card p-3 mb-4 flex items-center gap-3">
                  <span className="text-zinc-400 text-sm">Total Discounts Given:</span>
                  <span className="text-orange-400 font-semibold">{formatCurrency(reportData.summary.total_discounts)}</span>
                </div>
              )}

              {/* Challans Table */}
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-zinc-800">
                  <h2 className="text-white font-semibold">Challans in this period</h2>
                </div>
                <table className="w-full">
                  <thead>
                    <tr className="table-head border-b border-zinc-800">
                      <th className="px-4 py-3 text-left">Bill No.</th>
                      <th className="px-4 py-3 text-left">Customer</th>
                      <th className="px-4 py-3 text-left">Date</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-right">Paid</th>
                      <th className="px-4 py-3 text-right">Outstanding</th>
                      <th className="px-4 py-3 text-left">Mode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.challans?.length > 0 ? reportData.challans.map(ch => (
                      <tr key={ch.challan_id} className="table-row">
                        <td className="px-4 py-3 text-gold text-sm">{ch.bill_number}</td>
                        <td className="px-4 py-3 text-white text-sm">{ch.customer_name}</td>
                        <td className="px-4 py-3 text-zinc-400 text-sm">{formatDate(ch.challan_date)}</td>
                        <td className="px-4 py-3 text-right text-white text-sm">{formatCurrency(ch.final_amount)}</td>
                        <td className="px-4 py-3 text-right text-green-400 text-sm">{formatCurrency(ch.amount_paid)}</td>
                        <td className="px-4 py-3 text-right text-sm">
                          <span className={ch.outstanding_balance > 0 ? 'text-red-400' : 'text-green-400'}>
                            {ch.outstanding_balance > 0 ? formatCurrency(ch.outstanding_balance) : '✓'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-zinc-400 text-sm">{ch.payment_mode || '—'}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan={7} className="px-4 py-10 text-center text-zinc-500">No challans in this period</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Outstanding Payments Report */}
          {activeReport === 'outstanding' && reportData && (
            <>
              <div className="grid grid-cols-2 gap-4 mb-5">
                <div className="card p-4">
                  <p className="text-zinc-400 text-xs mb-1">Total Outstanding</p>
                  <p className="text-2xl font-bold text-red-400">{formatCurrency(reportData.total)}</p>
                </div>
                <div className="card p-4">
                  <p className="text-zinc-400 text-xs mb-1">Pending Challans</p>
                  <p className="text-2xl font-bold text-gold">{reportData.count}</p>
                </div>
              </div>
              <div className="card overflow-hidden">
                <div className="p-4 border-b border-zinc-800">
                  <h2 className="text-white font-semibold">Customers with Pending Payments</h2>
                </div>
                <table className="w-full">
                  <thead>
                    <tr className="table-head border-b border-zinc-800">
                      <th className="px-4 py-3 text-left">Bill No.</th>
                      <th className="px-4 py-3 text-left">Customer</th>
                      <th className="px-4 py-3 text-left">Phone</th>
                      <th className="px-4 py-3 text-left">Date</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Paid</th>
                      <th className="px-4 py-3 text-right">Outstanding</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.rows?.length > 0 ? reportData.rows.map(r => (
                      <tr key={r.challan_id} className="table-row">
                        <td className="px-4 py-3 text-gold text-sm">{r.bill_number}</td>
                        <td className="px-4 py-3 text-white text-sm font-medium">{r.customer_name}</td>
                        <td className="px-4 py-3 text-zinc-400 text-sm">{r.phone_number}</td>
                        <td className="px-4 py-3 text-zinc-400 text-sm">{formatDate(r.challan_date)}</td>
                        <td className="px-4 py-3 text-right text-white text-sm">{formatCurrency(r.final_amount)}</td>
                        <td className="px-4 py-3 text-right text-green-400 text-sm">{formatCurrency(r.amount_paid)}</td>
                        <td className="px-4 py-3 text-right text-red-400 font-semibold text-sm">{formatCurrency(r.outstanding_balance)}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                        <div className="text-green-400 font-medium">✓ No outstanding payments!</div>
                        <div className="text-zinc-600 text-xs mt-1">All challans are fully paid</div>
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
