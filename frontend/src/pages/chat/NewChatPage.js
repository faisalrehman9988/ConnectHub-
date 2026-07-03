import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getToken, removeToken } from '../../utils/tokenHelper';
import '../../App.css';

const API_URL = 'http://localhost/ConnectHub/backend/api';

const NewChatPage = () => {
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(null);
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const loadData = async () => {
            const token = getToken();
            if (!token) {
                window.location.href = '/login';
                return;
            }

            try {
                const profileResponse = await fetch(`${API_URL}/get-profile.php`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const profileData = await profileResponse.json();

                if (profileData.status !== 'success') {
                    removeToken();
                    window.location.href = '/login';
                    return;
                }

                const signedInUser = {
                    id: profileData.profile.id,
                    name: profileData.profile.name
                };
                setCurrentUser(signedInUser);

                const usersResponse = await fetch(`${API_URL}/users.php`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const usersData = await usersResponse.json();

                if (usersData.status === 'success') {
                    const visibleUsers = Array.isArray(usersData.users)
                        ? usersData.users.filter((user) => parseInt(user.id) !== parseInt(signedInUser.id))
                        : [];
                    setUsers(visibleUsers);
                }
            } catch (err) {
                setError('Unable to load contacts.');
            }
        };

        loadData();
    }, []);

    const filteredUsers = users.filter((user) =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="chat-page-shell single-panel">
            <main className="new-chat-panel">
                <div className="chat-page-topbar">
                    <div>
                        <span className="chat-page-label">ConnectHub</span>
                        <h2>New Chat</h2>
                    </div>
                    <div className="chat-page-actions">
                        <Link className="chat-page-link muted back-link" to="/dashboard">Back to Dashboard</Link>
                        <Link className="chat-page-link" to="/group-chat">Group</Link>
                    </div>
                </div>

                <input
                    className="chat-search-input"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search by name or email"
                />

                {error && <div className="chat-error">{error}</div>}

                <div className="new-chat-list">
                    {filteredUsers.map((user) => (
                        <button
                            type="button"
                            className="new-chat-contact"
                            key={user.id}
                            onClick={() => navigate(`/chat?userId=${user.id}`)}
                        >
                            <span className="chat-user-avatar">{user.name.charAt(0).toUpperCase()}</span>
                            <span>
                                <strong>{user.name}</strong>
                                <small>{user.email}</small>
                            </span>
                            <span className="new-chat-start">Start</span>
                        </button>
                    ))}
                    {currentUser && filteredUsers.length === 0 && (
                        <div className="chat-empty-note">
                            <p>No contacts found</p>
                            <Link className="chat-page-link muted inline-back-link" to="/dashboard">Back to Dashboard</Link>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default NewChatPage;
