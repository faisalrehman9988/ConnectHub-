import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../../api/usersAPI';
import { setToken, removeToken } from '../../utils/tokenHelper';

const DRIFT_MESSAGES = [
    { t: "hey, you free this weekend?", c: "them" },
    { t: "just sent the files over 📎", c: "me" },
    { t: "omw, 5 mins!", c: "them" },
    { t: "that meeting got moved to 3", c: "them" },
    { t: "sounds good, see you there", c: "me" },
    { t: "loved the new mockups", c: "them" },
    { t: "can you review this real quick?", c: "me" },
    { t: "on it now", c: "them" },
];

const DRIFT_POSITIONS = [
    { top: '6%', left: '8%' }, { top: '16%', right: '8%' }, { top: '28%', left: '12%' },
    { top: '38%', right: '6%' }, { top: '50%', left: '8%' }, { top: '10%', left: '45%' },
    { top: '34%', left: '42%' }, { top: '58%', right: '14%' }
];

// All styling for this page lives here so the component is self-contained.
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap');

.chub-auth-page-bg {
    font-family: 'Inter', sans-serif;
    background: #2C6FCE;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
}

.chub-auth-wrapper {
    width: 100%;
    max-width: 980px;
    min-height: 600px;
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 40px 80px -20px rgba(0, 0, 0, 0.5);
    margin: 40px auto;
}

.chub-stage {
    position: relative;
    background: linear-gradient(180deg, #4A8DE8 0%, #2C6FCE 100%);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 40px;
    min-height: 600px;
}

.chub-bubble-field {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 140px;
}

.chub-stage-brandmark {
    position: absolute;
    margin-bottom: 50px;
    top: 40px;
    padding:10px;
   background: linear-gradient(90deg, #2563EB, #1E3A8A);
color: white;
    border-radius:10px;
    width:auto;
    left: 40px;
    font-family: 'Fraunces', serif;
    font-weight: 500;
    font-size: 22px;
    
    letter-spacing: -0.02em;
    z-index: 5;
}

.chub-stage-brandmark span {
    color: #eceef1;
}

.chub-bubble {
    position: absolute;
    padding: 10px 16px;
    border-radius: 16px;
    font-size: 13.5px;
    line-height: 1.4;
    max-width: 220px;
    opacity: 0;
    animation: drift 9s ease-in infinite;
}

.chub-bubble.them {
    background: #1E4FA0;
    color: #DCEAFF;
    border-bottom-left-radius: 4px;
}

.chub-bubble.me {
    background: #FFFFFF;
    color: #1E4FA0;
    border-bottom-right-radius: 4px;
}

@keyframes drift {
    0% { opacity: 0; transform: translateY(20px); }
    10% { opacity: 1; transform: translateY(0); }
    85% { opacity: 1; }
    100% { opacity: 0; transform: translateY(-30px); }
}

.chub-stage-caption {
    position: relative;
    z-index: 5;
    font-family: 'Fraunces', serif;
    font-weight: 400;
    font-size: 27px;
    line-height: 1.3;
    background: linear-gradient(90deg, #2563EB, #1E3A8A);
color: white;
    max-width: 360px;
    margin-bottom:40px;
    border-radius:10px;
    padding:10px
}

.chub-stage-caption span {
    color: #eaf3f0de;
      font-family: 'Fraunces', serif;
      font-weight:500;
  
}

.chub-panel {
    background: #F4F8FE;
    padding: 56px 52px;
    display: flex;
    flex-direction: column;
    justify-content: center;
}

.chub-panel-eyebrow {
    font-size: 13px;
    color: #6B82A8;
    margin-bottom: 6px;
}

.chub-panel-title {
    font-family: 'Fraunces', serif;
    font-weight: 500;
    font-size: 28px;
    color: #122B52;
    margin-bottom: 32px;
    letter-spacing: -0.01em;
}

.chub-field-group {
    margin-bottom: 18px;
}

.chub-field-label {
    display: block;
    font-size: 12.5px;
    font-weight: 500;
    color: #4A5E80;
    margin-bottom: 6px;
}

.chub-field-input {
    width: 100%;
    padding: 12px 14px;
    border-radius: 10px;
    border: 1.5px solid #D5E3F7;
    background: #FFFFFF;
    font-size: 14.5px;
    font-family: 'Inter', sans-serif;
    color: #122B52;
    outline: none;
    transition: border-color 0.15s ease;
}

.chub-field-input::placeholder {
    color: #9FB3D1;
}

.chub-field-input:focus {
    border-color: #3D8BF2;
}

.chub-row-between {
    display: flex;
    justify-content: flex-end;
    margin: -8px 0 22px;
}

.chub-link-quiet {
    font-size: 12.5px;
    color: #6B82A8;
    text-decoration: none;
}

.chub-link-quiet:hover {
    color: #2C6FCE;
}

.chub-btn-primary {
    width: 100%;
    padding: 13px;
    border-radius: 10px;
    border: none;
    background: #122B52;
    color: #F4F8FE;
    font-size: 14.5px;
    font-weight: 500;
    font-family: 'Inter', sans-serif;
    cursor: pointer;
    transition: background 0.15s ease;
}

.chub-btn-primary:hover {
    background: #1E4FA0;
}

.chub-error-text {
    background: #FCE9E9;
    color: #B23A3A;
    font-size: 13px;
    padding: 10px 12px;
    border-radius: 8px;
    margin-bottom: 16px;
}

.chub-panel-footer {
    margin-top: 24px;
    text-align: center;
    font-size: 13.5px;
    color: #6B82A8;
}

.chub-panel-footer a {
    color: #122B52;
    font-weight: 500;
    text-decoration: none;
    border-bottom: 1px solid #2C6FCE;
}

@media (max-width: 760px) {
    .chub-auth-wrapper {
        grid-template-columns: 1fr;
    }
    .chub-stage {
        display: none;
    }
}
`;

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const bubbleFieldRef = useRef(null);

    // inject the page's styles once on mount, clean up on unmount
    useEffect(() => {
        const styleTag = document.createElement('style');
        styleTag.setAttribute('data-login-page-styles', 'true');
        styleTag.innerHTML = STYLES;
        document.head.appendChild(styleTag);
        return () => { document.head.removeChild(styleTag); };
    }, []);

    // mount the drifting message bubbles
    useEffect(() => {
        const field = bubbleFieldRef.current;
        if (!field) return;

        DRIFT_MESSAGES.forEach((m, i) => {
            const el = document.createElement('div');
            el.className = `chub-bubble ${m.c}`;
            el.textContent = m.t;
            const pos = DRIFT_POSITIONS[i];
            Object.keys(pos).forEach((k) => { el.style[k] = pos[k]; });
            el.style.animationDelay = `${i * 1.1}s`;
            field.appendChild(el);
        });

        return () => { field.innerHTML = ''; };
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const data = await loginUser(email, password);
            if (data.status === 'success') {

                // Check if this exact user is already logged in on another tab
                const activeUser = localStorage.getItem('connecthub_active_user');
                if (activeUser) {
                    try {
                        const parsed = JSON.parse(activeUser);
                        if (String(parsed.id) === String(data.user.id)) {
                            setError('You are already logged in on another tab. Please use that tab or close it first.');
                            return;
                        }
                    } catch (_) {
                        localStorage.removeItem('connecthub_active_user');
                    }
                }

                setToken(data.token);

                if (data.user) {
                    localStorage.setItem('connecthub_active_user', JSON.stringify({
                        id: data.user.id,
                        name: data.user.name
                    }));
                    sessionStorage.setItem('user', JSON.stringify({
                        id: data.user.id,
                        name: data.user.name
                    }));
                }

                navigate('/dashboard');

            } else {
                setError(data.message || 'Invalid credentials');
            }
        } catch (err) {
            setError(`Network Error: ${err.message}`);
        }
    };

    return (
        <div className="chub-auth-page-bg">
            <div className="chub-stage-brandmark">CONNECT<span>HUB</span></div>
            <div className="chub-auth-wrapper">
                <div className="chub-stage">
                    
                    <div className="chub-bubble-field" ref={bubbleFieldRef} />
                    <div className="chub-stage-caption">
                        Start Every conversation,<br />
                        with the
                        <span> CONNECTHUB.</span>
                    </div>
                </div>

                <div className="chub-panel">
                    <div className="chub-panel-eyebrow">Welcome back</div>
                    <div className="chub-panel-title">Log in to ConnectHub</div>

                    {error && <div className="chub-error-text">{error}</div>}

                    <form onSubmit={handleSubmit} autoComplete="off">
                        <div className="chub-field-group">
                            <label className="chub-field-label">Email address</label>
                            <input
                                type="email"
                                className="chub-field-input"
                                placeholder="name@company.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                readOnly
                                onFocus={(e) => e.target.removeAttribute('readonly')}
                                required
                            />
                        </div>
                        <div className="chub-field-group">
                            <label className="chub-field-label">Password</label>
                            <input
                                type="password"
                                className="chub-field-input"
                                placeholder="••••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                readOnly
                                onFocus={(e) => e.target.removeAttribute('readonly')}
                                required
                            />
                        </div>
                        <div className="chub-row-between">
                            <Link to="/forgot-password" className="chub-link-quiet">Forgot password?</Link>
                        </div>
                        <button type="submit" className="chub-btn-primary">Log in</button>
                    </form>

                    <div className="chub-panel-footer">
                        Don't have an account?{' '}
                        <Link to="/register">Create one</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
