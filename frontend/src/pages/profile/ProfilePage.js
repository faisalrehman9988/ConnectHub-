import React, { useState, useEffect } from 'react';
import '../../App.css'; 
import { getToken } from '../../utils/tokenHelper';

const ProfilePage = () => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Form input state management variables
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [profileLogo, setProfileLogo] = useState('');
    const [isUploadingLogo, setIsUploadingLogo] = useState(false);

    useEffect(() => {
        const fetchUserProfile = async () => {
            // Retrieve your active session login authentication storage token
            const token = getToken();
            
            if (!token) {
                setError('No authorization token found. Please log in.');
                setLoading(false);
                return;
            }

            try {
                const response = await fetch('http://localhost/ConnectHub/backend/api/get-profile.php', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                const data = await response.json();

                if (data.status === 'success') {
                    setProfile(data.profile);
                    setName(data.profile.name);
                    setPhone(data.profile.phone || '');
                    // Logo now comes from the server, not localStorage
                    setProfileLogo(data.profile.profile_logo || '');
                } else {
                    setError(data.message || 'Failed to sync profile details.');
                }
            } catch (err) {
                console.error("Profile payload sync crash:", err);
                setError('Could not connect to the server environment.');
            } finally {
                setLoading(false);
            }
        };

        fetchUserProfile();
    }, []);

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setSuccessMessage('');
        setError('');

        const token = getToken();

        try {
            const response = await fetch('http://localhost/ConnectHub/backend/api/update-profile.php', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, phone })
            });

            const data = await response.json();

            if (data.status === 'success') {
                setSuccessMessage('Profile information saved successfully!');
                setProfile((previous) => ({ ...previous, name, phone }));
                
                // Keep local session details updated
                const savedUser = localStorage.getItem('user');
                if (savedUser) {
                    const parsed = JSON.parse(savedUser);
                    localStorage.setItem('user', JSON.stringify({ ...parsed, name }));
                }
                // Logo is already saved server-side as soon as it's selected, no localStorage needed
            } else {
                setError(data.message || 'Failed to write profile record properties.');
            }
        } catch (err) {
            setError('Server transmission error updating record details.');
        }
    };

    const handleLogoChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setError('Please select an image file for the logo.');
            return;
        }

        setError('');
        setIsUploadingLogo(true);

        const token = getToken();
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch('http://localhost/ConnectHub/backend/api/upload-profile-logo.php', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (data.status === 'success') {
                setProfileLogo(data.profile_logo);
                setSuccessMessage('Profile photo updated successfully!');
            } else {
                setError(data.message || 'Failed to upload profile photo.');
            }
        } catch (err) {
            console.error(err);
            setError('Server error while uploading profile photo.');
        } finally {
            setIsUploadingLogo(false);
            event.target.value = '';
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>Loading account layout fields...</div>;

    return (
        <div className="auth-wrapper">
            <div className="auth-card" style={{ maxWidth: '440px' }}>
                <h2 className="auth-title">Account Profile</h2>
                
                {error && <p className="error-text">{error}</p>}
                {successMessage && <p style={{ color: '#28a745', fontSize: '13px', textAlign: 'center', marginBottom: '12px', fontWeight: '500' }}>{successMessage}</p>}

                {profile && (
                    <form onSubmit={handleUpdateProfile}>
                        <div className="profile-logo-editor">
                            <div className="profile-logo-preview">
                                {profileLogo ? (
                                    <img src={profileLogo} alt="Profile logo preview" />
                                ) : (
                                    <span>{name ? name.charAt(0).toUpperCase() : 'U'}</span>
                                )}
                            </div>
                            <label className="profile-logo-button">
                                {isUploadingLogo ? 'Uploading...' : 'Change Logo'}
                                <input type="file" accept="image/*" onChange={handleLogoChange} disabled={isUploadingLogo} />
                            </label>
                        </div>

                        <div style={{ marginBottom: '14px' }}>
                            <label style={{ fontSize: '12px', fontWeight: '600', color: '#666', display: 'block', marginBottom: '4px' }}>Email Address</label>
                            <input 
                                type="text" 
                                className="form-input" 
                                value={profile.email} 
                                disabled 
                                style={{ background: '#f5f5f5', color: '#888', cursor: 'not-allowed' }}
                            />
                        </div>

                        <div style={{ marginBottom: '14px' }}>
                            <label style={{ fontSize: '12px', fontWeight: '600', color: '#666', display: 'block', marginBottom: '4px' }}>Display Name</label>
                            <input 
                                type="text" 
                                className="form-input" 
                                value={name} 
                                onChange={(e) => setName(e.target.value)}
                                required 
                            />
                        </div>

                        <div style={{ marginBottom: '14px' }}>
                            <label style={{ fontSize: '12px', fontWeight: '600', color: '#666', display: 'block', marginBottom: '4px' }}>Phone Number</label>
                            <input 
                                type="text" 
                                className="form-input" 
                                value={phone} 
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </div>

                        <div style={{ marginBottom: '20px', padding: '10px', background: '#f8fafc', borderRadius: '4px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '12px', color: '#475569', fontWeight: '500' }}>Verification Status:</span>
                            <span style={{ 
                                fontSize: '11px', 
                                padding: '3px 8px', 
                                borderRadius: '12px', 
                                fontWeight: 'bold',
                                color: parseInt(profile.phone_verified) === 1 ? '#15803d' : '#b91c1c',
                                background: parseInt(profile.phone_verified) === 1 ? '#dcfce7' : '#fee2e2'
                            }}>
                                {parseInt(profile.phone_verified) === 1 ? 'Verified ✓' : 'Unverified'}
                            </span>
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button type="submit" className="btn-primary" style={{ flex: 1 }}>Save Changes</button>
                            <button 
                                type="button" 
                                className="btn-primary" 
                                style={{ flex: 1, backgroundColor: '#6c757d' }}
                                onClick={() => window.location.href = '/dashboard'}
                            >
                                Back to Chat
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ProfilePage;