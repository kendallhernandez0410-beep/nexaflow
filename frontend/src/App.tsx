import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { AppRouter } from './routes';

const App: React.FC = () => (
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <AppDataProvider>
          <AppRouter />
        </AppDataProvider>
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);

export default App;
