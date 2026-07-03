import React from 'react';
import ConversationItem from './ConversationItem';

const ConversationList = ({ users, searchTerm, onSelectUser, activeChatId }) => {
    return (
        <div>
            {users
                .filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()))
                .map(u => (
                    <ConversationItem 
                        key={u.id} 
                        user={u} 
                        onClick={() => onSelectUser(u)}
                        isActive={activeChatId === u.id}
                    />
                ))}
        </div>
    );
};

export default ConversationList;