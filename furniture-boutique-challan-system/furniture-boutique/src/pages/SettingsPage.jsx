import { useState, useEffect, useRef } from 'react';
import { Save, Download, Upload, CheckCircle, Trash2 } from 'lucide-react';
import { getSettings, updateSetting, exportDatabase, importDatabase, clearAllData } from '../services/database';
import { useAuth } from '../contexts/AuthContext';

export default function SettingsPage() {
  const [settings, setSettings] = useState({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef();
  const { isAdmin } = useAuth();

  useEffect(() => { setSettings(getSettings()); }, []);

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      Object.entries(settings).forEach(([k, v]) => updateSetting(k, v));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert('Error saving settings: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBackup = () => {
    const data = exportDatabase();
    if (!data) { alert('No data to export'); return; }
    const blob = new Blob([new Uint8Array(data)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `furniture_boutique_backup_${new Date().toISOString().split('T')[0]}.db`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm('⚠️ Restoring a backup will replace ALL current data. This cannot be undone. Continue?')) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const arr = new Uint8Array(evt.target.result);
        importDatabase(arr);
        alert('Database restored successfully! The application will refresh.');
        window.location.reload();
      } catch (err) {
        alert('Error restoring database: ' + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleClearData = () => {
    if (!window.confirm('⚠️ This will permanently delete ALL challans, customers, and payments. Users and settings will be kept.\n\nThis cannot be undone. Are you sure?')) return;
    if (!window.confirm('Final confirmation: Delete all business data?')) return;
    clearAllData();
    alert('All data cleared successfully.');
    window.location.reload();
  };

  const fields = [
    { key: 'brand_name', label: 'Company Name', placeholder: 'Furniture Boutique', type: 'text' },
    { key: 'tagline', label: 'Tagline', placeholder: 'Premium Furniture, Timeless Elegance', type: 'text' },
    { key: 'gst_number', label: 'GST Number', placeholder: '27AABCU9603R1ZX', type: 'text' },
    { key: 'business_address', label: 'Business Address', placeholder: 'Full address...', type: 'textarea' },
    { key: 'business_phone', label: 'Phone Number', placeholder: '+91 98765 43210', type: 'text' },
    { key: 'business_email', label: 'Email', placeholder: 'info@furnitureboutique.in', type: 'text' },
    { key: 'authorized_signature', label: 'Authorized Signatory Name', placeholder: 'Authorized Signatory', type: 'text' },
    { key: 'footer_text', label: 'Challan Footer Text', placeholder: 'Thank you for choosing Furniture Boutique.', type: 'textarea' },
    { key: 'challan_prefix', label: 'Bill Number Prefix', placeholder: 'FB', type: 'text' },
  ];

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white font-playfair">Settings</h1>
          <p className="text-zinc-400 text-sm mt-1">Company information and system configuration</p>
        </div>
        <button onClick={handleSave} disabled={saving}
          className="btn-primary flex items-center gap-2">
          {saved ? <><CheckCircle className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}</>}
        </button>
      </div>

      {/* Company Info */}
      <div className="card p-6 mb-5">
        <h2 className="section-title font-playfair">Company Information</h2>
        <p className="text-zinc-500 text-sm mb-5">This information appears on every challan.</p>

        <div className="space-y-4">
          {fields.map(f => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              {f.type === 'textarea' ? (
                <textarea
                  className="input-field resize-none h-20"
                  value={settings[f.key] || ''}
                  onChange={e => handleChange(f.key, e.target.value)}
                  placeholder={f.placeholder}
                />
              ) : (
                <input
                  type="text"
                  className="input-field"
                  value={settings[f.key] || ''}
                  onChange={e => handleChange(f.key, e.target.value)}
                  placeholder={f.placeholder}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="card p-6">
        <h2 className="section-title font-playfair">Backup & Restore</h2>
        <p className="text-zinc-500 text-sm mb-5">
          Create regular backups to protect your business data. The backup file can be restored at any time.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-zinc-800 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Download className="w-5 h-5 text-gold" />
              <h3 className="text-white font-medium">Backup Database</h3>
            </div>
            <p className="text-zinc-400 text-sm mb-4">
              Download a complete backup of all your data including customers, challans, and settings.
            </p>
            <button onClick={handleBackup} className="btn-primary w-full flex items-center justify-center gap-2">
              <Download className="w-4 h-4" /> Download Backup
            </button>
          </div>

          <div className="bg-zinc-800 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Upload className="w-5 h-5 text-orange-400" />
              <h3 className="text-white font-medium">Restore Database</h3>
            </div>
            <p className="text-zinc-400 text-sm mb-4">
              ⚠️ This will replace all current data with the backup. This action cannot be undone.
            </p>
            <input type="file" ref={fileRef} accept=".db" onChange={handleRestore} className="hidden" />
            <button onClick={() => fileRef.current?.click()} className="btn-danger w-full flex items-center justify-center gap-2">
              <Upload className="w-4 h-4" /> Restore from Backup
            </button>
          </div>
        </div>

        <div className="mt-4 p-3 bg-zinc-900 rounded-lg border border-zinc-700">
          <p className="text-zinc-400 text-xs">
            💡 <strong className="text-zinc-300">Recommendation:</strong> Perform a backup at least once a week. 
            Store backup files on a USB drive or external storage for safety.
          </p>
        </div>
      </div>

      {/* Danger Zone */}
      {isAdmin() && (
        <div className="card p-6 mt-5 border border-red-900/40">
          <h2 className="section-title font-playfair text-red-400">Danger Zone</h2>
          <p className="text-zinc-500 text-sm mb-4">
            Permanently delete all business data. Users and settings will not be affected.
            <strong className="text-red-400"> This cannot be undone.</strong>
          </p>
          <button onClick={handleClearData}
            className="btn-danger flex items-center gap-2">
            <Trash2 className="w-4 h-4" /> Clear All Challans &amp; Customers
          </button>
        </div>
      )}
    </div>
  );
}
