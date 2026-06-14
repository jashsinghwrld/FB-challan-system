import { createContext, useContext, useState, useEffect } from 'react';
import { initDatabase } from '../services/database';

const DbContext = createContext(null);

export function DbProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    initDatabase()
      .then(() => setReady(true))
      .catch(err => setError(err.message));
  }, []);

  return (
    <DbContext.Provider value={{ ready, error }}>
      {children}
    </DbContext.Provider>
  );
}

export function useDb() {
  return useContext(DbContext);
}
