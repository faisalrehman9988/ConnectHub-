import React, { useEffect, useState } from 'react';

const ConversationList = ({ onSelectUser }) => {
    const [users, setUsers] = useState([]);

    useEffect(() => {
        // Fetch users from your new PHP endpoint
        fetch('http://localhost/ConnectHub/backend/get-users.php')
            .then(res => res.json())
            .then(data => setUsers(data.users))
            .catch(err => console.error("Error fetching users:", err));
    }, []);

    return (
        <div style={{ padding: '10px' }}>
            <h4 style={{ color: '#fff' }}>Users</h4>
            {users.map(u => (
                <div 
                    key={u.id} 
                    onClick={() => onSelectUser(u)}
                    style={{ padding: '10px', cursor: 'pointer', borderBottom: '1px solid #333', color: '#ddd' }}
                >
                    {u.name}
                </div>
            ))}
        </div>
    );
};

export default ConversationList;