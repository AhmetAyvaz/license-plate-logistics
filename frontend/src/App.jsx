import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import EntryOperations from './components/EntryOperations';
import AssignmentOperations from './components/AssignmentOperations';
import LoadingOperations from './components/LoadingOperations';
import Reports from './components/Reports';
import Settings from './components/Settings';
import DynamicPage from './components/DynamicPage';
import UserManagement from './components/UserManagement';
import WhitelistManagement from './components/WhitelistManagement';
import Login from './components/Login';
import RoleManagement from './components/RoleManagement';

// Token'ı localStorage'dan al ve axios default header'ına ekle
const token = localStorage.getItem('token');
if (token) {
  axios.defaults.headers.common['Authorization'] = `Token ${token}`;
}

// Eğer token yoksa, login'e yönlendir
if (!token && window.location.pathname !== '/login' && !window.location.pathname.includes('standalone')) {
  window.location.href = '/login';
}

const Layout = ({ children }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    return (
        <div className="flex flex-row h-screen bg-gray-50 font-sans antialiased overflow-hidden">
            <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
            <div className="flex-1 flex flex-col relative min-w-0 transition-all duration-300 h-full">
                <Header isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
                <main className="flex-1 overflow-y-auto px-8 py-8 custom-scrollbar">
                    <div className="max-w-full mx-auto w-full">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

const ProtectedRoute = ({ children }) => {
    const user = localStorage.getItem('user');
    if (!user) {
        return <Navigate to="/login" replace />;
    }
    return <Layout>{children}</Layout>;
};

export default function App() {
    return (
        <Router>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route path="/" element={<Navigate to="/dashboard" replace />} />

                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/entry" element={<ProtectedRoute><EntryOperations /></ProtectedRoute>} />
                <Route path="/assignment" element={<ProtectedRoute><AssignmentOperations /></ProtectedRoute>} />
                <Route path="/loading" element={<ProtectedRoute><LoadingOperations /></ProtectedRoute>} />
                <Route path="/whitelist" element={<ProtectedRoute><WhitelistManagement /></ProtectedRoute>} />
                <Route path="/reports/*" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
                <Route path="/users" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
                <Route path="/roles" element={<ProtectedRoute><RoleManagement /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            </Routes>
        </Router>
    );
}
