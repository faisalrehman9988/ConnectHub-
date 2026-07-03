import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getToken, removeToken } from '../../utils/tokenHelper';
import '../../App.css';

const API_URL = 'http://localhost/ConnectHub/backend/api';

const ChatScreen = () => {
    const [searchParams] = useSearchParams();
    const [currentUser, setCurrentUser] = useState(null);
    const [users, setUsers] = useState([]);
    const [activeUser, setActiveUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageText, setMessageText] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState('');
    const messageEndRef = useRef(null);

    useEffect(() => {
        const loadProfile = async () => {
            const token = getToken();
            if (!token) {
                window.location.href = '/login';
                return;
            }

            try {
                const response = await fetch(`${API_URL}/get-profile.php`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const data = await response.json();

                if (data.status === 'success') {
                    setCurrentUser({
                        id: data.profile.id,
                        name: data.profile.name
                    });
                } else {
                    removeToken();
                    window.location.href = '/login';
                }
            } catch (err) {
                setError('Unable to load your profile.');
            }
        };

        loadProfile();
    }, []);

    useEffect(() => {
        if (!currentUser?.id) return;

        const loadUsers = async () => {
            const token = getToken();
            try {
                const response = await fetch(`${API_URL}/users.php`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const data = await response.json();

                if (data.status === 'success') {
                    const visibleUsers = Array.isArray(data.users)
                        ? data.users.filter((user) => parseInt(user.id) !== parseInt(currentUser.id))
                        : [];
                    setUsers(visibleUsers);

                    const requestedUserId = searchParams.get('userId');
                    const nextActiveUser = requestedUserId
                        ? visibleUsers.find((user) => parseInt(user.id) === parseInt(requestedUserId))
                        : visibleUsers[0];

                    setActiveUser((previous) => previous || nextActiveUser || null);
                }
            } catch (err) {
                setError('Unable to load users.');
            }
        };

        loadUsers();
    }, [currentUser, searchParams]);

    useEffect(() => {
        if (!currentUser?.id || !activeUser?.id) return;

        const loadMessages = async () => {
            const token = getToken();
            try {
                const response = await fetch(
                    `${API_URL}/messages.php?sender_id=${currentUser.id}&receiver_id=${activeUser.id}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                const data = await response.json();

                if (data.status === 'success') {
                    setMessages(Array.isArray(data.messages) ? data.messages : []);
                }
            } catch (err) {
                setError('Unable to load messages.');
            }
        };

        loadMessages();
        const interval = setInterval(loadMessages, 2000);
        return () => clearInterval(interval);
    }, [currentUser, activeUser]);

    useEffect(() => {
        messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (event) => {
        event.preventDefault();
        const text = messageText.trim();
        if (!text || !currentUser?.id || !activeUser?.id) return;

        const token = getToken();
        try {
            const response = await fetch(`${API_URL}/send-message.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    sender_id: currentUser.id,
                    receiver_id: activeUser.id,
                    message: text
                })
            });
            const data = await response.json();

            if (data.status === 'success') {
                setMessages((previous) => [
                    ...previous,
                    {
                        id: Date.now(),
                        sender_id: currentUser.id,
                        receiver_id: activeUser.id,
                        message: text,
                        created_at: new Date().toISOString()
                    }
                ]);
                setMessageText('');
            } else {
                setError(data.message || 'Message was not sent.');
            }
        } catch (err) {
            setError('Message was not sent.');
        }
    };

    const filteredUsers = users.filter((user) =>
        user.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="chat-page-shell">
            <aside className="chat-page-sidebar">
                <div className="chat-page-topbar">
                    <div>
                        <span className="chat-page-label">ConnectHub</span>
                        <h2>Chats</h2>
                    </div>
                    <Link className="chat-page-link" to="/new-chat">New</Link>
                </div>

                <input
                    className="chat-search-input"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search users"
                />

                <div className="chat-user-list">
                    {filteredUsers.map((user) => (
                        <button
                            type="button"
                            key={user.id}
                            className={`chat-user-button ${activeUser?.id === user.id ? 'is-active' : ''}`}
                            onClick={() => setActiveUser(user)}
                        >
                            <span className="chat-user-avatar">{user.name.charAt(0).toUpperCase()}</span>
                            <span>{user.name}</span>
                        </button>
                    ))}
                    {filteredUsers.length === 0 && (
                        <div className="chat-empty-note">No users found</div>
                    )}
                </div>
            </aside>

            <main className="chat-page-main">
                {activeUser ? (
                    <>
                        <header className="chat-page-header">
                            <div className="chat-user-avatar large">{activeUser.name.charAt(0).toUpperCase()}</div>
                            <div>
                                <h3>{activeUser.name}</h3>
                                <p>Direct message</p>
                            </div>
                        </header>

                        {error && <div className="chat-error">{error}</div>}

                        <section className="chat-message-panel">
                            {messages.map((message, index) => {
                                const isMe = parseInt(message.sender_id) === parseInt(currentUser.id);
                                return (
                                    <div key={message.id || index} className={`message-row ${isMe ? 'msg-me' : 'msg-them'}`}>
                                        <div className="message-bubble">
                                            <div className="msg-meta">{isMe ? 'Me' : activeUser.name}</div>
                                            <div className="msg-text">{message.message}</div>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messageEndRef} />
                        </section>

                        <form className="chat-input-bar" onSubmit={handleSendMessage}>
                            <input
                                value={messageText}
                                onChange={(event) => setMessageText(event.target.value)}
                                placeholder={`Write a message to ${activeUser.name}...`}
                            />
                            <button type="submit" aria-label="Send message">Send</button>
                        </form>
                    </>
                ) : (
                    <div className="empty-chat-placeholder">
                        <h3>Select a user</h3>
                        <p>Pick someone from the list to start chatting.</p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default ChatScreen;
