import React from 'react';

const MessageBubble = ({ message, isOwn }) => {
    return (
        <div style={{
            display: 'flex',
            justifyContent: isOwn ? 'flex-end' : 'flex-start',
            margin: '10px 0'
        }}>
            <div style={{
                background: isOwn ? '#0066cc' : '#e0e0e0',
                color: isOwn ? '#fff' : '#000',
                padding: '10px 15px',
                borderRadius: '15px',
                maxWidth: '70%'
            }}>
                {message.text}
                <div style={{ fontSize: '10px', marginTop: '5px', opacity: 0.7 }}>
                    {new Date(message.timestamp).toLocaleTimeString()}
                </div>
            </div>
        </div>
    );
};

export default MessageBubble;