import React from 'react';

const SearchBar = ({ onSearch }) => {
    return (
        <div style={{ padding: '10px' }}>
            <input 
                type="text" 
                placeholder="Search users..." 
                onChange={(e) => onSearch(e.target.value)}
                style={{ 
                    width: '100%', 
                    padding: '8px', 
                    borderRadius: '4px', 
                    border: '1px solid #444',
                    background: '#2a2a2a',
                    color: '#fff'
                }} 
            />
        </div>
    );
};

export default SearchBar;