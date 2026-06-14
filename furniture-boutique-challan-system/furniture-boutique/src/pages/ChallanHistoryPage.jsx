import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Filter, Eye, Calendar, Trash2 } from 'lucide-react';
import { searchChallans, deleteChallan } from '../services/database';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

function formatCurrency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}
function formatDate(d) {
  if (!d) return '—';
  try { return format(new Date(d), 'dd MMM yyyy'); } catch { return d; }
}

export default function ChallanHistoryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin } = useAuth();
  const [query, setQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [challans, setChallans] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState(new Set());

  const runSearch = useCallback((q, sd, ed) => {
    try {
      console.log('[ChallanHistoryPage] Running search:', { query: q, startDate: sd, endDate: ed });
      const results = searchChallans(q, sd, ed);
      console.log('[ChallanHistoryPage] Search returned', results.length, 'results');
      setChallans(results || []);
      setSelected(new Set());
    } catch (err) {
      console.error('[ChallanHistoryPage] Search error:', err);
      setChallans([]);
    }
  }, []);

  // Load all challans on mount and when navigating back to this page
  useEffect(() => {
    runSearch('', '', '');
  }, [runSearch, location]);

  // Re-run when dates change
  useEffect(() => {
    runSearch(query, startDate, endDate);
  }, [startDate, endDate]);

  const handleSearch = () => runSearch(query, startDate, endDate);

  const handleQuickFilter = (filter) => {
    const today = new Date();
    if (filter === 'today') {
      const d = format(today, 'yyyy-MM-dd');
      setStartDate(d); setEndDate(d);
    } else if (filter === 'week') {
      const start = new Date(today); start.setDate(today.getDate() - 7);
      setStartDate(format(start, 'yyyy-MM-dd')); setEndDate(format(today, 'yyyy-MM-dd'));
    } else if (filter === 'month') {
      setStartDate(format(today, 'yyyy-MM-01')); setEndDate(format(today, 'yyyy-MM-dd'));
    }
  };

  const handleClear = () => {
    setStartDate(''); setEndDate(''); setQuery('');
    runSearch('', '', '');
  };

  const handleDelete = (challanId, billNumber) => {
    if (!window.confirm(`Delete challan ${billNumber} permanently? This cannot be undone.`)) return;
    deleteChallan(challanId);
    runSearch(query, startDate, endDate);
  };

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === challans.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(challans.map(c => c.challan_id)));
    }
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} selected challan(s) permanently? This cannot be undone.`)) return;
    selected.forEach(id => deleteChallan(id));
    runSearch(query, startDate, endDate);
  };

  const totalAmount = challans.reduce((s, c) => s + (c.final_amount || 0), 0);
  const totalOutstanding = challans.reduce((s, c) => s + (c.outstanding_balance || 0), 0);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white font-playfair">Challan History</h1>
        <p className="text-zinc-400 text-sm mt-1">Search and manage all challans</p>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3 mb-6">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4" />
            <input
              type="text" value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="input-field pl-10"
              placeholder="Search by bill number, customer name, phone..." />
          </div>
          <button onClick={handleSearch} className="btn-primary px-4">Search</button>
          <button onClick={() => setShowFilters(!showFilters)} className="btn-ghost flex items-center gap-2">
            <Filter className="w-4 h-4" /> Filters
          </button>
          {isAdmin() && selected.size > 0 && (
            <button onClick={handleBulkDelete} className="btn-danger flex items-center gap-2">
              <Trash2 className="w-4 h-4" /> Delete {selected.size} selected
            </button>
          )}
        </div>

        {showFilters && (
          <div className="card p-4 flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-zinc-400" />
              <span className="text-zinc-400 text-sm">Date Range:</span>
            </div>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
              className="input-field py-1.5 w-40 text-sm" />
            <span className="text-zinc-500">to</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
              className="input-field py-1.5 w-40 text-sm" />
            <div className="flex gap-2 ml-auto">
              {['today', 'week', 'month'].map(f => (
                <button key={f} onClick={() => handleQuickFilter(f)}
                  className="text-xs px-3 py-1.5 rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700 capitalize">
                  {f === 'week' ? 'Last 7 days' : f === 'month' ? 'This month' : 'Today'}
                </button>
              ))}
              <button onClick={handleClear}
                className="text-xs px-3 py-1.5 rounded bg-zinc-800 text-zinc-400 hover:bg-zinc-700">
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Summary Strip */}
      {challans.length > 0 && (
        <div className="flex gap-4 mb-4">
          <div className="bg-zinc-900 rounded-lg px-4 py-2 flex items-center gap-3">
            <span className="text-zinc-400 text-sm">{challans.length} challan{challans.length !== 1 ? 's' : ''}</span>
            <span className="w-px h-4 bg-zinc-700" />
            <span className="text-white text-sm">Total: <span className="text-gold font-semibold">{formatCurrency(totalAmount)}</span></span>
            {totalOutstanding > 0 && (
              <><span className="w-px h-4 bg-zinc-700" />
              <span className="text-sm">Outstanding: <span className="text-red-400 font-semibold">{formatCurrency(totalOutstanding)}</span></span></>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="table-head border-b border-zinc-800">
              {isAdmin() && (
                <th className="px-3 py-3.5 w-8">
                  <input type="checkbox"
                    checked={challans.length > 0 && selected.size === challans.length}
                    onChange={toggleSelectAll}
                    className="accent-gold cursor-pointer" />
                </th>
              )}
              <th className="px-5 py-3.5 text-left">Bill No.</th>
              <th className="px-5 py-3.5 text-left">Customer</th>
              <th className="px-5 py-3.5 text-left">Phone</th>
              <th className="px-5 py-3.5 text-left">Date</th>
              <th className="px-5 py-3.5 text-right">Amount</th>
              <th className="px-5 py-3.5 text-right">Paid</th>
              <th className="px-5 py-3.5 text-right">Outstanding</th>
              <th className="px-5 py-3.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {challans.length > 0 ? challans.map(ch => (
              <tr key={ch.challan_id} className={`table-row ${selected.has(ch.challan_id) ? 'bg-zinc-800/60' : ''}`}>
                {isAdmin() && (
                  <td className="px-3 py-3">
                    <input type="checkbox"
                      checked={selected.has(ch.challan_id)}
                      onChange={() => toggleSelect(ch.challan_id)}
                      className="accent-gold cursor-pointer" />
                  </td>
                )}
                <td className="px-5 py-3 text-gold font-medium text-sm">{ch.bill_number}</td>
                <td className="px-5 py-3 text-white text-sm font-medium">{ch.customer_name}</td>
                <td className="px-5 py-3 text-zinc-400 text-sm">{ch.phone_number}</td>
                <td className="px-5 py-3 text-zinc-400 text-sm">{formatDate(ch.challan_date)}</td>
                <td className="px-5 py-3 text-right text-white text-sm">{formatCurrency(ch.final_amount)}</td>
                <td className="px-5 py-3 text-right text-green-400 text-sm">{formatCurrency(ch.amount_paid)}</td>
                <td className="px-5 py-3 text-right text-sm">
                  <span className={ch.outstanding_balance > 0 ? 'text-red-400 font-medium' : 'text-green-400'}>
                    {ch.outstanding_balance > 0 ? formatCurrency(ch.outstanding_balance) : '✓ Paid'}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-center gap-2">
                    <button onClick={() => navigate(`/challan/${ch.challan_id}`)}
                      className="text-gold hover:text-yellow-400 p-1" title="View">
                      <Eye className="w-4 h-4" />
                    </button>
                    {isAdmin() && (
                      <button onClick={() => handleDelete(ch.challan_id, ch.bill_number)}
                        className="text-zinc-600 hover:text-red-400 p-1 transition-colors" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={isAdmin() ? 9 : 8} className="px-5 py-16 text-center text-zinc-500">
                  {query || startDate ? 'No challans match your search.' : 'No challans yet. Create your first challan!'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
