import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const OTPVerifyPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    
    // Fallback defaults if routed directly or page refreshed
    const [email, setEmail] = useState(location.state?.email || '');
    const [phone, setPhone] = useState(location.state?.phone || '');
    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleVerify = async (e) => {
        e.preventDefault();
        
        if (!email) {
            setError('Missing verification context. Please enter your registration email.');
            return;
        }
        if (!otp || otp.length < 6) {
            setError('Please enter a valid 6-digit verification code.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await fetch('http://localhost/ConnectHub/backend/api/verify-otp.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, email, code: otp }) 
            });
            
            const data = await response.json();
            
            if (data.status === 'success') {
                alert('Account successfully verified! Moving to login.');
                navigate('/login');
            } else {
                setError(data.message || 'The verification code you entered is invalid.');
            }
        } catch (err) {
            setError('Could not establish connection to the verification backend.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <h2>Account Verification</h2>
                
                {error && <div style={{ color: 'red', marginBottom: '12px', fontSize: '14px' }}>{error}</div>}
                
                <form onSubmit={handleVerify}>
                    {/* If page context was lost on refresh, show email field so validation doesn't break */}
                    {!location.state?.email && (
                        <input 
                            type="email"
                            className="form-input"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Confirm your email address"
                            required
                        />
                    )}
                    
                    <p style={{ fontSize: '13px', color: '#666', marginBottom: '15px' }}>
                        Verifying record for: <strong>{email || 'your registration profile'}</strong>
                    </p>

                    <input 
                        type="text"
                        className="form-input" 
                        value={otp} 
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} 
                        placeholder="Enter 6-digit code" 
                        maxLength={6}
                        disabled={loading}
                        required
                        style={{ textAlign: 'center', fontSize: '18px', letterSpacing: '2px' }}
                    />
                    
                    <button type="submit" className="btn-primary" disabled={loading}>
                        {loading ? 'Verifying...' : 'Complete Registration'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default OTPVerifyPage;