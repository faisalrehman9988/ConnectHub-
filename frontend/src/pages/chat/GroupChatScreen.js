import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getToken, removeToken } from '../../utils/tokenHelper';
import '../../App.css';

const API_URL = 'http://localhost/ConnectHub/backend/api';

const GroupChatScreen = () => {
    const [currentUser, setCurrentUser] = useState(null);
    const [users, setUsers] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [groupName, setGroupName] = useState('ConnectHub Group');
    const [groups, setGroups] = useState([]);
    const [activeGroupId, setActiveGroupId] = useState('');
    const [renameText, setRenameText] = useState('');
    const [messages, setMessages] = useState([]);
    const [messageText, setMessageText] = useState('');
    const [error, setError] = useState('');
    const activeGroupIdRef = useRef('');

    const activeGroup = useMemo(
        () => groups.find((group) => String(group.id) === String(activeGroupId)) || null,
        [groups, activeGroupId]
    );

    const selectedUsers = useMemo(
        () => users.filter((user) => selectedIds.includes(String(user.id))),
        [users, selectedIds]
    );

    // Look up a user's photo by id, used for rendering avatars in groups (member list, header, etc.)
    const usersById = useMemo(() => {
        const map = {};
        users.forEach((user) => { map[String(user.id)] = user; });
        if (currentUser) map[String(currentUser.id)] = { ...currentUser, profile_logo: currentUser.profile_logo };
        return map;
    }, [users, currentUser]);

    useEffect(() => {
        activeGroupIdRef.current = activeGroupId;
    }, [activeGroupId]);

    const fetchGroups = useCallback(async (preferredGroupId = '') => {
        const token = getToken();
        const response = await fetch(`${API_URL}/groups.php`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();

        if (data.status === 'success') {
            const nextGroups = Array.isArray(data.groups) ? data.groups : [];
            setGroups(nextGroups);

            const groupToOpen = preferredGroupId
                ? nextGroups.find((group) => String(group.id) === String(preferredGroupId))
                : nextGroups.find((group) => String(group.id) === String(activeGroupIdRef.current)) || nextGroups[0];

            if (groupToOpen) {
                setActiveGroupId(String(groupToOpen.id));
                setRenameText(groupToOpen.name);
            } else {
                setActiveGroupId('');
                setRenameText('');
            }
        } else {
            setError(data.message || 'Unable to load groups.');
        }
    }, []);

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
                    name: profileData.profile.name,
                    profile_logo: profileData.profile.profile_logo || ''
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

                await fetchGroups();
            } catch (err) {
                setError('Unable to load group contacts.');
            }
        };

        loadData();
    }, [fetchGroups]);

    useEffect(() => {
        if (!activeGroupId) {
            setMessages([]);
            return;
        }

        const fetchMessages = async () => {
            const token = getToken();
            try {
                const response = await fetch(`${API_URL}/group-messages.php?conversation_id=${activeGroupId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const data = await response.json();

                if (data.status === 'success') {
                    setMessages(Array.isArray(data.messages) ? data.messages : []);
                } else {
                    setError(data.message || 'Unable to load group messages.');
                }
            } catch (err) {
                setError('Unable to load group messages.');
            }
        };

        fetchMessages();
        const interval = setInterval(fetchMessages, 2000);
        return () => clearInterval(interval);
    }, [activeGroupId]);

    const toggleUser = (userId) => {
        const id = String(userId);
        setSelectedIds((previous) =>
            previous.includes(id)
                ? previous.filter((selectedId) => selectedId !== id)
                : [...previous, id]
        );
    };

    const handleCreateGroup = async (event) => {
        event.preventDefault();
        const name = groupName.trim();

        if (!name) {
            setError('Please enter a group name.');
            return;
        }

        if (selectedIds.length === 0) {
            setError('Please select at least one member.');
            return;
        }

        const token = getToken();
        try {
            const response = await fetch(`${API_URL}/create-group.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    name,
                    member_ids: selectedIds
                })
            });
            const data = await response.json();

            if (data.status === 'success') {
                setGroupName('ConnectHub Group');
                setSelectedIds([]);
                setError('');
                await fetchGroups(data.group.id);
            } else {
                setError(data.message || 'Unable to create group.');
            }
        } catch (err) {
            setError('Unable to create group.');
        }
    };

    const handleSelectGroup = (group) => {
        setActiveGroupId(String(group.id));
        setRenameText(group.name);
        setError('');
    };

    const handleRenameGroup = async (event) => {
        event.preventDefault();
        const nextName = renameText.trim();

        if (!activeGroup || !nextName) {
            setError('Please enter a group name.');
            return;
        }

        const token = getToken();
        try {
            const response = await fetch(`${API_URL}/rename-group.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    conversation_id: activeGroup.id,
                    name: nextName
                })
            });
            const data = await response.json();

            if (data.status === 'success') {
                setGroups((previous) =>
                    previous.map((group) =>
                        String(group.id) === String(activeGroup.id)
                            ? { ...group, name: nextName }
                            : group
                    )
                );
                setError('');
            } else {
                setError(data.message || 'Unable to rename group.');
            }
        } catch (err) {
            setError('Unable to rename group.');
        }
    };

    const handleSendMessage = async (event) => {
        event.preventDefault();
        const text = messageText.trim();
        if (!text || !currentUser || !activeGroup) return;

        const token = getToken();
        try {
            const response = await fetch(`${API_URL}/send-group-message.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    conversation_id: activeGroup.id,
                    message: text
                })
            });
            const data = await response.json();

            if (data.status === 'success') {
                setMessages((previous) => [
                    ...previous,
                    {
                        id: Date.now(),
                        conversation_id: activeGroup.id,
                        sender_id: currentUser.id,
                        sender_name: currentUser.name,
                        message: text,
                        created_at: new Date().toISOString()
                    }
                ]);
                setMessageText('');
                setError('');
            } else {
                setError(data.message || 'Unable to send group message.');
            }
        } catch (err) {
            setError('Unable to send group message.');
        }
    };

    // Renders a circular avatar — photo if available, otherwise the initial letter
    const renderAvatar = (name, photoUrl, extraClassName = '') => (
        <span className={`chat-user-avatar ${extraClassName}`} style={{ overflow: 'hidden', padding: 0 }}>
            {photoUrl
                ? <img src={photoUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                : (name ? name.charAt(0).toUpperCase() : '?')
            }
        </span>
    );

    return (
        <div className="chat-page-shell">
            <aside className="chat-page-sidebar">
                <div className="chat-page-topbar">
                    <div>
                        <span className="chat-page-label">ConnectHub</span>
                        <h2>Group Chat</h2>
                    </div>
                    <Link className="chat-page-link muted" to="/dashboard">Back</Link>
                </div>

                <form className="group-create-panel" onSubmit={handleCreateGroup}>
                    <input
                        className="chat-search-input"
                        value={groupName}
                        onChange={(event) => setGroupName(event.target.value)}
                        placeholder="Group name"
                    />

                    <div className="group-create-label">Select members</div>

                    <div className="group-member-picker">
                        {users.map((user) => (
                            <label className="group-user-option" key={user.id}>
                                <input
                                    type="checkbox"
                                    checked={selectedIds.includes(String(user.id))}
                                    onChange={() => toggleUser(user.id)}
                                />
                                {renderAvatar(user.name, user.profile_logo)}
                                <span>{user.name}</span>
                            </label>
                        ))}
                        {users.length === 0 && <div className="chat-empty-note">No users available</div>}
                    </div>

                    <button type="submit" className="group-create-button">
                        Create Group
                    </button>
                </form>

                <div className="chat-user-list">
                    <div className="group-create-label">Your groups</div>
                    {groups.map((group) => {
                        // Show the first member's (other than yourself) photo as a quick group identifier,
                        // falling back to the "G" group icon when there's no photo or it's a larger group.
                        const otherMemberId = (group.member_ids || []).find(
                            (id) => currentUser && parseInt(id) !== parseInt(currentUser.id)
                        );
                        const otherMember = otherMemberId ? usersById[String(otherMemberId)] : null;

                        return (
                            <button
                                type="button"
                                key={group.id}
                                className={`chat-user-button ${String(activeGroupId) === String(group.id) ? 'is-active' : ''}`}
                                onClick={() => handleSelectGroup(group)}
                            >
                                {renderAvatar(otherMember?.name || 'G', otherMember?.profile_logo)}
                                <span>
                                    {group.name}
                                    <small className="group-member-count">{group.member_ids.length} members</small>
                                </span>
                            </button>
                        );
                    })}
                    {groups.length === 0 && <div className="chat-empty-note">No groups created yet</div>}
                </div>
            </aside>

            <main className="chat-page-main">
                <header className="chat-page-header">
                    {renderAvatar(activeGroup ? activeGroup.name : 'G', null, 'large')}
                    <div>
                        <h3>{activeGroup ? activeGroup.name : 'Group Chat'}</h3>
                        <p>{activeGroup ? `${activeGroup.member_ids.length} members` : `${selectedUsers.length} members selected`}</p>
                    </div>
                </header>

                {error && <div className="chat-error">{error}</div>}

                {activeGroup && (
                    <form className="group-rename-bar" onSubmit={handleRenameGroup}>
                        <input
                            value={renameText}
                            onChange={(event) => setRenameText(event.target.value)}
                            placeholder="Change group name"
                        />
                        <button type="submit">Rename Group</button>
                    </form>
                )}

                <section className="chat-message-panel">
                    {messages.map((message) => {
                        const isMe = parseInt(message.sender_id) === parseInt(currentUser?.id);
                        const sender = usersById[String(message.sender_id)];
                        return (
                            <div key={message.id} className={`message-row ${isMe ? 'msg-me' : 'msg-them'}`}>
                                <div className="message-bubble">
                                    <div className="msg-meta" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        {!isMe && renderAvatar(message.sender_name, sender?.profile_logo)}
                                        {isMe ? 'Me' : message.sender_name}
                                    </div>
                                    <div className="msg-text">{message.message}</div>
                                </div>
                            </div>
                        );
                    })}
                    {!activeGroup && (
                        <div className="empty-chat-placeholder compact">
                            <h3>Create a group conversation</h3>
                            <p>Select members, name the group, then click Create Group.</p>
                        </div>
                    )}
                    {activeGroup && messages.length === 0 && (
                        <div className="empty-chat-placeholder compact">
                            <h3>{activeGroup.name}</h3>
                            <p>Send the first message to this group.</p>
                        </div>
                    )}
                </section>

                <form className="chat-input-bar" onSubmit={handleSendMessage}>
                    <input
                        type="text"
                        value={messageText}
                        onChange={(event) => setMessageText(event.target.value)}
                        placeholder={activeGroup ? `Write to ${activeGroup.name}...` : 'Create or select a group first'}
                        disabled={!activeGroup}
                    />
                    <button type="submit" disabled={!activeGroup}>Send</button>
                </form>
            </main>
        </div>
    );
};

export default GroupChatScreen;
