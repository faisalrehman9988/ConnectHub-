import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getToken, removeToken } from '../../utils/tokenHelper';
import '../../App.css';
import EmojiPicker from 'emoji-picker-react';   

const getSeenStorageKey = (userId) => `connecthub_seen_messages_${userId}`;

const getMessageKey = (message) => {
    if (!message) return '';
    return String(message.id || `${message.sender_id}-${message.created_at}-${message.message}`);
};

const FileIcon = () => (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="#4a90c4">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM6 20V4h5v7h7v9H6z"/>
    </svg>
);

const DashboardPage = () => {
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [profileLogo, setProfileLogo] = useState('');
    const [users, setUsers] = useState([]);
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [messageText, setMessageText] = useState('');
    const [messages, setMessages] = useState([]);
    const [unreadTrackers, setUnreadTrackers] = useState({});
    const [lastMessages, setLastMessages] = useState({});
    const [unreadCounts, setUnreadCounts] = useState({});
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedFiles, setSelectedFiles] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [showMenu, setShowMenu] = useState(false);

    // WhatsApp-style sidebar UI state
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [activeFilter, setActiveFilter] = useState('All');

    const messageEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const seenMessageKeysRef = useRef({});
    const usersRef = useRef([]);
    const activeChatUserRef = useRef(null);
    // New refs
    const messagesContainerRef = useRef(null);
    const isNearBottomRef = useRef(true);
    const prevMessagesLengthRef = useRef(0);
    // Ref for the message textarea (used to auto-grow / reset height)
    const messageInputRef = useRef(null);

    useEffect(() => { usersRef.current = users; }, [users]);
    useEffect(() => { activeChatUserRef.current = activeChatUser; }, [activeChatUser]);

    const rememberSeenMessage = useCallback((userId, message) => {
        const messageKey = getMessageKey(message);
        if (!userId || !messageKey) return;
        seenMessageKeysRef.current = { ...seenMessageKeysRef.current, [userId]: messageKey };
        if (currentUser?.id) {
            sessionStorage.setItem(getSeenStorageKey(currentUser.id), JSON.stringify(seenMessageKeysRef.current));
        }
    }, [currentUser]);

    useEffect(() => {
        const handleStorageChange = (e) => {
            if (e.key === 'connecthub_active_user' && !e.newValue) {
                removeToken();
                sessionStorage.removeItem('user');
                window.location.href = '/login';
            }
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    // Close profile menu when clicking outside of it
   // Close profile menu when clicking outside of it
    useEffect(() => {
        if (!showProfileMenu) return;
        const closeMenu = () => setShowProfileMenu(false);
        document.addEventListener('click', closeMenu);
        return () => document.removeEventListener('click', closeMenu);
    }, [showProfileMenu]);

    // ← ADD IT HERE
    // Close emoji picker when clicking outside of it
    useEffect(() => {
        if (!showEmojiPicker) return;
        const closePicker = () => setShowEmojiPicker(false);
        document.addEventListener('click', closePicker);
        return () => document.removeEventListener('click', closePicker);
    }, [showEmojiPicker]);

    // 1. Fetch profile
    useEffect(() => {
        const fetchMyProfile = async () => {
            const token = getToken();
            if (!token) { window.location.href = '/login'; return; }
            try {
                const response = await fetch('http://localhost/ConnectHub/backend/api/get-profile.php', {
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                });
                const data = await response.json();
                if (data.status === 'success') {
                    setCurrentUser({ id: data.profile.id, name: data.profile.name });
                    setProfileLogo(data.profile.profile_logo || '');
                    const saved = sessionStorage.getItem(getSeenStorageKey(data.profile.id));
                    seenMessageKeysRef.current = saved ? JSON.parse(saved) : {};
                } else {
                    removeToken();
                    window.location.href = '/login';
                }
            } catch (err) { console.error(err); }
        };
        fetchMyProfile();
    }, []);

    // 2. Fetch users
    useEffect(() => {
        if (!currentUser?.id) return;
        const fetchUsers = async () => {
            const token = getToken();
            try {
                const res = await fetch(`http://localhost/ConnectHub/backend/api/users.php?current_user_id=${currentUser.id}`, {
                    method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!res.ok) return;
                const data = await res.json();
                if (data.status === 'success' && Array.isArray(data.users)) {
                    const visible = data.users.filter(u => parseInt(u.id) !== parseInt(currentUser.id));
                    if (visible.length > 0) setUsers(visible);
                }
            } catch (err) { console.error(err); }
        };
        fetchUsers();
        const interval = setInterval(fetchUsers, 4000);
        return () => clearInterval(interval);
    }, [currentUser]);

    // 2b. Heartbeat — tells backend "I'm still here" every 10s so is_online stays accurate.
    // Fires immediately on login/mount, then every 10s while the dashboard is open.
    useEffect(() => {
        if (!currentUser?.id) return;
        const sendHeartbeat = async () => {
            const token = getToken();
            try {
                await fetch('http://localhost/ConnectHub/backend/api/heartbeat.php', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            } catch (_) {}
        };
        sendHeartbeat();
        const interval = setInterval(sendHeartbeat, 10000);
        return () => clearInterval(interval);
    }, [currentUser]);

    // 3. Fetch messages
    useEffect(() => {
        if (!activeChatUser || !currentUser?.id) return;
        const fetchMessages = async () => {
            const token = getToken();
            try {
                const res = await fetch(`http://localhost/ConnectHub/backend/api/messages.php?sender_id=${currentUser.id}&receiver_id=${activeChatUser.id}`, {
                    method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (data.status === 'success') {
                    const msgs = Array.isArray(data.messages) ? data.messages : [];
                    setMessages(msgs);
                    const last = msgs[msgs.length - 1];
                    if (last) {
                        const isFromThem = parseInt(last.sender_id) === parseInt(activeChatUser.id);
                        const previewText = last.file_type ? '📎 Sent a file' : last.message;
                        const previewTime = new Date(last.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        setLastMessages(prev => ({
                            ...prev,
                            [activeChatUser.id]: { text: `${isFromThem ? '' : 'You: '}${previewText}`, time: previewTime, createdAt: last.created_at }
                        }));
                    }
                    if (last && parseInt(last.sender_id) === parseInt(activeChatUser.id)) {
                        rememberSeenMessage(activeChatUser.id, last);
                    }
                }
            } catch (err) { console.error(err); }
        };
        fetchMessages();
        const interval = setInterval(fetchMessages, 2000);
        return () => clearInterval(interval);
    }, [activeChatUser, currentUser, rememberSeenMessage]);

    // 4. Background watcher — tracks last message (read or unread) for every contact, plus unread state
    useEffect(() => {
        if (!currentUser?.id) return;
        const check = async () => {
            const token = getToken();
            const curUsers = usersRef.current;
            const curActive = activeChatUserRef.current;
            if (!curUsers.length) return;
            curUsers.forEach(async (user) => {
                try {
                    const res = await fetch(`http://localhost/ConnectHub/backend/api/messages.php?sender_id=${currentUser.id}&receiver_id=${user.id}`, {
                        method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const data = await res.json();
                    if (data.status === 'success' && data.messages.length > 0) {
                        const last = data.messages[data.messages.length - 1];
                        const isFromThem = parseInt(last.sender_id) === parseInt(user.id);
                        const previewText = last.file_type ? '📎 Sent a file' : last.message;
                        const previewTime = new Date(last.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        const prefix = isFromThem ? '' : 'You: ';

                        // Always keep a "last message" preview, regardless of read/unread state
                        setLastMessages(prev => ({
                            ...prev,
                            [user.id]: { text: `${prefix}${previewText}`, time: previewTime, createdAt: last.created_at }
                        }));

                        if (curActive && curActive.id === user.id) return; // open chat marks itself read elsewhere

                        if (isFromThem) {
                            const key = getMessageKey(last);
                            if (seenMessageKeysRef.current[user.id] === key) return;
                            setUnreadTrackers(prev => ({
                                ...prev,
                                [user.id]: { messageKey: key, text: previewText, time: previewTime }
                            }));
                            // Bump an unread counter so the sidebar can show a real count, not just a dot
                            setUnreadCounts(prev => ({
                                ...prev,
                                [user.id]: prev[user.id] && prev[user.id].lastKey === key
                                    ? prev[user.id]
                                    : { count: (prev[user.id]?.count || 0) + 1, lastKey: key }
                            }));
                        }
                    }
                } catch (_) {}
            });
        };
        check();
        const interval = setInterval(check, 3000);
        return () => clearInterval(interval);
    }, [currentUser]);

   // NEW — only scroll if the user is already near the bottom
useEffect(() => {
    if (isNearBottomRef.current) {
        messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
}, [messages]);

// Track whether the user is scrolled near the bottom
useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const handleScroll = () => {
        const { scrollTop, scrollHeight, clientHeight } = container;
        isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 120;
    };
    container.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => container.removeEventListener('scroll', handleScroll);
}, [activeChatUser]);

// Reset to "pinned to bottom" whenever a new chat is opened
useEffect(() => {
    isNearBottomRef.current = true;
}, [activeChatUser]);

    // File handling
    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files);
        if (!files.length) return;
        setUploadError('');
        const allowed = ['jpg','jpeg','png','gif','webp','pdf','doc','docx','xls','xlsx','txt'];
        files.forEach(file => {
            const ext = file.name.split('.').pop().toLowerCase();
            if (!allowed.includes(ext)) { setUploadError(`"${file.name}" is not allowed.`); return; }
            if (file.size > 10 * 1024 * 1024) { setUploadError(`"${file.name}" exceeds 10MB.`); return; }
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (ev) => setSelectedFiles(prev => [...prev, { file, type: 'image', preview: ev.target.result, name: file.name }]);
                reader.readAsDataURL(file);
            } else {
                setSelectedFiles(prev => [...prev, { file, type: 'document', preview: null, name: file.name }]);
            }
        });
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleRemoveFile = (index) => setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    const handleCancelAllFiles = () => { setSelectedFiles([]); setUploadError(''); if (fileInputRef.current) fileInputRef.current.value = ''; };

    const uploadSingleFile = async (fileObj, token) => {
        const formData = new FormData();
        formData.append('file', fileObj.file);
        const res = await fetch('http://localhost/ConnectHub/backend/api/upload-file.php', {
            method: 'POST', headers: { 'Authorization': `Bearer ${token}` }, body: formData
        });
        return await res.json();
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!activeChatUser || !currentUser) return;
        if (!messageText.trim() && selectedFiles.length === 0) return;
        const token = getToken();

        if (selectedFiles.length > 0) {
            setIsUploading(true);
            setUploadError('');
            try {
                const results = await Promise.all(selectedFiles.map(f => uploadSingleFile(f, token)));
                const failed = results.find(r => r.status !== 'success');
                if (failed) { setUploadError(failed.message || 'Upload failed.'); setIsUploading(false); return; }
                const newMsgs = [];
                for (let i = 0; i < results.length; i++) {
                    const u = results[i];
                    const caption = i === 0 ? messageText.trim() : '';
                    const payload = { sender_id: currentUser.id, receiver_id: activeChatUser.id, message: caption, file_url: u.file_url, file_type: u.file_type, file_name: u.original_name };
                    const r = await fetch('http://localhost/ConnectHub/backend/api/send-message.php', {
                        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(payload)
                    });
                    const d = await r.json();
                    if (d.status === 'success') newMsgs.push({ id: Date.now() + i, sender_id: currentUser.id, message: caption, file_url: u.file_url, file_type: u.file_type, file_name: u.original_name, created_at: new Date().toISOString() });
                }
                setMessages(prev => [...prev, ...newMsgs]);
                setMessageText('');
                handleCancelAllFiles();
            } catch (err) { setUploadError('Upload failed. Please try again.'); }
            finally { setIsUploading(false); }
        } else {
            try {
                const payload = { sender_id: currentUser.id, receiver_id: activeChatUser.id, message: messageText.trim() };
                const res = await fetch('http://localhost/ConnectHub/backend/api/send-message.php', {
                    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (data.status === 'success') {
                    setMessages(prev => [...prev, { id: Date.now(), sender_id: currentUser.id, message: messageText.trim(), created_at: new Date().toISOString() }]);
                    setMessageText('');
                }
            } catch (err) { console.error(err); }
        }

        // Reset textarea height back to a single line after sending
        if (messageInputRef.current) {
            messageInputRef.current.style.height = 'auto';
        }
    };

    // Enter sends the message, Shift+Enter inserts a newline
    const handleMessageKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage(e);
        }
    };

    // Auto-grow the textarea as the user types multiple lines
    const handleMessageChange = (e) => {
        setMessageText(e.target.value);
        const el = e.target;
        el.style.height = 'auto';
        el.style.height = Math.min(el.scrollHeight, 120) + 'px';
    };
    const handleEmojiClick = (emojiData) => {
    const emoji = emojiData.emoji;
    const textarea = messageInputRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const newText = messageText.slice(0, start) + emoji + messageText.slice(end);
    setMessageText(newText);

    // Move cursor to right after the inserted emoji, and refocus
    setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
    }, 0);

    setShowEmojiPicker(false); // close picker after picking (optional — remove if you want it to stay open)
};

    const handleSelectChatUser = (user) => {
        const unread = unreadTrackers[user.id];
        if (unread?.messageKey) rememberSeenMessage(user.id, { id: unread.messageKey });
        setActiveChatUser(user);
        setUnreadTrackers(prev => { const u = { ...prev }; delete u[user.id]; return u; });
        setUnreadCounts(prev => { const u = { ...prev }; delete u[user.id]; return u; });
        handleCancelAllFiles();
    };

    const handleLogout = () => {
        removeToken();
        sessionStorage.removeItem('user');
        localStorage.removeItem('connecthub_active_user');
        window.location.href = '/login';
    };

    // Always reads the freshest is_online value from the `users` array (refreshed every 4s),
    // rather than trusting activeChatUser's snapshot from whenever it was clicked.
    const getLiveUser = (userId) => users.find(u => parseInt(u.id) === parseInt(userId));

    const renderMessageContent = (msg, isMe) => (
        <>
            {msg.file_type === 'image' && msg.file_url && (
                <div style={{ marginBottom: msg.message ? '6px' : '0' }}>
                    <a href={msg.file_url} target="_blank" rel="noopener noreferrer">
                        <img src={msg.file_url} alt="attachment" style={{ maxWidth: '220px', maxHeight: '200px', borderRadius: '8px', display: 'block', cursor: 'pointer' }} />
                    </a>
                </div>
            )}
            {msg.file_type === 'document' && msg.file_url && (
                <a href={msg.file_url} target="_blank" rel="noopener noreferrer" download={msg.file_name || 'file'}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: isMe ? 'rgba(255,255,255,0.2)' : '#f0f5fb', borderRadius: '8px', textDecoration: 'none', color: isMe ? '#fff' : '#3478a8', fontSize: '13px', fontWeight: '500', marginBottom: msg.message ? '6px' : '0', maxWidth: '220px' }}>
                    <FileIcon />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{msg.file_name || 'Download file'}</span>
                </a>
            )}
            {msg.message && <div className="msg-text" style={{ whiteSpace: 'pre-wrap' }}>{msg.message}</div>}
        </>
    );

    if (!currentUser) {
        return (
            <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: 'linear-gradient(160deg, #1a2b3c 0%, #234a68 55%, #2f6690 100%)' }}>
                <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)' }}>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '26px', fontWeight: 'bold', marginBottom: '8px', color: '#fff', letterSpacing: '0.04em' }}>CONNECTHUB</div>
                    <div>Loading...</div>
                </div>
            </div>
        );
    }

    // Derived list for filter tabs (All / Unread) + search, sorted by most recent activity
    const filteredUsers = users
        .filter(u => activeFilter === 'Unread' ? unreadTrackers[u.id] : true)
        .filter(u => u.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
        .slice()
        .sort((a, b) => {
            const aTime = lastMessages[a.id]?.createdAt;
            const bTime = lastMessages[b.id]?.createdAt;
            if (aTime && bTime) return new Date(bTime) - new Date(aTime);
            if (aTime) return -1;
            if (bTime) return 1;
            return 0;
        });

    return (

    <div className={`app-container ${activeChatUser ? 'chat-open' : ''}`}>

        {/* ── LEFT SIDEBAR — navy brand panel, matching the login screen ── */}

            {/* ── LEFT SIDEBAR — navy brand panel, matching the login screen ── */}
           <div className="control-sidebar">

                {/* Brand mark */}
                <div className="sidebar-brand">
                    <span className="sidebar-brand-badge">ConnectHub</span>
                </div>

                {/* Filter tabs — All / Unread / Groups */}
                <div className="sidebar-filter-tabs">
                    {['All', 'Unread', 'Groups'].map(tab => (
                        <button
                            key={tab}
                            className={`filter-tab ${activeFilter === tab ? 'active' : ''}`}
                            onClick={() => {
                                if (tab === 'Groups') { window.location.href = '/group-chat'; return; }
                                setActiveFilter(tab);
                            }}
                        >{tab}</button>
                    ))}
                </div>

                {/* Search bar — find a contact by name */}
                <div className="sidebar-search-wrap">
                    <span className="sidebar-search-icon">🔍</span>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search contacts..."
                        className="sidebar-search-input"
                    />
                </div>

                {/* User list */}
                <div className="user-list-card" style={{ flex: 1, overflowY: 'auto' }}>
                    <div className="user-list-content">
                        {filteredUsers.length === 0 ? (
                            <div className="no-users">
                                {searchQuery.trim() ? 'No contacts match your search' : (activeFilter === 'Unread' ? 'No unread chats' : 'No contacts yet')}
                            </div>
                        ) : (
                            filteredUsers.map((u) => {
                                const hasUnread = unreadTrackers[u.id];
                                const lastMsg = lastMessages[u.id];
                                const count = unreadCounts[u.id]?.count || 0;
                                const isOnline = parseInt(u.is_online) === 1;
                                return (
                                    <div
                                        key={u.id}
                                        className={`user-item-row ${activeChatUser?.id === u.id ? 'selected-user' : ''}`}
                                        onClick={() => handleSelectChatUser(u)}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                                            <div className="item-avatar" style={{ overflow: 'hidden', padding: 0 }}>
                                                {u.profile_logo
                                                    ? <img src={u.profile_logo} alt={u.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                                                    : u.name.charAt(0).toUpperCase()
                                                }
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div className="item-name" style={{ fontWeight: hasUnread ? '700' : '500' }}>{u.name}</div>
                                                {lastMsg && (
                                                    <div style={{
                                                        fontSize: '12px',
                                                        color: hasUnread ? 'var(--sidebar-accent)' : 'var(--sidebar-text-muted)',
                                                        fontWeight: hasUnread ? '600' : '400',
                                                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '1px'
                                                    }}>
                                                        {lastMsg.text}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
                                            {lastMsg && (
                                                <span style={{ fontSize: '10px', color: hasUnread ? 'var(--sidebar-accent)' : 'var(--sidebar-text-muted)', fontWeight: hasUnread ? '600' : '400' }}>
                                                    {lastMsg.time}
                                                </span>
                                            )}
                                            {count > 0 ? (
                                                <span style={{
                                                    minWidth: '18px', height: '18px', padding: '0 5px',
                                                    background: '#6db3e8', color: '#1a2b3c', borderRadius: '10px',
                                                    fontSize: '11px', fontWeight: '700', display: 'flex',
                                                    alignItems: 'center', justifyContent: 'center'
                                                }}>{count > 9 ? '9+' : count}</span>
                                            ) : (
                                                <span className={`status-dot ${isOnline ? 'online' : 'offline'}`}></span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Bottom profile strip — click to expand Edit/Logout */}
                <div style={{ position: 'relative', borderTop: '1px solid var(--sidebar-border)', flexShrink: 0 }}>
                    {showProfileMenu && (
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="sidebar-profile-menu"
                            style={{ position: 'absolute', bottom: '100%', left: '12px', marginBottom: '8px', zIndex: 10 }}
                        >
                            <button onClick={() => window.location.href = '/profile'}>Edit Profile</button>
                            <button className="danger" onClick={handleLogout}>Logout</button>
                        </div>
                    )}
                    <div
                        className="sidebar-profile-strip"
                        onClick={(e) => { e.stopPropagation(); setShowProfileMenu(prev => !prev); }}
                    >
                        <div className="avatar-placeholder" style={{ width: '38px', height: '38px', fontSize: '15px' }}>
                            {profileLogo
                                ? <img src={profileLogo} alt="avatar" className="profile-logo-image" />
                                : currentUser.name.charAt(0).toUpperCase()
                            }
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--sidebar-text-bright)' }}>{currentUser.name}</div>
                    </div>
                </div>
            </div>

            {/* ── MAIN CHAT AREA ── */}
           <div className="chat-main-area">
    {activeChatUser ? (
        <>
         {/* Header */}
            <div className="chat-room-header" style={{ display: 'flex', alignItems: 'center', width: '100%', position: 'relative' }}>

                {/* Back button — mobile only, returns to contact list */}
                <button className="chat-back-btn" onClick={() => setActiveChatUser(null)}>
                    ←
                </button>

                {/* 1. Avatar */}
                <div className="item-avatar" style={{ width: '40px', height: '40px', fontSize: '15px', overflow: 'hidden', padding: 0, flexShrink: 0 }}>
                    {activeChatUser.profile_logo
                        ? <img src={activeChatUser.profile_logo} alt={activeChatUser.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                        : activeChatUser.name.charAt(0).toUpperCase()
                    }
                </div>

                {/* 2. Name & Status Group */}
                <div style={{ marginLeft: '12px' }}>
                    <div className="chat-header-name">{activeChatUser.name}</div>
                    <div className="chat-header-status">
                        {parseInt(getLiveUser(activeChatUser.id)?.is_online) === 1 ? '● Online' : '○ Offline'}
                    </div>
                </div>

                {/* 3. Menu */}
                <div style={{ marginLeft: 'auto', position: 'relative' }}>
                    <div
                        className="chat-menu-trigger"
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowMenu(!showMenu);
                        }}
                    >
                        ⋮
                    </div>

                    {showMenu && (
                        <div className="chat-menu-dropdown">
                            <button
                                className="chat-menu-item-danger"
                                onClick={() => {
                                    if (window.confirm(`Are you sure you want to delete your entire chat history with ${activeChatUser.name}?`)) {
                                        // TODO: Put your API fetch or handler action here to drop database records
                                        console.log("Deleting chat history for contact ID:", activeChatUser.id);
                                    }
                                    setShowMenu(false);
                                }}
                            >
                                Delete Chat History
                            </button>
                        </div>
                    )}
                </div>

            </div>
                        {/* Messages */}<div className="messages-container" ref={messagesContainerRef}>
                            {messages.map((msg, index) => {
                                const isMe = parseInt(msg.sender_id) === parseInt(currentUser.id);
                                return (
                                    <div key={msg.id || index} className={`message-row ${isMe ? 'msg-me' : 'msg-them'}`}>
                                        <div className="message-bubble">
                                            <div className="msg-meta">{isMe ? 'Me' : activeChatUser.name}</div>
                                            {renderMessageContent(msg, isMe)}
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messageEndRef} />
                        </div>

                        {/* File preview bar */}
                        {selectedFiles.length > 0 && (
                            <div style={{ padding: '8px 16px', background: '#eef3fb', borderTop: '1px solid #dde8f0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                                    <span style={{ fontSize: '12px', color: '#4a90c4', fontWeight: '600' }}>
                                        {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} selected
                                    </span>
                                    <button onClick={handleCancelAllFiles} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e05252', fontSize: '12px', fontWeight: '600' }}>Remove all</button>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {selectedFiles.map((f, i) => (
                                        <div key={i} style={{ position: 'relative' }}>
                                            {f.type === 'image'
                                                ? <img src={f.preview} alt={f.name} style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '6px', border: '2px solid #bcd4ee' }} />
                                                : <div style={{ width: '56px', height: '56px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#d6e9f8', borderRadius: '6px', border: '2px solid #bcd4ee' }}>
                                                    <FileIcon />
                                                    <span style={{ fontSize: '9px', color: '#3478a8' }}>{f.name.split('.').pop().toUpperCase()}</span>
                                                  </div>
                                            }
                                            <button onClick={() => handleRemoveFile(i)} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '18px', height: '18px', borderRadius: '50%', background: '#e05252', border: 'none', color: '#fff', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {uploadError && (
                            <div style={{ padding: '6px 16px', background: '#fff0f0', color: '#e05252', fontSize: '12px', borderTop: '1px solid #fcc' }}>{uploadError}</div>
                        )}

                        {/* Input bar */}
                      <form onSubmit={handleSendMessage} className="chat-input-bar" style={{ position: 'relative' }}>
    <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" multiple style={{ display: 'none' }} />

    <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading} title="Attach files"
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', color: selectedFiles.length > 0 ? '#4a90c4' : '#8fa3b3', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '2px' }}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M16.5 6.75V17a4.5 4.5 0 0 1-9 0V5a3 3 0 0 1 6 0v10.25a1.5 1.5 0 0 1-3 0V6.75a.75.75 0 0 0-1.5 0v8.5a3 3 0 0 0 6 0V5a4.5 4.5 0 0 0-9 0v12a6 6 0 0 0 12 0V6.75a.75.75 0 0 0-1.5 0z"/>
        </svg>
        {selectedFiles.length > 0 && <span style={{ fontSize: '10px', fontWeight: '700' }}>{selectedFiles.length}</span>}
    </button>

    {/* Emoji button */}
    <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setShowEmojiPicker(prev => !prev); }}
        title="Emoji"
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', fontSize: '20px', flexShrink: 0 }}
    >
        😊
    </button>

    {/* Emoji picker panel */}
    {showEmojiPicker && (
        <div
            onClick={(e) => e.stopPropagation()}
            style={{ position: 'absolute', bottom: '100%', left: 0, marginBottom: '8px', zIndex: 20 }}
        >
            <EmojiPicker onEmojiClick={handleEmojiClick} height={350} width={300} />
        </div>
    )}

    <textarea
        ref={messageInputRef}
        value={messageText}
        onChange={handleMessageChange}
        onKeyDown={handleMessageKeyDown}
        placeholder={selectedFiles.length > 0 ? 'Add a caption...' : `Write a message to ${activeChatUser.name}...`}
        disabled={isUploading}
        rows={1}
    />
    <button type="submit" disabled={isUploading || (!messageText.trim() && selectedFiles.length === 0)}>
        {isUploading ? <span style={{ fontSize: '12px', fontWeight: '700' }}>...</span> : (
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        )}
    </button>
</form>
                    </>
                ) : (
                    <div className="empty-chat-placeholder">
                        <div className="placeholder-art">💬</div>
                        <h3>Welcome to ConnectHub</h3>
                        <p>Select a contact from the sidebar to start chatting.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DashboardPage;
