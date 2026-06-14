import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Phone, MapPin, ShoppingBag, AlertCircle, FilePlus, Trash2 } from 'lucide-react';
import { getCustomerById, getCustomerChallans, getCustomerStats, updateCustomer, deleteCustomer } from '../services/database';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

function formatCurrency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}
function formatDate(d) {
  if (!d) return '—';
  try { return format(new Date(d), 'dd MMM yyyy'); } catch { return d; }
}

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [customer, setCustomer] = useState(null);
  const [challans, setChallans] = useState([]);
  const [stats, setStats] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  useEffect(() => { loadData(); }, [id]);

  const loadData = () => {
    const c = getCustomerById(parseInt(id));
    if (!c) return;
    setCustomer(c);
    setEditForm({ name: c.name, phone_number: c.phone_number, address: c.address });
    setChallans(getCustomerChallans(parseInt(id)));
    setStats(getCustomerStats(parseInt(id)));
  };

  const handleSave = () => {
    try {
      updateCustomer(parseInt(id), editForm.name, editForm.phone_number, editForm.address);
      setEditing(false);
      loadData();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete customer "${customer.name}" and ALL their challans permanently? This cannot be undone.`)) return;
    deleteCustomer(parseInt(id));
    navigate('/search');
  };

  if (!customer) return (
    <div className="p-6 text-center text-zinc-400">
      Customer not found. <button onClick={() => navigate('/search')} className="text-gold underline">Go back</button>
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-white font-playfair">{customer.name}</h1>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Customer Profile */}
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-start justify-between mb-4">
              <h2 className="section-title font-playfair mb-0">Customer Profile</h2>
              <div className="flex items-center gap-2">
                {isAdmin() && (
                  <button onClick={handleDelete}
                    className="text-zinc-600 hover:text-red-400 transition-colors" title="Delete customer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                {isAdmin() && (
                  <button onClick={() => setEditing(!editing)} className="text-gold text-sm">
                    {editing ? 'Cancel' : <><Edit className="w-3.5 h-3.5 inline mr-1" />Edit</>}
                  </button>
                )}
              </div>
            </div>

            {editing ? (
              <div className="space-y-3">
                <div>
                  <label className="label text-xs">Name</label>
                  <input className="input-field text-sm py-2"
                    value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <label className="label text-xs">Phone</label>
                  <input className="input-field text-sm py-2"
                    value={editForm.phone_number} onChange={e => setEditForm(f => ({ ...f, phone_number: e.target.value }))} />
                </div>
                <div>
                  <label className="label text-xs">Address</label>
                  <textarea className="input-field text-sm resize-none h-20"
                    value={editForm.address} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <button onClick={handleSave} className="btn-primary w-full text-sm py-2">Save Changes</button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center mx-auto mb-4">
                  <span className="text-gold text-xl font-bold">{customer.name.charAt(0).toUpperCase()}</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300 text-sm">
                  <Phone className="w-4 h-4 text-gold flex-shrink-0" /> {customer.phone_number}
                </div>
                <div className="flex items-start gap-2 text-zinc-300 text-sm">
                  <MapPin className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" /> {customer.address}
                </div>
                <p className="text-zinc-600 text-xs">Since {formatDate(customer.created_at)}</p>
              </div>
            )}
          </div>

          {/* Stats */}
          {stats && (
            <div className="card p-5 space-y-4">
              <h2 className="section-title font-playfair mb-0">Summary</h2>
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-8 h-8 text-gold bg-gold/10 rounded-lg p-1.5" />
                <div>
                  <p className="text-zinc-400 text-xs">Total Purchases</p>
                  <p className="text-white font-bold">{formatCurrency(stats.total_purchases)}</p>
                  <p className="text-zinc-500 text-xs">{stats.total_challans} challans</p>
                </div>
              </div>
              {stats.total_outstanding > 0 && (
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-8 h-8 text-red-400 bg-red-950/30 rounded-lg p-1.5" />
                  <div>
                    <p className="text-zinc-400 text-xs">Outstanding</p>
                    <p className="text-red-400 font-bold">{formatCurrency(stats.total_outstanding)}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <button onClick={() => navigate('/challan/new')} className="btn-secondary w-full flex items-center justify-center gap-2">
            <FilePlus className="w-4 h-4" /> New Challan
          </button>
        </div>

        {/* Challan History */}
        <div className="col-span-2">
          <div className="card">
            <div className="p-4 border-b border-zinc-800">
              <h2 className="text-white font-semibold">Purchase History</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-head">
                    <th className="px-4 py-3 text-left">Bill No.</th>
                    <th className="px-4 py-3 text-left">Date</th>
                    <th className="px-4 py-3 text-left">Products</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Outstanding</th>
                    <th className="px-4 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {challans.length > 0 ? challans.map(ch => (
                    <tr key={ch.challan_id} className="table-row">
                      <td className="px-4 py-3 text-gold font-medium text-sm">{ch.bill_number}</td>
                      <td className="px-4 py-3 text-zinc-400 text-sm">{formatDate(ch.challan_date)}</td>
                      <td className="px-4 py-3 text-zinc-300 text-sm">
                        <span className="truncate block max-w-32">
                          {ch.items?.map(i => i.product_code ? `[${i.product_code}] ${i.product_name}` : i.product_name).join(', ') || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-white text-sm font-medium">{formatCurrency(ch.final_amount)}</td>
                      <td className="px-4 py-3 text-right text-sm">
                        <span className={ch.outstanding_balance > 0 ? 'text-red-400' : 'text-green-400'}>
                          {ch.outstanding_balance > 0 ? formatCurrency(ch.outstanding_balance) : '✓ Paid'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => navigate(`/challan/${ch.challan_id}`)}
                          className="text-xs text-gold hover:text-yellow-400 underline">View</button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">No challans yet</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
