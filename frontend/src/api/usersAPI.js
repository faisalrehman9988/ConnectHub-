import { getToken, setToken } from '../utils/tokenHelper';

const BASE_URL = 'http://localhost/ConnectHub/backend/api';

export const loginUser = async (email, password) => {
    const response = await fetch(`${BASE_URL}/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    return response.json();
};

export const getUserProfile = async () => {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/get-profile.php`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });
    return response.json();
};

export const getAllUsers = async () => {
    const token = getToken();

    if (!token) {
        console.error("No token found");
        return { status: "error", message: "Not authenticated" };
    }

    try {
        // Decode JWT payload to get current user's ID
        const payload = JSON.parse(atob(token.split('.')[1]));
        const currentUserId = payload.id || payload.user_id || 0;

        // ✅ FIXED: was get-users.php, now users.php
        const response = await fetch(`${BASE_URL}/users.php?current_user_id=${currentUserId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        console.log("👥 getAllUsers response:", data); // ✅ debug log
        return data;

    } catch (error) {
        console.error("❌ getAllUsers error:", error);
        return { status: "error", message: error.message };
    }
};