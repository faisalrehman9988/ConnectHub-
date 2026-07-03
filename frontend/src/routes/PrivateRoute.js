// frontend/src/routes/PrivateRoute.js
import React from 'react';
import { Navigate } from 'react-router-dom';
import { isAuthenticated } from '../utils/tokenHelper';

const PrivateRoute = ({ children }) => {
    // 🔍 Check if a valid JWT token string exists in localStorage
    if (isAuthenticated()) {
        return children; // 🟢 Allow access to the Dashboard component smoothly
    }
    
    // 🛑 If no token exists, redirect them back out to login page
    return <Navigate to="/login" replace />;
};

export default PrivateRoute;