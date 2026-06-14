import { createContext, useContext, useState, useEffect } from 'react';
import { compare, hash } from 'bcrypt-ts/browser';
import { getUserByUsername } from '../services/database';

const AuthContext = createContext(null);

const SESSION_KEY = 'fb_session';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session from sessionStorage
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {}
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const dbUser = getUserByUsername(username);
    if (!dbUser) return { success: false, error: 'Invalid username or password' };
    
    const valid = await compare(password, dbUser.password_hash);
    if (!valid) return { success: false, error: 'Invalid username or password' };

    const sessionUser = {
      user_id: dbUser.user_id,
      username: dbUser.username,
      role: dbUser.role,
      full_name: dbUser.full_name,
    };
    setUser(sessionUser);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return { success: true, user: sessionUser };
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem(SESSION_KEY);
  };

  const isAdmin = () => user?.role === 'Administrator';
  const isEmployee = () => user?.role === 'Employee';

  return (
    <AuthContext.Provider value={{ user, login, logout, isAdmin, isEmployee, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
