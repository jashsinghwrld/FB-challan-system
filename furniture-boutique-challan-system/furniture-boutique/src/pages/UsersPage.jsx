import { useState, useEffect } from 'react';
import { Plus, Edit, UserX, Key, Check, X } from 'lucide-react';
import { getAllUsers, createUser, updateUser } from '../services/database';
import { hash } from 'bcrypt-ts/browser';
import { useAuth } from '../contexts/AuthContext';
import { format } from 'date-fns';

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-zinc-900 rounded-xl border border-zinc-700 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-zinc-800">
          <h2 className="text-white font-semibold font-playfair">{title}</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ username: '', full_name: '', role: 'Employee', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = () => setUsers(getAllUsers());

  const handleCreate = async () => {
    setError('');
    if (!form.username || !form.full_name) { setError('Username and full name are required'); return; }
    if (!form.password) { setError('Password is required'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }

    setSaving(true);
    try {
      const passwordHash = await hash(form.password, 10);
      createUser(form.username, passwordHash, form.role, form.full_name);
      loadUsers();
      setShowCreate(false);
      setForm({ username: '', full_name: '', role: 'Employee', password: '', confirm: '' });
    } catch (err) {
      setError(err.message.includes('UNIQUE') ? 'Username already exists' : err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    setError('');
    if (!editUser.full_name) { setError('Full name is required'); return; }
    setSaving(true);
    try {
      const data = { full_name: editUser.full_name, role: editUser.role, is_active: editUser.is_active };
      if (editUser.newPassword) {
        if (editUser.newPassword.length < 6) { setError('Password must be at least 6 characters'); setSaving(false); return; }
        data.password_hash = await hash(editUser.newPassword, 10);
      }
      updateUser(editUser.user_id, data);
      loadUsers();
      setEditUser(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = (u) => {
    if (u.user_id === currentUser.user_id) { alert("You can't deactivate your own account"); return; }
    if (!window.confirm(`${u.is_active ? 'Deactivate' : 'Activate'} user "${u.username}"?`)) return;
    updateUser(u.user_id, { is_active: u.is_active ? 0 : 1 });
    loadUsers();
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white font-playfair">User Management</h1>
          <p className="text-zinc-400 text-sm mt-1">Manage system users and their roles</p>
        </div>
        <button onClick={() => { setShowCreate(true); setError(''); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="table-head border-b border-zinc-800">
              <th className="px-5 py-3.5 text-left">User</th>
              <th className="px-5 py-3.5 text-left">Username</th>
              <th className="px-5 py-3.5 text-left">Role</th>
              <th className="px-5 py-3.5 text-left">Status</th>
              <th className="px-5 py-3.5 text-left">Created</th>
              <th className="px-5 py-3.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.user_id} className="table-row">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      u.role === 'Administrator' ? 'bg-gold/10 text-gold border border-gold/20' : 'bg-zinc-700 text-zinc-300'
                    }`}>
                      {(u.full_name || u.username).charAt(0).toUpperCase()}
                    </div>
                    <span className="text-white font-medium text-sm">{u.full_name || u.username}</span>
                    {u.user_id === currentUser.user_id && (
                      <span className="text-xs bg-gold/10 text-gold px-2 py-0.5 rounded">You</span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3.5 text-zinc-400 text-sm font-mono">{u.username}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs px-2 py-1 rounded font-medium ${
                    u.role === 'Administrator' ? 'bg-gold/10 text-gold' : 'bg-zinc-700 text-zinc-300'
                  }`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs px-2 py-1 rounded ${u.is_active ? 'bg-green-950/40 text-green-400' : 'bg-red-950/40 text-red-400'}`}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-zinc-500 text-sm">
                  {u.created_at ? format(new Date(u.created_at), 'dd MMM yyyy') : '—'}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-center gap-2">
                    <button onClick={() => { setEditUser({ ...u, newPassword: '' }); setError(''); }}
                      className="text-zinc-400 hover:text-gold p-1" title="Edit">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleToggleActive(u)}
                      className={`p-1 ${u.is_active ? 'text-zinc-400 hover:text-red-400' : 'text-zinc-600 hover:text-green-400'}`}
                      title={u.is_active ? 'Deactivate' : 'Activate'}>
                      <UserX className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create User Modal */}
      {showCreate && (
        <Modal title="Create New User" onClose={() => setShowCreate(false)}>
          <div className="space-y-4">
            {error && <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-3 py-2 rounded">{error}</div>}
            <div>
              <label className="label">Full Name *</label>
              <input className="input-field" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="John Doe" />
            </div>
            <div>
              <label className="label">Username *</label>
              <input className="input-field" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} placeholder="johndoe" />
            </div>
            <div>
              <label className="label">Role *</label>
              <select className="input-field" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                <option value="Employee">Employee</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
            <div>
              <label className="label">Password *</label>
              <input type="password" className="input-field" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" />
            </div>
            <div>
              <label className="label">Confirm Password *</label>
              <input type="password" className="input-field" value={form.confirm} onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowCreate(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={handleCreate} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <Modal title="Edit User" onClose={() => setEditUser(null)}>
          <div className="space-y-4">
            {error && <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-3 py-2 rounded">{error}</div>}
            <div>
              <label className="label">Full Name</label>
              <input className="input-field" value={editUser.full_name} onChange={e => setEditUser(u => ({ ...u, full_name: e.target.value }))} />
            </div>
            <div>
              <label className="label">Role</label>
              <select className="input-field" value={editUser.role}
                onChange={e => setEditUser(u => ({ ...u, role: e.target.value }))}
                disabled={editUser.user_id === currentUser.user_id}>
                <option value="Employee">Employee</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
            <div>
              <label className="label">New Password (leave blank to keep current)</label>
              <input type="password" className="input-field" value={editUser.newPassword}
                onChange={e => setEditUser(u => ({ ...u, newPassword: e.target.value }))} placeholder="Leave blank to keep current" />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setEditUser(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={handleEdit} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
