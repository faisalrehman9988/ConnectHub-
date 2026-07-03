import React from 'react';

const sizeMap = {
    xs: { box: 28, font: 11 },
    sm: { box: 36, font: 14 },
    md: { box: 44, font: 17 },
    lg: { box: 56, font: 22 },
    xl: { box: 72, font: 28 },
};

const colorPalette = [
    '#25D366', '#128C7E', '#075E54',
    '#34B7F1', '#00BCD4', '#4CAF50',
    '#FF9800', '#9C27B0', '#E91E63',
];

function getColor(name = '') {
    const index = name.charCodeAt(0) % colorPalette.length;
    return colorPalette[index];
}

const Avatar = ({
    name = '',
    src = null,
    size = 'md',
    online = false,
    style = {},
}) => {
    const { box, font } = sizeMap[size] || sizeMap.md;
    const bg = getColor(name);
    const initial = name ? name.charAt(0).toUpperCase() : '?';

    return (
        <div style={{ position: 'relative', display: 'inline-block', ...style }}>
            <div style={{
                width: box,
                height: box,
                borderRadius: '50%',
                background: src ? 'transparent' : bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: font,
                fontWeight: 600,
                color: '#fff',
                overflow: 'hidden',
                flexShrink: 0,
                userSelect: 'none',
            }}>
                {src ? (
                    <img src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                    initial
                )}
            </div>

            {online && (
                <span style={{
                    position: 'absolute',
                    bottom: 1,
                    right: 1,
                    width: box * 0.27,
                    height: box * 0.27,
                    background: '#25D366',
                    borderRadius: '50%',
                    border: '2px solid #111b21',
                    display: 'block',
                }} />
            )}
        </div>
    );
};

export default Avatar;
