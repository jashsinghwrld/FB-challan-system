import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus, Search, TrendingUp, Users, FileText, AlertCircle } from 'lucide-react';
import { getDashboardStats } from '../services/database';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

function StatCard({ icon: Icon, label, value, sub, color = 'gold' }) {
  const colors = {
    gold: 'text-gold bg-gold/10 border-gold/20',
    red: 'text-red-400 bg-red-950/30 border-red-800/30',
    green: 'text-green-400 bg-green-950/30 border-green-800/30',
    blue: 'text-blue-400 bg-blue-950/30 border-blue-800/30',
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-zinc-400 text-sm mb-1">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {sub && <p className="text-zinc-500 text-xs mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function formatCurrency(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      setStats(getDashboardStats());
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    }
  }, []);

  const today = format(new Date(), 'EEEE, dd MMMM yyyy');

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white font-playfair">
          Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'},{' '}
          <span className="text-gold">{user?.full_name?.split(' ')[0] || user?.username}</span>
        </h1>
        <p className="text-zinc-400 text-sm mt-1">{today}</p>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3 mb-8">
        <button onClick={() => navigate('/challan/new')} className="btn-primary flex items-center gap-2">
          <FilePlus className="w-4 h-4" /> New Challan
        </button>
        <button onClick={() => navigate('/search')} className="btn-secondary flex items-center gap-2">
          <Search className="w-4 h-4" /> Search Customer
        </button>
        <button onClick={() => navigate('/history')} className="btn-ghost flex items-center gap-2">
          <FileText className="w-4 h-4" /> Challan History
        </button>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={TrendingUp}
            label="Today's Sales"
            value={formatCurrency(stats.todaySales)}
            sub={`${stats.todayChallans} challan${stats.todayChallans !== 1 ? 's' : ''} today`}
            color="gold"
          />
          <StatCard
            icon={AlertCircle}
            label="Outstanding"
            value={formatCurrency(stats.totalOutstanding)}
            sub="Total pending amount"
            color="red"
          />
          <StatCard
            icon={Users}
            label="Customers"
            value={stats.totalCustomers.toLocaleString()}
            sub="Total registered"
            color="blue"
          />
          <StatCard
            icon={FileText}
            label="Total Challans"
            value={stats.totalChallans.toLocaleString()}
            sub="All time"
            color="green"
          />
        </div>
      )}

      {/* Recent Challans */}
      <div className="card">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-white font-semibold">Recent Challans</h2>
          <button onClick={() => navigate('/history')} className="text-gold text-sm hover:text-yellow-400">
            View All →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-head">
                <th className="px-5 py-3 text-left">Bill No.</th>
                <th className="px-5 py-3 text-left">Customer</th>
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Outstanding</th>
                <th className="px-5 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {stats?.recentChallans?.length > 0 ? (
                stats.recentChallans.map(ch => (
                  <tr key={ch.challan_id} className="table-row">
                    <td className="px-5 py-3 text-gold font-medium text-sm">{ch.bill_number}</td>
                    <td className="px-5 py-3 text-white text-sm">{ch.customer_name}</td>
                    <td className="px-5 py-3 text-zinc-400 text-sm">
                      {ch.challan_date ? format(new Date(ch.challan_date), 'dd MMM yyyy') : '—'}
                    </td>
                    <td className="px-5 py-3 text-right text-white text-sm">{formatCurrency(ch.final_amount)}</td>
                    <td className="px-5 py-3 text-right text-sm">
                      <span className={ch.outstanding_balance > 0 ? 'text-red-400' : 'text-green-400'}>
                        {formatCurrency(ch.outstanding_balance)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <button
                        onClick={() => navigate(`/challan/${ch.challan_id}`)}
                        className="text-xs text-gold hover:text-yellow-400 underline">
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    No challans yet. <button onClick={() => navigate('/challan/new')} className="text-gold underline ml-1">Create your first challan</button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
