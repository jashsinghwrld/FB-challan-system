import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Download, Edit, Trash2, Plus } from 'lucide-react';
import { getChallanById, deleteChallan, addPayment, deletePayment, getSettings } from '../services/database';
import { downloadChallanPDF, printChallan } from '../services/pdfGenerator';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

const PAYMENT_MODES = ['Cash', 'Card', 'UPI', 'NEFT', 'RTGS', 'Cheque', 'Other'];

function formatCurrency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
}

function formatDate(d) {
  if (!d) return '—';
  try { return format(new Date(d), 'dd MMM yyyy'); } catch { return d; }
}

export default function ChallanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [challan, setChallan] = useState(null);
  const [settings, setSettings] = useState({});
  const [showPayment, setShowPayment] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [payNote, setPayNote] = useState('');

  useEffect(() => {
    setSettings(getSettings());
    loadChallan();
  }, [id]);

  const loadChallan = () => {
    const data = getChallanById(parseInt(id));
    setChallan(data);
  };

  const handleDelete = () => {
    if (!window.confirm('Delete this challan permanently? This cannot be undone.')) return;
    deleteChallan(parseInt(id));
    navigate('/history');
  };

  const handleAddPayment = () => {
    const amount = parseFloat(payAmount);
    if (!amount || amount <= 0) { alert('Enter a valid amount'); return; }
    addPayment(parseInt(id), amount, payMode, user.user_id, payNote);
    setShowPayment(false);
    setPayAmount('');
    setPayNote('');
    loadChallan();
  };

  const handleDeletePayment = (paymentId, amount) => {
    if (!window.confirm(`Delete this payment of ${formatCurrency(amount)}? The outstanding balance will be updated.`)) return;
    deletePayment(paymentId);
    loadChallan();
  };

  const canEdit = isAdmin() || (
    challan?.created_at && 
    (new Date() - new Date(challan.created_at)) < 24 * 60 * 60 * 1000
  );

  if (!challan) return (
    <div className="p-6 text-center text-zinc-400">
      Challan not found. <button onClick={() => navigate('/history')} className="text-gold underline">Go back</button>
    </div>
  );

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white font-playfair">Challan — {challan.bill_number}</h1>
            <p className="text-zinc-400 text-sm">{formatDate(challan.challan_date)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => printChallan(challan, settings)} className="btn-ghost flex items-center gap-2 text-sm">
            <Printer className="w-4 h-4" /> Print
          </button>
          <button onClick={() => downloadChallanPDF(challan, settings)} className="btn-ghost flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" /> PDF
          </button>
          {canEdit && (
            <button onClick={() => navigate(`/challan/${id}/edit`)} className="btn-secondary flex items-center gap-2 text-sm">
              <Edit className="w-4 h-4" /> Edit
            </button>
          )}
          {isAdmin() && (
            <button onClick={handleDelete} className="btn-danger flex items-center gap-2 text-sm">
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Main content */}
        <div className="col-span-2 space-y-5">
          {/* Customer */}
          <div className="card p-5">
            <h2 className="section-title font-playfair">Customer Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-zinc-400 text-xs mb-1">Name</p>
                <p className="text-white font-medium">{challan.customer_name}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-xs mb-1">Phone</p>
                <p className="text-white">{challan.phone_number}</p>
              </div>
              <div className="col-span-2">
                <p className="text-zinc-400 text-xs mb-1">Address</p>
                <p className="text-white text-sm">{challan.customer_address}</p>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="card p-5">
            <h2 className="section-title font-playfair">Products</h2>
            <table className="w-full">
              <thead>
                <tr className="table-head">
                  <th className="pb-2.5 text-left text-xs">#</th>
                  <th className="pb-2.5 text-left text-xs">Code</th>
                  <th className="pb-2.5 text-left text-xs">Product</th>
                  <th className="pb-2.5 text-left text-xs">Description</th>
                  <th className="pb-2.5 text-right text-xs">Qty</th>
                  <th className="pb-2.5 text-right text-xs">Unit Price</th>
                  <th className="pb-2.5 text-right text-xs">Total</th>
                </tr>
              </thead>
              <tbody>
                {challan.items?.map((item, i) => (
                  <tr key={item.item_id} className="table-row">
                    <td className="py-3 text-zinc-500 text-sm">{i + 1}</td>
                    <td className="py-3 text-zinc-400 text-sm font-mono">{item.product_code || '—'}</td>
                    <td className="py-3 text-white text-sm font-medium">{item.product_name}</td>
                    <td className="py-3 text-zinc-400 text-sm">{item.product_description || '—'}</td>
                    <td className="py-3 text-right text-zinc-300 text-sm">{item.quantity}</td>
                    <td className="py-3 text-right text-zinc-300 text-sm">{formatCurrency(item.unit_price)}</td>
                    <td className="py-3 text-right text-gold font-semibold text-sm">{formatCurrency(item.item_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Payment History */}
          {challan.payments?.length > 0 && (
            <div className="card p-5">
              <h2 className="section-title font-playfair">Payment History</h2>
              <table className="w-full">
                <thead>
                  <tr className="table-head">
                    <th className="pb-2.5 text-left text-xs">Date</th>
                    <th className="pb-2.5 text-left text-xs">Mode</th>
                    <th className="pb-2.5 text-left text-xs">Recorded By</th>
                    <th className="pb-2.5 text-right text-xs">Amount</th>
                    {isAdmin() && <th className="pb-2.5 w-8"></th>}
                  </tr>
                </thead>
                <tbody>
                  {challan.payments.map(p => (
                    <tr key={p.payment_id} className="table-row">
                      <td className="py-2.5 text-zinc-400 text-sm">{formatDate(p.payment_date)}</td>
                      <td className="py-2.5 text-zinc-300 text-sm">{p.payment_mode}</td>
                      <td className="py-2.5 text-zinc-400 text-sm">{p.recorded_by_name}</td>
                      <td className="py-2.5 text-right text-green-400 font-medium text-sm">{formatCurrency(p.amount)}</td>
                      {isAdmin() && (
                        <td className="py-2.5 text-right">
                          <button onClick={() => handleDeletePayment(p.payment_id, p.amount)}
                            className="text-zinc-600 hover:text-red-400 transition-colors" title="Delete payment">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary sidebar */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="section-title font-playfair">Amount Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Sub Total</span>
                <span className="text-white">{formatCurrency(challan.total_cost)}</span>
              </div>
              {challan.discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-zinc-400">Discount</span>
                  <span className="text-white">- {formatCurrency(challan.discount)}</span>
                </div>
              )}
              {challan.delivery_charge > 0 && (
                <div className="flex justify-between">
                  <span className="text-zinc-400">Delivery</span>
                  <span className="text-white">{formatCurrency(challan.delivery_charge)}</span>
                </div>
              )}
              <div className="border-t border-zinc-700 pt-3 flex justify-between">
                <span className="text-white font-semibold">Final Amount</span>
                <span className="text-gold font-bold">{formatCurrency(challan.final_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Amount Paid</span>
                <span className="text-green-400">{formatCurrency(challan.amount_paid)}</span>
              </div>
              <div className={`rounded-lg p-3 flex justify-between ${challan.outstanding_balance > 0 ? 'bg-red-950/30' : 'bg-green-950/30'}`}>
                <span className={challan.outstanding_balance > 0 ? 'text-red-400' : 'text-green-400'}>Outstanding</span>
                <span className={`font-bold ${challan.outstanding_balance > 0 ? 'text-red-400' : 'text-green-400'}`}>
                  {formatCurrency(challan.outstanding_balance)}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-zinc-800 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-zinc-400">Payment Mode</span>
                <span className="text-white">{challan.payment_mode || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Created By</span>
                <span className="text-white">{challan.created_by_name}</span>
              </div>
            </div>
          </div>

          {/* Record Payment */}
          {challan.outstanding_balance > 0 && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-white font-semibold text-sm">Record Payment</h2>
                <button onClick={() => setShowPayment(!showPayment)} className="text-gold text-sm">
                  {showPayment ? '✕ Cancel' : '+ Add'}
                </button>
              </div>
              {showPayment && (
                <div className="space-y-3">
                  <div>
                    <label className="label text-xs">Amount (₹)</label>
                    <input type="number" className="input-field text-sm py-2" value={payAmount}
                      onChange={e => setPayAmount(e.target.value)} placeholder="0.00"
                      max={challan.outstanding_balance} />
                  </div>
                  <div>
                    <label className="label text-xs">Mode</label>
                    <select className="input-field text-sm py-2" value={payMode} onChange={e => setPayMode(e.target.value)}>
                      {PAYMENT_MODES.map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Notes</label>
                    <input className="input-field text-sm py-2" value={payNote}
                      onChange={e => setPayNote(e.target.value)} placeholder="Optional note" />
                  </div>
                  <button onClick={handleAddPayment} className="btn-primary w-full text-sm py-2">
                    Record Payment
                  </button>
                </div>
              )}
            </div>
          )}

          {challan.notes && (
            <div className="card p-4">
              <p className="text-zinc-400 text-xs mb-1">Notes</p>
              <p className="text-zinc-300 text-sm">{challan.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
