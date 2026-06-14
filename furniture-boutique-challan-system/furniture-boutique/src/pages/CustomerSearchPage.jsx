import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Phone, MapPin, ShoppingBag, AlertCircle } from 'lucide-react';
import { searchCustomers } from '../services/database';

function formatCurrency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}

export default function CustomerSearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Load recent customers on mount
    const r = searchCustomers('');
    setResults(r.slice(0, 20));
  }, []);

  const handleSearch = (q) => {
    setQuery(q);
    const r = searchCustomers(q);
    setResults(r);
    setSearched(true);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white font-playfair">Customer Search</h1>
        <p className="text-zinc-400 text-sm mt-1">Search by name, phone number, or address</p>
      </div>

      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" />
        <input
          type="text"
          value={query}
          onChange={e => handleSearch(e.target.value)}
          className="input-field pl-12 py-3.5 text-base"
          placeholder="Search customers by name, phone, or address..."
          autoFocus
        />
        {query && (
          <button onClick={() => handleSearch('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white text-lg">
            ✕
          </button>
        )}
      </div>

      {/* Results */}
      {results.length > 0 ? (
        <div className="space-y-3">
          <p className="text-zinc-400 text-sm">{results.length} customer{results.length !== 1 ? 's' : ''} found</p>
          {results.map(customer => (
            <div key={customer.customer_id}
              onClick={() => navigate(`/customer/${customer.customer_id}`)}
              className="card p-4 cursor-pointer hover:border-gold/30 hover:bg-zinc-800/50 transition-all">
              <div className="flex items-start justify-between">
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-gold/10 border border-gold/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-gold font-bold">{customer.name.charAt(0).toUpperCase()}</span>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{customer.name}</h3>
                    <div className="flex items-center gap-1 text-zinc-400 text-sm mt-0.5">
                      <Phone className="w-3 h-3" /> {customer.phone_number}
                    </div>
                    <div className="flex items-start gap-1 text-zinc-500 text-xs mt-1">
                      <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-1">{customer.address}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                  <div className="flex items-center gap-3">
                    <div className="text-center">
                      <p className="text-zinc-400 text-xs flex items-center gap-1 justify-end">
                        <ShoppingBag className="w-3 h-3" /> Purchases
                      </p>
                      <p className="text-white font-semibold">{formatCurrency(customer.total_purchases)}</p>
                      <p className="text-zinc-500 text-xs">{customer.total_challans} challan{customer.total_challans !== 1 ? 's' : ''}</p>
                    </div>
                    {customer.total_outstanding > 0 && (
                      <div className="text-center">
                        <p className="text-zinc-400 text-xs flex items-center gap-1 justify-end">
                          <AlertCircle className="w-3 h-3" /> Outstanding
                        </p>
                        <p className="text-red-400 font-semibold">{formatCurrency(customer.total_outstanding)}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : searched && query ? (
        <div className="text-center py-16 text-zinc-500">
          <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-lg">No customers found for "{query}"</p>
          <p className="text-sm mt-1">New customers are added automatically when creating a challan</p>
        </div>
      ) : (
        <div className="text-center py-16 text-zinc-500">
          <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Start typing to search customers</p>
        </div>
      )}
    </div>
  );
}
