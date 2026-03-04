/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Bible from './pages/Bible';
import Videos from './pages/Videos';
import Chat from './pages/Chat';
import Prayer from './pages/Prayer';
import Admin from './pages/Admin';
import { ReactNode } from 'react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  return children;
}

export default function App() {
  return (
    <div className="min-h-screen bg-stone-200 flex items-center justify-center sm:p-4">
      <div className="w-full h-screen sm:h-[850px] sm:max-w-[400px] bg-white sm:rounded-[2.5rem] sm:shadow-2xl sm:border-[8px] sm:border-stone-900 overflow-hidden relative flex flex-col">
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              <Route path="/app" element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }>
                <Route index element={<Dashboard />} />
                <Route path="bible" element={<Bible />} />
                <Route path="videos" element={<Videos />} />
                <Route path="chat" element={<Chat />} />
                <Route path="prayer" element={<Prayer />} />
                <Route path="admin" element={<Admin />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </div>
    </div>
  );
}

