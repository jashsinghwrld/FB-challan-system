import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, Save, Printer, Download, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  generateBillNumber, createChallan, getChallanById, updateChallan,
  getOrCreateCustomer, getSettings, searchCustomers
} from '../services/database';
import { downloadChallanPDF, printChallan } from '../services/pdfGenerator';
import { format } from 'date-fns';

const PAYMENT_MODES = ['Cash', 'Card', 'UPI', 'NEFT', 'RTGS', 'Cheque', 'Other'];

const emptyItem = () => ({ product_code: '', product_name: '', product_description: '', quantity: 1, unit_price: 0, item_total: 0 });

function formatCurrency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
}

export default function ChallanFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [settings, setSettings] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedChallan, setSavedChallan] = useState(null);
  const [errors, setErrors] = useState({});
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef(null);

  // Form state
  const [form, setForm] = useState({
    bill_number: '',
    challan_date: format(new Date(), 'yyyy-MM-dd'),
    customer_name: '',
    phone_number: '',
    customer_address: '',
    discount: 0,
    delivery_charge: 0,
    amount_paid: 0,
    payment_mode: 'Cash',
    notes: '',
  });

  const [items, setItems] = useState([emptyItem()]);

  // Computed values
  const total_cost = items.reduce((s, i) => s + (i.item_total || 0), 0);
  const final_amount = total_cost - (parseFloat(form.discount) || 0) + (parseFloat(form.delivery_charge) || 0);
  const outstanding_balance = final_amount - (parseFloat(form.amount_paid) || 0);

  useEffect(() => {
    const s = getSettings();
    setSettings(s);
    if (!isEdit) {
      setForm(f => ({ ...f, bill_number: generateBillNumber() }));
    }
  }, []);

  useEffect(() => {
    if (isEdit && id) {
      const challan = getChallanById(parseInt(id));
      if (challan) {
        setForm({
          bill_number: challan.bill_number,
          challan_date: challan.challan_date?.split('T')[0] || format(new Date(), 'yyyy-MM-dd'),
          customer_name: challan.customer_name,
          phone_number: challan.phone_number,
          customer_address: challan.customer_address,
          discount: challan.discount || 0,
          delivery_charge: challan.delivery_charge || 0,
          amount_paid: challan.amount_paid || 0,
          payment_mode: challan.payment_mode || 'Cash',
          notes: challan.notes || '',
        });
        setItems(challan.items?.length ? challan.items.map(i => ({
          product_code: i.product_code || '',
          product_name: i.product_name,
          product_description: i.product_description || '',
          quantity: i.quantity,
          unit_price: i.unit_price,
          item_total: i.item_total,
        })) : [emptyItem()]);
        setSavedChallan(challan);
      }
    }
  }, [isEdit, id]);

  // Customer autocomplete
  const handleNameChange = useCallback((val) => {
    setForm(f => ({ ...f, customer_name: val }));
    if (val.length >= 2) {
      const results = searchCustomers(val);
      setCustomerSuggestions(results.slice(0, 6));
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  }, []);

  const handlePhoneChange = useCallback((val) => {
    setForm(f => ({ ...f, phone_number: val }));
    if (val.length >= 5) {
      const results = searchCustomers(val);
      setCustomerSuggestions(results.slice(0, 6));
      setShowSuggestions(true);
    }
  }, []);

  const selectCustomer = (c) => {
    setForm(f => ({ ...f, customer_name: c.name, phone_number: c.phone_number, customer_address: c.address }));
    setShowSuggestions(false);
  };

  // Items management
  const updateItem = (idx, field, value) => {
    setItems(prev => prev.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: value };
      if (field === 'quantity' || field === 'unit_price') {
        updated.item_total = parseFloat(updated.quantity || 0) * parseFloat(updated.unit_price || 0);
      }
      return updated;
    }));
  };

  const addItem = () => setItems(prev => [...prev, emptyItem()]);
  const removeItem = (idx) => { if (items.length > 1) setItems(prev => prev.filter((_, i) => i !== idx)); };

  // Validation
  const validate = () => {
    const e = {};
    if (!form.customer_name.trim()) e.customer_name = 'Required';
    if (!form.phone_number.trim()) e.phone_number = 'Required';
    if (!form.customer_address.trim()) e.customer_address = 'Required';
    if (!form.bill_number.trim()) e.bill_number = 'Required';
    const validItems = items.filter(i => i.product_name.trim());
    if (validItems.length === 0) e.items = 'At least one product is required';
    items.forEach((item, idx) => {
      if (item.product_name && !item.quantity) e[`item_qty_${idx}`] = 'Required';
      if (item.product_name && !item.unit_price) e[`item_price_${idx}`] = 'Required';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const validItems = items.filter(i => i.product_name.trim());
      console.log('[handleSave] Starting save with', validItems.length, 'items');
      
      const customer_id = getOrCreateCustomer(form.customer_name, form.phone_number, form.customer_address);
      console.log('[handleSave] Customer ID:', customer_id);

      if (isEdit) {
        updateChallan(parseInt(id), {
          items: validItems,
          discount: parseFloat(form.discount) || 0,
          delivery_charge: parseFloat(form.delivery_charge) || 0,
          amount_paid: parseFloat(form.amount_paid) || 0,
          payment_mode: form.payment_mode,
          notes: form.notes,
          challan_date: form.challan_date,
        });
        const updated = getChallanById(parseInt(id));
        setSavedChallan(updated);
        alert('Challan updated successfully!');
      } else {
        console.log('[handleSave] Creating new challan...');
        const challan_id = createChallan({
          bill_number: form.bill_number,
          customer_id,
          challan_date: form.challan_date,
          items: validItems,
          discount: parseFloat(form.discount) || 0,
          delivery_charge: parseFloat(form.delivery_charge) || 0,
          amount_paid: parseFloat(form.amount_paid) || 0,
          payment_mode: form.payment_mode,
          notes: form.notes,
          created_by: user.user_id,
        });
        console.log('[handleSave] Challan created with ID:', challan_id);
        navigate(`/challan/${challan_id}`);
      }
    } catch (err) {
      console.error('[handleSave] ERROR:', err);
      alert('Error saving challan: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePDF = () => {
    if (savedChallan) { downloadChallanPDF(savedChallan, settings); return; }
    const previewChallan = buildPreviewChallan();
    downloadChallanPDF(previewChallan, settings);
  };

  const handlePrint = () => {
    if (savedChallan) { printChallan(savedChallan, settings); return; }
    const previewChallan = buildPreviewChallan();
    printChallan(previewChallan, settings);
  };

  const buildPreviewChallan = () => ({
    bill_number: form.bill_number,
    challan_date: form.challan_date,
    customer_name: form.customer_name,
    phone_number: form.phone_number,
    customer_address: form.customer_address,
    items: items.filter(i => i.product_name.trim()).map(i => ({
      product_code: i.product_code || '',
      product_name: i.product_name,
      product_description: i.product_description || '',
      quantity: i.quantity,
      unit_price: i.unit_price,
      item_total: i.item_total,
    })),
    total_cost,
    final_amount,
    discount: parseFloat(form.discount) || 0,
    delivery_charge: parseFloat(form.delivery_charge) || 0,
    amount_paid: parseFloat(form.amount_paid) || 0,
    outstanding_balance,
    payment_mode: form.payment_mode,
    notes: form.notes,
  });

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white font-playfair">{isEdit ? 'Edit Challan' : 'New Challan'}</h1>
            <p className="text-zinc-400 text-sm">{settings.brand_name}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="btn-ghost flex items-center gap-2 text-sm">
            <Printer className="w-4 h-4" /> Print
          </button>
          <button onClick={handlePDF} className="btn-ghost flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" /> PDF
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : isEdit ? 'Update' : 'Save Challan'}
          </button>
        </div>
      </div>

      <div className="space-y-5">
        {/* Challan Info */}
        <div className="card p-5">
          <h2 className="section-title font-playfair">Challan Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Bill Number *</label>
              <input className={`input-field ${errors.bill_number ? 'border-red-500' : ''}`}
                value={form.bill_number} onChange={e => setForm(f => ({ ...f, bill_number: e.target.value }))} />
              {errors.bill_number && <p className="text-red-400 text-xs mt-1">{errors.bill_number}</p>}
            </div>
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input-field"
                value={form.challan_date} onChange={e => setForm(f => ({ ...f, challan_date: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Customer Information */}
        <div className="card p-5">
          <h2 className="section-title font-playfair">Customer Information</h2>
          <p className="text-zinc-500 text-xs mb-4">Enter customer details below. Existing customers will be suggested as you type.</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Customer Name *</label>
              <div className="relative">
                <input className={`input-field ${errors.customer_name ? 'border-red-500' : ''}`}
                  value={form.customer_name}
                  onChange={e => handleNameChange(e.target.value)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="Full name" />
                {showSuggestions && customerSuggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-zinc-800 border border-zinc-600 rounded-lg shadow-xl">
                    {customerSuggestions.map(c => (
                      <button key={c.customer_id} onMouseDown={() => selectCustomer(c)}
                        className="w-full text-left px-3 py-2 hover:bg-zinc-700 text-sm">
                        <div className="text-white font-medium">{c.name}</div>
                        <div className="text-zinc-400 text-xs">{c.phone_number} • {c.address?.substring(0, 40)}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {errors.customer_name && <p className="text-red-400 text-xs mt-1">{errors.customer_name}</p>}
            </div>

            <div>
              <label className="label">Phone Number *</label>
              <div className="relative">
                <input className={`input-field ${errors.phone_number ? 'border-red-500' : ''}`}
                  value={form.phone_number}
                  onChange={e => handlePhoneChange(e.target.value)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="10-digit mobile number" />
                {showSuggestions && customerSuggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-zinc-800 border border-zinc-600 rounded-lg shadow-xl">
                    {customerSuggestions.map(c => (
                      <button key={c.customer_id} onMouseDown={() => selectCustomer(c)}
                        className="w-full text-left px-3 py-2 hover:bg-zinc-700 text-sm">
                        <div className="text-white font-medium">{c.name}</div>
                        <div className="text-zinc-400 text-xs">{c.phone_number} • {c.address?.substring(0, 40)}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {errors.phone_number && <p className="text-red-400 text-xs mt-1">{errors.phone_number}</p>}
            </div>

            <div className="col-span-2">
              <label className="label">Address *</label>
              <textarea className={`input-field resize-none h-16 ${errors.customer_address ? 'border-red-500' : ''}`}
                value={form.customer_address}
                onChange={e => setForm(f => ({ ...f, customer_address: e.target.value }))}
                placeholder="Full delivery address" />
              {errors.customer_address && <p className="text-red-400 text-xs mt-1">{errors.customer_address}</p>}
            </div>
          </div>
        </div>

        {/* Products */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title font-playfair mb-0">Products</h2>
            <button onClick={addItem} className="btn-secondary text-sm flex items-center gap-1 py-1.5 px-3">
              <Plus className="w-3.5 h-3.5" /> Add Item
            </button>
          </div>

          {errors.items && <p className="text-red-400 text-xs mb-3">{errors.items}</p>}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="table-head">
                  <th className="px-2 py-2.5 text-left text-xs w-8">#</th>
                  <th className="px-2 py-2.5 text-left text-xs w-28">Product Code</th>
                  <th className="px-2 py-2.5 text-left text-xs">Product Name</th>
                  <th className="px-2 py-2.5 text-left text-xs">Description</th>
                  <th className="px-2 py-2.5 text-right text-xs w-20">Qty</th>
                  <th className="px-2 py-2.5 text-right text-xs w-28">Unit Price (₹)</th>
                  <th className="px-2 py-2.5 text-right text-xs w-28">Total (₹)</th>
                  <th className="px-2 py-2.5 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-b border-zinc-800">
                    <td className="px-2 py-2 text-zinc-500 text-sm">{idx + 1}</td>
                    <td className="px-2 py-2">
                      <input className="input-field text-sm py-1.5"
                        value={item.product_code}
                        onChange={e => updateItem(idx, 'product_code', e.target.value)}
                        placeholder="Code" />
                    </td>
                    <td className="px-2 py-2">
                      <input className={`input-field text-sm py-1.5 ${errors[`item_name_${idx}`] ? 'border-red-500' : ''}`}
                        value={item.product_name}
                        onChange={e => updateItem(idx, 'product_name', e.target.value)}
                        placeholder="Product name" />
                    </td>
                    <td className="px-2 py-2">
                      <input className="input-field text-sm py-1.5"
                        value={item.product_description}
                        onChange={e => updateItem(idx, 'product_description', e.target.value)}
                        placeholder="Optional description" />
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" min="1"
                        className={`input-field text-sm py-1.5 text-right ${errors[`item_qty_${idx}`] ? 'border-red-500' : ''}`}
                        value={item.quantity}
                        onChange={e => updateItem(idx, 'quantity', parseFloat(e.target.value) || 0)} />
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" min="0" step="0.01"
                        className={`input-field text-sm py-1.5 text-right ${errors[`item_price_${idx}`] ? 'border-red-500' : ''}`}
                        value={item.unit_price}
                        onChange={e => updateItem(idx, 'unit_price', parseFloat(e.target.value) || 0)} />
                    </td>
                    <td className="px-2 py-2 text-right">
                      <span className="text-gold font-medium text-sm">{formatCurrency(item.item_total)}</span>
                    </td>
                    <td className="px-2 py-2">
                      <button onClick={() => removeItem(idx)}
                        className="text-zinc-600 hover:text-red-400 transition-colors disabled:opacity-30"
                        disabled={items.length === 1}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pricing & Payment */}
        <div className="grid grid-cols-2 gap-5">
          <div className="card p-5">
            <h2 className="section-title font-playfair">Payment Details</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Discount (₹)</label>
                <input type="number" min="0" step="0.01" className="input-field"
                  value={form.discount}
                  onChange={e => setForm(f => ({ ...f, discount: e.target.value }))} />
              </div>
              <div>
                <label className="label">Delivery Charge (₹)</label>
                <input type="number" min="0" step="0.01" className="input-field"
                  value={form.delivery_charge}
                  onChange={e => setForm(f => ({ ...f, delivery_charge: e.target.value }))} />
              </div>
              <div>
                <label className="label">Amount Paid (₹)</label>
                <input type="number" min="0" step="0.01" className="input-field"
                  value={form.amount_paid}
                  onChange={e => setForm(f => ({ ...f, amount_paid: e.target.value }))} />
              </div>
              <div>
                <label className="label">Payment Mode</label>
                <select className="input-field"
                  value={form.payment_mode}
                  onChange={e => setForm(f => ({ ...f, payment_mode: e.target.value }))}>
                  {PAYMENT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input-field resize-none h-16"
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Any additional notes..." />
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="card p-5">
            <h2 className="section-title font-playfair">Amount Summary</h2>
            <div className="space-y-3">
              {[
                { label: 'Sub Total', value: formatCurrency(total_cost) },
                { label: 'Discount', value: `- ${formatCurrency(parseFloat(form.discount) || 0)}` },
                { label: 'Delivery Charge', value: formatCurrency(parseFloat(form.delivery_charge) || 0) },
              ].map(r => (
                <div key={r.label} className="flex justify-between text-sm">
                  <span className="text-zinc-400">{r.label}</span>
                  <span className="text-white">{r.value}</span>
                </div>
              ))}

              <div className="border-t border-zinc-700 pt-3 flex justify-between">
                <span className="text-white font-semibold">Final Amount</span>
                <span className="text-gold font-bold text-lg">{formatCurrency(final_amount)}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Amount Paid</span>
                <span className="text-green-400">{formatCurrency(parseFloat(form.amount_paid) || 0)}</span>
              </div>

              <div className="bg-zinc-800 rounded-lg p-3 flex justify-between">
                <span className={`font-semibold ${outstanding_balance > 0 ? 'text-red-400' : 'text-green-400'}`}>
                  Outstanding Balance
                </span>
                <span className={`font-bold text-lg ${outstanding_balance > 0 ? 'text-red-400' : 'text-green-400'}`}>
                  {formatCurrency(outstanding_balance)}
                </span>
              </div>

              {outstanding_balance === 0 && final_amount > 0 && (
                <div className="text-center text-green-400 text-sm font-medium py-1">✓ Fully Paid</div>
              )}
            </div>

            {/* Company Info Preview */}
            <div className="mt-6 pt-4 border-t border-zinc-800">
              <p className="text-zinc-600 text-xs font-medium mb-2">COMPANY INFO ON CHALLAN</p>
              <div className="text-xs text-zinc-500 space-y-0.5">
                <div className="text-gold font-medium">{settings.brand_name}</div>
                <div>GST: {settings.gst_number}</div>
                <div>{settings.business_phone}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
