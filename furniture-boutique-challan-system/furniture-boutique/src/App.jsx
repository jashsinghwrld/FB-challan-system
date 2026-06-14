import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DbProvider } from './contexts/DbContext';
import { AuthProvider } from './contexts/AuthContext';
import AppLayout from './components/common/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ChallanFormPage from './pages/ChallanFormPage';
import ChallanDetailPage from './pages/ChallanDetailPage';
import CustomerSearchPage from './pages/CustomerSearchPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import ChallanHistoryPage from './pages/ChallanHistoryPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import UsersPage from './pages/UsersPage';
import { useDb } from './contexts/DbContext';

function AppContent() {
  const { ready, error } = useDb();

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-red-400 text-4xl mb-4">⚠️</div>
          <h2 className="text-white text-xl font-bold mb-2">Database Error</h2>
          <p className="text-zinc-400 text-sm">{error}</p>
          <button onClick={() => window.location.reload()} className="btn-primary mt-4">Retry</button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-gold/20 border-t-gold rounded-full animate-spin mx-auto mb-4" />
          <div className="text-gold font-playfair text-xl mb-1">Furniture Boutique</div>
          <p className="text-zinc-500 text-sm">Initializing database...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="challan/new" element={<ChallanFormPage />} />
        <Route path="challan/:id" element={<ChallanDetailPage />} />
        <Route path="challan/:id/edit" element={<ChallanFormPage />} />
        <Route path="search" element={<CustomerSearchPage />} />
        <Route path="customer/:id" element={<CustomerDetailPage />} />
        <Route path="history" element={<ChallanHistoryPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="users" element={<UsersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <DbProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </DbProvider>
    </BrowserRouter>
  );
}
