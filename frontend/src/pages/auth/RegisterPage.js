import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const RegisterPage = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false); // Prevents rapid double-submits
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');

        // 1. Strict Regex Patterns for Inputs
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^\+?[0-9]{10,15}$/; // Enforces numeric values only (with optional + country code prefix)

        // 2. Client-Side Input Validation Controls
        if (!emailRegex.test(email.trim())) {
            setError('Please enter a valid email address structure (e.g., name@domain.com).');
            return;
        }

        if (!phoneRegex.test(phone.trim())) {
            setError('Please enter a valid numeric phone number (e.g., +923095054011 or 03095054011). Letters are not allowed.');
            return;
        }

        if (password.length < 6) {
            setError('Security password must be at least 6 characters long.');
            return;
        }

        setLoading(true);

        try {
            // Consistent with your backend config environment headers
            const response = await fetch('http://localhost/ConnectHub/backend/api/register.php', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json' 
                },
                body: JSON.stringify({ 
                    name: name.trim(), 
                    email: email.trim().toLowerCase(), 
                    phone: phone.trim(), 
                    password 
                })
            });

            const data = await response.json();

            // Log response context details for workspace debugging
            console.log("Registration Response:", data);

            if (data.status === 'success') {
                // Successfully staged data to pending_verifications table! Moving to secure OTP layout route
                navigate('/verify-otp', { state: { phone: phone.trim(), email: email.trim().toLowerCase() } });
            } else {
                // Return descriptive error strings from PHP (e.g. "Email or Phone number is already registered.")
                setError(data.message || 'Registration request declined.');
            }
        } catch (err) {
            console.error("Fetch Error:", err);
            setError('Could not establish server connection. Verify your local Apache/XAMPP server configurations.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <h2 className="auth-title">Create Account</h2>
                
                {error && (
                    <div className="error-text" style={{ color: 'red', marginBottom: '12px', fontSize: '14px', fontWeight: '500' }}>
                        {error}
                    </div>
                )}
                
                <form onSubmit={handleRegister}>
                    <input 
                        type="text" 
                        className="form-input" 
                        placeholder="Full Name" 
                        value={name} 
                        onChange={(e) => setName(e.target.value)} 
                        disabled={loading}
                        required 
                    />
                    <input 
                        type="email" 
                        className="form-input" 
                        placeholder="Email Address" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        disabled={loading}
                        required 
                    />
                    <input 
                        type="text" 
                        className="form-input" 
                        placeholder="Phone Number (e.g. +923095054011)" 
                        value={phone} 
                        onChange={(e) => setPhone(e.target.value)} 
                        disabled={loading}
                        required 
                    />
                    <input 
                        type="password" 
                        className="form-input" 
                        placeholder="Password (Min. 6 characters)" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        disabled={loading}
                        required 
                    />
                    
                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Creating Staging Profile...' : 'Sign Up'}
                    </button>
                </form>
                
                <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px' }}>
                    Already have an account? <Link to="/login" style={{ color: '#0066cc', textDecoration: 'none' }}>Log In</Link>
                </div>
            </div>
        </div>
    );
};

export default RegisterPage;