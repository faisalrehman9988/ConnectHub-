import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import OTPVerifyPage from './pages/auth/OTPVerifyPage'; // Exact filename match
import Dashboard from './pages/dashboard/Dashboard';
import ChatScreen from './pages/chat/ChatScreen';
import GroupChatScreen from './pages/chat/GroupChatScreen';
import NewChatPage from './pages/chat/NewChatPage';
import ProfilePage from './pages/profile/ProfilePage';
import PrivateRoute from './routes/PrivateRoute';
import './App.css';

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-otp" element={<OTPVerifyPage />} />
                <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                <Route path="/chat" element={<PrivateRoute><ChatScreen /></PrivateRoute>} />
                <Route path="/group-chat" element={<PrivateRoute><GroupChatScreen /></PrivateRoute>} />
                <Route path="/new-chat" element={<PrivateRoute><NewChatPage /></PrivateRoute>} />
                <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </Router>
    );
}

export default App;
